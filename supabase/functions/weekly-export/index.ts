// Edge Function « weekly-export » : sauvegarde hors base, chaque lundi (pg_cron) ou à la demande (admin).
//   1. Excel de tous les dossiers (archivés compris, colonne dédiée)
//   2. ZIP des pièces actives rangées par membre (découpé en parties de ~150 Mo)
//   3. Dépôt dans le bucket PRIVÉ « exports » + ligne export_runs
//   4. E-mail à ADMIN_NOTIFY_EMAIL avec un lien signé valable 7 jours
// Authentification : en-tête x-cron-secret (= CRON_SECRET) OU JWT d'un administrateur.
import ExcelJS from 'npm:exceljs@4.4.0';
import JSZip from 'npm:jszip@3.10.1';
import { corsHeaders, json } from '../_shared/cors.ts';
import { admin, callerId, hasRole } from '../_shared/clients.ts';
import { layout, sendMails } from '../_shared/mail.ts';

const CRON_SECRET = Deno.env.get('CRON_SECRET');
const ADMIN_NOTIFY = Deno.env.get('ADMIN_NOTIFY_EMAIL');
const PART_LIMIT = 150 * 1024 * 1024;
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf', 'image/webp': 'webp' };
const DOC_LABEL: Record<string, string> = {
  photo: 'photo', cin_front: 'cin-recto', cin_back: 'cin-verso', birth_certificate: 'acte-naissance',
  parental_authorization: 'autorisation-parentale', medical_certificate: 'certificat-medical',
};
const safe = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\w؀-ۿ.-]+/g, '_').slice(0, 80);

// deno-lint-ignore no-explicit-any
type Row = Record<string, any>;

async function allRows(table: string, filter: (q: any) => any = (q) => q): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const q = filter(admin.from(table).select('*')).range(from, from + 999);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

async function run(kind: 'weekly' | 'manual') {
  const stamp = new Date().toISOString().slice(0, 10);
  const folder = `${stamp}-${crypto.randomUUID().slice(0, 8)}`;
  const { data: runRow } = await admin.from('export_runs').insert({ kind }).select('id').single();
  const runId = runRow!.id as string;

  try {
    const members = await allRows('members');
    members.sort((a, b) => String(a.member_code).localeCompare(String(b.member_code)));

    // 1. Excel
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Membres', { views: [{ state: 'frozen', ySplit: 1 }] });
    const cols: [string, string][] = [
      ['member_code', 'N° membre'], ['registration_type', 'Type'], ['last_name', 'Nom'], ['first_name', 'Prénom'], ['sex', 'Sexe'], ['birth_date', 'Date de naissance'],
      ['category', 'Catégorie'], ['height_cm', 'Taille'], ['position', 'Poste'], ['email', 'E-mail'], ['phone', 'Téléphone'], ['address', 'Adresse'],
      ['city', 'Ville'], ['has_cin', 'CIN'], ['guardian_name', 'Tuteur'], ['guardian_relation', 'Lien'], ['guardian_phone', 'Tél. tuteur'],
      ['guardian_cin', 'CIN tuteur'], ['status', 'Statut'], ['status_reason', 'Motif'], ['submitted_at', 'Envoyé le'], ['validated_at', 'Validé le'],
      ['season', 'Saison'], ['deleted_at', 'Archivé le'],
    ];
    ws.columns = cols.map(([key, header]) => ({ key, header, width: Math.max(12, header.length + 4) }));
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF14573A' } };
    members.forEach((m) => ws.addRow(Object.fromEntries(cols.map(([k]) => [k, k === 'has_cin' ? (m[k] ? 'Oui' : 'Non') : k === 'registration_type' ? (m[k] === 'renewal' ? 'Réinscription' : 'Nouvelle inscription') : m[k]]))));
    const xlsx = new Uint8Array(await wb.xlsx.writeBuffer());
    const xlsxPath = `${folder}/HANVB-membres-${stamp}.xlsx`;
    {
      const { error } = await admin.storage.from('exports').upload(xlsxPath, xlsx, { contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      if (error) throw error;
    }

    // 2. ZIP des pièces, partie par partie
    const byId = new Map(members.map((m) => [m.id, m]));
    const docs = (await allRows('member_documents', (q) => q.is('replaced_at', null).is('deleted_at', null))).filter((d) => byId.has(d.member_id));
    const parts: string[] = [];
    let zip = new JSZip();
    let size = 0;
    let files = 0;
    const flush = async () => {
      if (!size) return;
      const blob = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' }); // images/PDF déjà compressés
      const path = `${folder}/HANVB-pieces-${stamp}-partie-${parts.length + 1}.zip`;
      const { error } = await admin.storage.from('exports').upload(path, blob, { contentType: 'application/zip' });
      if (error) throw error;
      parts.push(path);
      zip = new JSZip();
      size = 0;
    };
    for (const d of docs) {
      const { data, error } = await admin.storage.from('member-documents').download(d.storage_path);
      if (error || !data) continue;
      const m = byId.get(d.member_id)!;
      const buf = new Uint8Array(await data.arrayBuffer());
      if (size + buf.byteLength > PART_LIMIT) await flush();
      zip.file(`${safe(`${m.member_code}_${m.last_name ?? ''}_${m.first_name ?? ''}`)}/${DOC_LABEL[d.doc_type] ?? d.doc_type}.${EXT[d.mime_type] ?? 'bin'}`, buf);
      size += buf.byteLength;
      files++;
    }
    await flush();

    await admin.from('export_runs').update({
      status: 'done', xlsx_path: xlsxPath, zip_path: parts[0] ?? null, zip_parts: parts,
      members_count: members.length, files_count: files, finished_at: new Date().toISOString(),
    }).eq('id', runId);

    // 4. Lien signé (7 jours) envoyé à l'administrateur
    if (ADMIN_NOTIFY) {
      const links = await admin.storage.from('exports').createSignedUrls([xlsxPath, ...parts], 7 * 24 * 3600);
      const list = (links.data ?? []).map((l, i) => `<li><a href="${l.signedUrl}">${i === 0 ? 'Excel' : `ZIP ${i}`}</a></li>`).join('');
      await sendMails([{
        to: ADMIN_NOTIFY,
        subject: `HANVB – Export ${kind === 'weekly' ? 'hebdomadaire' : 'manuel'} du ${stamp}`,
        html: layout(
          { title: 'Export terminé', body: `<p>${members.length} dossiers · ${files} pièces.</p><ul>${list}</ul><p>Liens valables 7 jours (disponibles ensuite dans Administration → Exports).</p>` },
          { title: 'اكتمل التصدير', body: `<p>${members.length} ملف · ${files} وثيقة.</p><p>الروابط صالحة لمدة 7 أيام.</p>` },
        ),
      }]);
    }
  } catch (e) {
    console.error('[weekly-export] échec', e instanceof Error ? e.message : 'inconnu');
    await admin.from('export_runs').update({ status: 'error', error: e instanceof Error ? e.message.slice(0, 500) : 'error', finished_at: new Date().toISOString() }).eq('id', runId);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const cronOk = !!CRON_SECRET && req.headers.get('x-cron-secret') === CRON_SECRET;
  if (!cronOk) {
    const uid = await callerId(req);
    if (!uid || !(await hasRole(uid, ['admin']))) return json({ error: 'forbidden' }, 403);
  }
  let kind: 'weekly' | 'manual' = cronOk ? 'weekly' : 'manual';
  try {
    const b = await req.json();
    if (b?.kind === 'manual') kind = 'manual';
  } catch { /* corps vide */ }

  // Exécution en arrière-plan : la réponse part immédiatement
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(run(kind));
  else await run(kind);
  return json({ started: true }, 202);
});
