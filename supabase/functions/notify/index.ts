// Edge Function « notify » : e-mails transactionnels bilingues.
//   { type: 'registration_submitted', member_id }  → confirmation au titulaire + alerte admin
//   { type: 'status_changed', member_id }          → décision (validé / complément / refusé) + motif
//   { type: 'announcement', announcement_id }      → annonce aux membres concernés
// Chaque type vérifie les droits de l'appelant (JWT) avant d'utiliser la clé service_role.
import { corsHeaders, json } from '../_shared/cors.ts';
import { admin, callerId, hasRole } from '../_shared/clients.ts';
import { esc, layout, sendMails, SITE, type Mail } from '../_shared/mail.ts';

const ADMIN_NOTIFY = Deno.env.get('ADMIN_NOTIFY_EMAIL');

const STATUS = {
  validated: { fr: 'Votre dossier est validé', ar: 'تم قبول ملفكم' },
  incomplete: { fr: 'Un complément est demandé', ar: 'مطلوب استكمال الملف' },
  refused: { fr: 'Votre dossier a été refusé', ar: 'تم رفض ملفكم' },
  pending: { fr: 'Votre dossier est en attente de validation', ar: 'ملفكم في انتظار المصادقة' },
} as const;

async function recipientsOfMember(m: { email: string | null; account_id: string | null }) {
  const set = new Set<string>();
  if (m.email) set.add(m.email.toLowerCase());
  if (m.account_id) {
    const { data } = await admin.from('profiles').select('email').eq('id', m.account_id).maybeSingle();
    if (data?.email) set.add(data.email.toLowerCase());
  }
  return [...set];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const uid = await callerId(req);
  if (!uid) return json({ error: 'unauthorized' }, 401);

  let body: { type?: string; member_id?: string; announcement_id?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad request' }, 400);
  }

  try {
    // ─── Inscription envoyée ─────────────────────────────────────────────
    if (body.type === 'registration_submitted' && body.member_id) {
      const { data: m } = await admin.from('members').select('*').eq('id', body.member_id).maybeSingle();
      if (!m || (m.account_id !== uid && !(await hasRole(uid, ['admin'])))) return json({ error: 'forbidden' }, 403);
      if (m.status !== 'pending') return json({ sent: 0 });
      const name = `${esc(m.first_name)} ${esc(m.last_name)}`;
      const mails: Mail[] = (await recipientsOfMember(m)).map((to) => ({
        to,
        subject: 'HANVB – Inscription reçue · تم استلام التسجيل',
        html: layout(
          { title: 'Inscription bien reçue', body: `<p>Le dossier de <strong>${name}</strong> (n° <strong>${esc(m.member_code)}</strong>) a bien été envoyé. Il est maintenant <strong>en attente de validation</strong> par le club.</p><p>Vous serez informé(e) par e-mail de la décision.</p>` },
          { title: 'تم استلام التسجيل', body: `<p>تم إرسال ملف <strong>${name}</strong> (رقم <strong>${esc(m.member_code)}</strong>) بنجاح، وهو الآن <strong>في انتظار المصادقة</strong> من طرف النادي.</p><p>سنخبركم بالقرار عبر البريد الإلكتروني.</p>` },
          { href: `${SITE}/espace`, fr: 'Suivre mon dossier', ar: 'تتبع ملفي' },
        ),
      }));
      if (ADMIN_NOTIFY) {
        mails.push({
          to: ADMIN_NOTIFY,
          subject: `HANVB – Nouvelle inscription ${m.member_code}`,
          html: layout(
            { title: 'Nouvelle inscription à valider', body: `<p>${name} · ${esc(m.member_code)} · catégorie ${esc(m.category)}</p>` },
            { title: 'تسجيل جديد في انتظار المصادقة', body: `<p>${name} · ${esc(m.member_code)}</p>` },
            { href: `${SITE}/admin/membres/${m.id}`, fr: 'Ouvrir le dossier', ar: 'فتح الملف' },
          ),
        });
      }
      return json({ sent: await sendMails(mails) });
    }

    // ─── Décision de l'administrateur ────────────────────────────────────
    if (body.type === 'status_changed' && body.member_id) {
      if (!(await hasRole(uid, ['admin']))) return json({ error: 'forbidden' }, 403);
      const { data: m } = await admin.from('members').select('*').eq('id', body.member_id).maybeSingle();
      if (!m) return json({ error: 'not found' }, 404);
      const s = STATUS[m.status as keyof typeof STATUS];
      if (!s) return json({ sent: 0 });
      const reason = m.status_reason ? esc(m.status_reason).replace(/\n/g, '<br>') : '';
      const name = `${esc(m.first_name)} ${esc(m.last_name)}`;
      const mails = (await recipientsOfMember(m)).map((to) => ({
        to,
        subject: `HANVB – ${s.fr} · ${s.ar}`,
        html: layout(
          { title: s.fr, body: `<p>Dossier de <strong>${name}</strong> (n° ${esc(m.member_code)}).</p>${reason ? `<p><strong>Motif :</strong><br>${reason}</p>` : ''}${m.status === 'incomplete' ? '<p>Connectez-vous à votre espace pour remplacer les pièces demandées : le dossier repassera automatiquement en attente de validation.</p>' : ''}` },
          { title: s.ar, body: `<p>ملف <strong>${name}</strong> (رقم ${esc(m.member_code)}).</p>${reason ? `<p><strong>السبب:</strong><br>${reason}</p>` : ''}${m.status === 'incomplete' ? '<p>المرجو الدخول إلى فضائكم لتعويض الوثائق المطلوبة، وسيعود الملف تلقائياً إلى حالة الانتظار.</p>' : ''}` },
          { href: `${SITE}/espace/dossier/${m.id}`, fr: 'Voir mon dossier', ar: 'عرض ملفي' },
        ),
      }));
      return json({ sent: await sendMails(mails) });
    }

    // ─── Annonce ────────────────────────────────────────────────────────
    if (body.type === 'announcement' && body.announcement_id) {
      const { data: a } = await admin.from('announcements').select('*').eq('id', body.announcement_id).is('deleted_at', null).maybeSingle();
      if (!a || !a.notify_email) return json({ sent: 0 });
      const isAdmin = await hasRole(uid, ['admin']);
      if (!isAdmin && !(a.author_id === uid && (await hasRole(uid, ['coach'])))) return json({ error: 'forbidden' }, 403);

      // Destinataires : titulaires (et e-mails joueurs) des dossiers actifs de la catégorie ciblée
      let q = admin.from('members').select('email, account_id').is('deleted_at', null).in('status', ['pending', 'validated', 'incomplete']);
      if (a.category) q = q.eq('category', a.category);
      const { data: ms } = await q;
      const accountIds = [...new Set((ms ?? []).map((m) => m.account_id).filter(Boolean))] as string[];
      const emails = new Set<string>((ms ?? []).map((m) => m.email?.toLowerCase()).filter(Boolean) as string[]);
      for (let i = 0; i < accountIds.length; i += 200) {
        const { data } = await admin.from('profiles').select('email').in('id', accountIds.slice(i, i + 200));
        (data ?? []).forEach((p) => p.email && emails.add(p.email.toLowerCase()));
      }
      const para = (s: string | null) => (s ? `<p>${esc(s).replace(/\n/g, '<br>')}</p>` : '');
      const html = layout(
        { title: a.title_fr ?? a.title_ar, body: para(a.body_fr ?? a.body_ar) },
        { title: a.title_ar ?? a.title_fr, body: para(a.body_ar ?? a.body_fr) },
        { href: `${SITE}/annonces`, fr: 'Voir les annonces', ar: 'عرض الإعلانات' },
      );
      const subject = `HANVB${a.important ? ' – IMPORTANT' : ''} – ${a.title_fr ?? a.title_ar}`;
      return json({ sent: await sendMails([...emails].map((to) => ({ to, subject, html }))) });
    }

    return json({ error: 'unknown type' }, 400);
  } catch (e) {
    console.error('[notify] erreur', e instanceof Error ? e.message : 'inconnue');
    return json({ error: 'internal' }, 500);
  }
});
