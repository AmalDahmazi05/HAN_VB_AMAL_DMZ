#!/usr/bin/env node
/**
 * Génère public/documents/autorisation-certificat-<saison>.pdf (2 pages, bilingue FR / AR) :
 *   page 1 : autorisation parentale (joueurs mineurs)
 *   page 2 : certificat médical de non contre-indication au volley-ball
 * Utilise Chromium (Playwright) pour un rendu arabe correct (police Cairo embarquée).
 *
 *   npm run pdf                 → saison par défaut (2026-2027)
 *   npm run pdf -- 2027-2028    → autre saison
 * Vous pouvez aussi remplacer directement le PDF par votre propre document (même nom de fichier).
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';

// Playwright n'est pas une dépendance du site : installez-le si besoin (npx playwright install chromium).
let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error("Playwright est requis : npm i -D playwright && npx playwright install chromium");
  process.exit(1);
}

const season = process.argv[2] || '2026-2027';
const seasonLabel = season.replace('-', '/');
const root = resolve(import.meta.dirname, '..');
const b64 = (p) => readFileSync(resolve(root, p)).toString('base64');
const font = (file) => `url(data:font/woff2;base64,${b64(`node_modules/@fontsource-variable/cairo/files/${file}`)}) format('woff2')`;
const logo = `data:image/png;base64,${b64('public/images/logo-hanvb-320.png')}`;

const line = (fr, ar, wide = false) => `
  <div class="row${wide ? ' wide' : ''}">
    <span class="fr">${fr}</span><span class="fill"></span><span class="ar" dir="rtl">${ar}</span>
  </div>`;

const header = (fr, ar) => `
  <header>
    <img src="${logo}" alt="">
    <div class="club"><strong>Hilal Athlétique Nador Volley-ball</strong><span dir="rtl">الهلال الرياضي الناظوري – كرة الطائرة</span><em>Saison · الموسم ${seasonLabel}</em></div>
  </header>
  <h1><span>${fr}</span><span dir="rtl">${ar}</span></h1>`;

const sign = (fr, ar) => `
  <div class="sign">
    <div>${line('Fait à', 'حرر بـ')}${line('Le', 'بتاريخ')}</div>
    <div class="box"><span>${fr}</span><span dir="rtl">${ar}</span></div>
  </div>`;

const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>
  @font-face { font-family: Cairo; src: ${font('cairo-arabic-wght-normal.woff2')}; font-weight: 200 1000; unicode-range: U+0600-06FF, U+0750-077F, U+FB50-FDFF, U+FE70-FEFF; }
  @font-face { font-family: Cairo; src: ${font('cairo-latin-wght-normal.woff2')}; font-weight: 200 1000; }
  @font-face { font-family: Cairo; src: ${font('cairo-latin-ext-wght-normal.woff2')}; font-weight: 200 1000; unicode-range: U+0100-024F; }
  @page { size: A4; margin: 14mm 15mm; }
  * { box-sizing: border-box; }
  body { font-family: Cairo, sans-serif; color: #0b1a12; font-size: 10.5pt; margin: 0; }
  section { page-break-after: always; position: relative; min-height: 268mm; }
  section:last-child { page-break-after: auto; }
  header { display: flex; align-items: center; gap: 14px; border-bottom: 3px solid #14573A; padding-bottom: 8px; }
  header img { width: 62px; height: 62px; object-fit: contain; }
  .club { display: flex; flex-direction: column; line-height: 1.3; }
  .club strong { color: #14573A; font-size: 13pt; }
  .club em { font-style: normal; color: #1FA35C; font-weight: 700; font-size: 9pt; }
  h1 { display: flex; justify-content: space-between; gap: 12px; font-size: 14pt; margin: 14px 0 6px; padding: 8px 12px; background: #e8f5ed; border-inline-start: 6px solid #1FA35C; border-radius: 6px; }
  p.intro { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 6px 0 10px; font-size: 9.5pt; }
  p.intro span[dir=rtl] { text-align: right; }
  .row { display: flex; align-items: flex-end; gap: 8px; margin: 9px 0; }
  .row .fr, .row .ar { white-space: nowrap; font-weight: 600; font-size: 9.5pt; }
  .fill { flex: 1; border-bottom: 1px dotted #5b6d63; height: 16px; }
  h2 { font-size: 10.5pt; color: #14573A; margin: 14px 0 4px; display: flex; justify-content: space-between; }
  .text { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 9.5pt; line-height: 1.55; }
  .text [dir=rtl] { text-align: right; }
  .sign { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 16px; }
  .box { border: 1.5px dashed #14573A; border-radius: 8px; height: 34mm; padding: 6px 10px; display: flex; justify-content: space-between; font-size: 9pt; font-weight: 700; color: #14573A; }
  footer { position: absolute; bottom: 0; left: 0; right: 0; font-size: 8pt; color: #5b6d63; display: flex; justify-content: space-between; border-top: 1px solid #cfe0d6; padding-top: 4px; }
</style></head><body>

<section>
  ${header('Autorisation parentale', 'إذن الولي')}
  <p class="intro"><span>À remplir et signer par le parent ou le tuteur légal pour tout joueur de moins de 18 ans.</span><span dir="rtl">يملأ ويوقع من طرف الأب أو الأم أو الولي القانوني لكل لاعب يقل عمره عن 18 سنة.</span></p>
  <h2><span>Le parent / tuteur légal</span><span dir="rtl">الولي القانوني</span></h2>
  ${line('Je soussigné(e), Nom et prénom', 'أنا الموقع(ة) أسفله، الاسم الكامل')}
  ${line('N° CIN', 'رقم البطاقة الوطنية')}
  ${line('Qualité (père, mère, tuteur)', 'الصفة (أب، أم، ولي)')}
  ${line('Téléphone', 'الهاتف')}
  ${line('Adresse', 'العنوان')}
  <h2><span>Le joueur / la joueuse</span><span dir="rtl">اللاعب(ة)</span></h2>
  ${line('Nom et prénom', 'الاسم الكامل')}
  ${line('Date de naissance', 'تاريخ الازدياد')}
  ${line('Catégorie', 'الفئة')}
  <h2><span>Autorisation</span><span dir="rtl">الإذن</span></h2>
  <div class="text">
    <div>J'autorise mon enfant à adhérer au club Hilal Athlétique Nador Volley-ball (HANVB) pour la saison ${seasonLabel}, à participer aux entraînements, matchs, tournois et déplacements organisés par le club. J'autorise les responsables du club à prendre, en cas d'urgence, toute mesure médicale nécessaire. J'autorise / je n'autorise pas (rayer la mention inutile) l'utilisation de photos de mon enfant prises lors des activités du club sur ses supports de communication.</div>
    <div dir="rtl">أأذن لابني / ابنتي بالانخراط في نادي الهلال الرياضي الناظوري لكرة الطائرة برسم موسم ${seasonLabel}، والمشاركة في التداريب والمباريات والدوريات والتنقلات التي ينظمها النادي. كما أأذن لمسؤولي النادي باتخاذ كل الإجراءات الطبية الضرورية في حالة الاستعجال. أوافق / لا أوافق (يشطب على الخيار غير المناسب) على استعمال صور ابني / ابنتي الملتقطة خلال أنشطة النادي في وسائل التواصل الخاصة به.</div>
  </div>
  ${sign('Signature du parent / tuteur', 'توقيع الولي')}
  <footer><span>HANVB · Nador · ${seasonLabel}</span><span dir="rtl">يرجى مسح الوثيقة أو تصويرها ثم إرفاقها عند التسجيل</span></footer>
</section>

<section>
  ${header('Certificat médical', 'شهادة طبية')}
  <p class="intro"><span>Certificat de non contre-indication à la pratique du volley-ball, y compris en compétition. À remplir par le médecin.</span><span dir="rtl">شهادة طبية بعدم وجود مانع من ممارسة الكرة الطائرة، بما في ذلك المنافسات. تملأ من طرف الطبيب.</span></p>
  ${line('Je soussigné(e), Docteur', 'أنا الموقع(ة) أسفله، الدكتور(ة)')}
  ${line('Exerçant à', 'الممارس(ة) بـ')}
  ${line('certifie avoir examiné ce jour', 'أشهد أنني فحصت اليوم')}
  ${line('Nom et prénom du joueur', 'الاسم الكامل للاعب(ة)')}
  ${line('Né(e) le', 'المزداد(ة) بتاريخ')}
  <div class="text" style="margin-top:12px">
    <div>et n'avoir constaté, à la date de l'examen, aucun signe clinique apparent contre-indiquant la pratique du <strong>volley-ball</strong> en entraînement et en <strong>compétition</strong>.</div>
    <div dir="rtl">وأنني لم ألاحظ، عند تاريخ الفحص، أي علامة سريرية ظاهرة تمنع ممارسة <strong>الكرة الطائرة</strong> في التداريب و<strong>المنافسات</strong>.</div>
  </div>
  <h2><span>Observations éventuelles</span><span dir="rtl">ملاحظات</span></h2>
  ${line('', '')}${line('', '')}
  ${sign('Signature et cachet du médecin', 'توقيع وخاتم الطبيب')}
  <footer><span>HANVB · Nador · ${seasonLabel}</span><span>Certificat valable pour la saison · صالحة للموسم ${seasonLabel}</span></footer>
</section>
</body></html>`;

mkdirSync(resolve(root, 'public/documents'), { recursive: true });
const out = resolve(root, `public/documents/autorisation-certificat-${season}.pdf`);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log('✔ PDF généré :', out);
