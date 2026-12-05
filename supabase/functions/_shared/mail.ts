// Envoi d'e-mails via Resend (https://resend.com). Sans RESEND_API_KEY, l'envoi est ignoré
// silencieusement : l'application fonctionne, seules les notifications sont désactivées.
// Aucune donnée personnelle n'est écrite dans les journaux.
const KEY = Deno.env.get('RESEND_API_KEY');
const FROM = Deno.env.get('MAIL_FROM') ?? 'HANVB <onboarding@resend.dev>';
export const SITE = (Deno.env.get('SITE_URL') ?? '').replace(/\/$/, '');

export interface Mail {
  to: string;
  subject: string;
  html: string;
}

export async function sendMails(mails: Mail[]): Promise<number> {
  if (!KEY || !mails.length) return 0;
  let sent = 0;
  // API « batch » : 100 e-mails max par appel
  for (let i = 0; i < mails.length; i += 100) {
    const chunk = mails.slice(i, i + 100).map((m) => ({ from: FROM, to: [m.to], subject: m.subject, html: m.html }));
    const res = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(chunk),
    });
    if (res.ok) sent += chunk.length;
    else console.error(`[mail] échec d'envoi (HTTP ${res.status})`);
  }
  return sent;
}

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Gabarit bilingue (français puis arabe, RTL) aux couleurs du club. */
export function layout(fr: { title: string; body: string }, ar: { title: string; body: string }, cta?: { href: string; fr: string; ar: string }) {
  const btn = (label: string) =>
    cta ? `<p style="margin:24px 0"><a href="${esc(cta.href)}" style="background:#1FA35C;color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:700;display:inline-block">${esc(label)}</a></p>` : '';
  return `<!doctype html><html><body style="margin:0;background:#eef7f1;font-family:Arial,Helvetica,sans-serif;color:#0b1a12">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fff;border-radius:20px;overflow:hidden">
    <tr><td style="background:#14573A;color:#fff;padding:22px 28px;font-size:20px;font-weight:800;letter-spacing:.5px">HANVB · Hilal Athlétique Nador Volley-ball</td></tr>
    <tr><td style="padding:28px" lang="fr" dir="ltr"><h1 style="font-size:20px;margin:0 0 12px">${esc(fr.title)}</h1>${fr.body}${btn(cta?.fr ?? '')}</td></tr>
    <tr><td style="padding:0 28px"><hr style="border:none;border-top:1px solid #dfe9e3"></td></tr>
    <tr><td style="padding:28px;text-align:right" lang="ar" dir="rtl"><h1 style="font-size:20px;margin:0 0 12px">${esc(ar.title)}</h1>${ar.body}${btn(cta?.ar ?? '')}</td></tr>
    <tr><td style="background:#0b1a12;color:#9fb3a8;padding:16px 28px;font-size:12px">Le volley-ball, notre passion · الكرة الطائرة، شغفنا</td></tr>
  </table></td></tr></table></body></html>`;
}
