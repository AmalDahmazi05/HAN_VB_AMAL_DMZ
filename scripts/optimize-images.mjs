/**
 * Génère les variantes optimisées des images du club (AVIF + WebP + JPG de repli)
 * en plusieurs largeurs, les icônes PWA et l'image Open Graph.
 *
 * Sources : assets-src/*.jpg|png (remplaçables : gardez les mêmes noms de fichiers).
 *           Les PNG transparents (kit-*.png) gardent leur transparence (repli PNG).
 * Sorties  : public/images/<nom>-<largeur>.<avif|webp|jpg>
 * Usage    : npm run images
 */
import sharp from 'sharp';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

const SRC = 'assets-src';
const OUT = 'public/images';
const WIDTHS = [480, 960, 1600];

await mkdir(OUT, { recursive: true });
await mkdir('public/icons', { recursive: true });

const files = (await readdir(SRC)).filter((f) => /\.(jpe?g|png)$/i.test(f) && !f.startsWith('logo'));
for (const file of files) {
  const name = path.parse(file).name;
  const img = sharp(path.join(SRC, file)).rotate();
  const meta = await img.metadata();
  for (const w of WIDTHS) {
    const width = Math.min(w, meta.width ?? w);
    const base = img.clone().resize({ width, withoutEnlargement: true });
    await base.clone().avif({ quality: 50 }).toFile(`${OUT}/${name}-${w}.avif`);
    await base.clone().webp({ quality: 72 }).toFile(`${OUT}/${name}-${w}.webp`);
    if (meta.hasAlpha) await base.clone().png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(`${OUT}/${name}-${w}.png`);
    else await base.clone().jpeg({ quality: 76, mozjpeg: true }).toFile(`${OUT}/${name}-${w}.jpg`);
  }
  // Mini-aperçu flou (placeholder LQIP) encodé en base64 à la volée côté build si besoin
  await img.clone().resize({ width: 24 }).blur(1).webp({ quality: 40 }).toFile(`${OUT}/${name}-lqip.webp`);
  console.log('✓', name);
}

// Logo : variantes WebP légères du PNG transparent
const logo = sharp(`${OUT}/logo-hanvb.png`);
for (const w of [160, 320, 640]) {
  await logo.clone().resize({ width: w }).webp({ quality: 85, alphaQuality: 90 }).toFile(`${OUT}/logo-hanvb-${w}.webp`);
}
await logo.clone().resize({ width: 320 }).png({ compressionLevel: 9 }).toFile(`${OUT}/logo-hanvb-320.png`);

// Icônes PWA (fond vert foncé, logo centré) + favicon
const GREEN = { r: 20, g: 87, b: 58, alpha: 1 };
async function icon(size, padRatio, file) {
  const inner = Math.round(size * (1 - padRatio * 2));
  const buf = await logo.clone().resize({ width: inner, height: inner, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: GREEN } })
    .composite([{ input: buf, gravity: 'center' }]).png().toFile(file);
}
await icon(192, 0.08, 'public/icons/icon-192.png');
await icon(512, 0.08, 'public/icons/icon-512.png');
await icon(512, 0.18, 'public/icons/maskable-512.png');
await icon(180, 0.08, 'public/icons/apple-touch-icon.png');
await logo.clone().resize({ width: 64, height: 64, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile('public/favicon.png');

// Image Open Graph 1200×630 : photo d'équipe voilée de vert + logo
const bg = await sharp(`${SRC}/galerie-1.jpg`).resize(1200, 630, { fit: 'cover' }).blur(6).modulate({ brightness: 0.7 }).toBuffer();
const veil = Buffer.from(`<svg width="1200" height="630"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#0b2e1f" stop-opacity=".92"/><stop offset="1" stop-color="#14573A" stop-opacity=".55"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/>
<text x="560" y="300" font-family="Arial Black, Arial" font-weight="900" font-size="120" fill="#fff">HANVB</text>
<text x="564" y="370" font-family="Arial" font-size="34" fill="#9be7bd">Hilal Athlétique Nador Volley-ball</text>
<text x="564" y="420" font-family="Arial" font-size="28" fill="#fff" opacity=".85">Le volley-ball, notre passion · Nador</text></svg>`);
const ogLogo = await logo.clone().resize({ height: 470 }).toBuffer();
await sharp(bg).composite([{ input: veil }, { input: ogLogo, left: 120, top: 80 }]).jpeg({ quality: 82 }).toFile('public/og-image.jpg');
console.log('✓ icônes, favicon, og-image');
