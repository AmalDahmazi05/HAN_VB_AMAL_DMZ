// Edge Function « notify » : alerte e-mail à l'administrateur (ADMIN_NOTIFY_EMAIL).
//   { type: 'registration_submitted', member_id }  → « nouvelle inscription à valider »
// Aucun e-mail n'est envoyé aux membres (choix du club) : ils suivent tout dans leur espace.
// Chaque type vérifie les droits de l'appelant (JWT) avant d'utiliser la clé service_role.
import { corsHeaders, json } from '../_shared/cors.ts';
import { admin, callerId, hasRole } from '../_shared/clients.ts';
import { esc, layout, sendMails, SITE, type Mail } from '../_shared/mail.ts';

const ADMIN_NOTIFY = Deno.env.get('ADMIN_NOTIFY_EMAIL');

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
      // Aucun e-mail au membre (choix du club) : seule l'alerte à l'administrateur est envoyée.
      const name = `${esc(m.first_name)} ${esc(m.last_name)}`;
      const mails: Mail[] = [];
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

    return json({ error: 'unknown type' }, 400);
  } catch (e) {
    console.error('[notify] erreur', e instanceof Error ? e.message : 'inconnue');
    return json({ error: 'internal' }, 500);
  }
});
