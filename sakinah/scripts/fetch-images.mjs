/**
 * Builds the bundled Islamic images library.
 *
 * Source: Wikimedia Commons (freely licensed files only). For each category we
 * search Commons, keep files whose licence is CC0 / public domain / CC BY /
 * CC BY-SA, download a large rendition and write two WebP sizes with sharp.
 * Attribution (author, licence, source page) is stored with every image and
 * shown in the UI, which the licence requires.
 *
 * Re-run with `npm run data:images`.
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', 'data', 'images');
const FILES = path.join(ROOT, 'public', 'images');
const UA = 'SakinahBuild/1.0 (student project; contact: none)';

const CATEGORIES = [
  { id: 'mosques', nameAr: 'المساجد', nameEn: 'Mosques', query: 'mosque interior architecture', take: 6 },
  { id: 'calligraphy', nameAr: 'الخط العربي', nameEn: 'Calligraphy', query: 'Arabic calligraphy panel', take: 6 },
  { id: 'patterns', nameAr: 'الزخارف', nameEn: 'Ornament', query: 'Islamic geometric pattern tiles', take: 6 },
  { id: 'manuscripts', nameAr: 'المصاحف', nameEn: 'Manuscripts', query: 'Quran manuscript folio', take: 6 },
  { id: 'architecture', nameAr: 'العمارة', nameEn: 'Architecture', query: 'mihrab dome mosque', take: 6 },
];

const OK_LICENSE = /^(cc0|public domain|pd|cc by(-sa)? \d)/i;

async function commonsSearch(query, limit) {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search' +
    `&gsrsearch=${encodeURIComponent(`filetype:bitmap ${query}`)}` +
    `&gsrnamespace=6&gsrlimit=${limit}` +
    '&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1600';
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`commons ${res.status}`);
  const json = await res.json();
  return Object.values(json.query?.pages ?? {}).map((p) => ({ title: p.title, info: p.imageinfo?.[0] }));
}

const stripHtml = (s) =>
  String(s ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

const slug = (s, n = 40) =>
  s
    .replace(/^File:/, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, n) || 'image';

await mkdir(OUT, { recursive: true });
await mkdir(FILES, { recursive: true });

const images = [];
const used = new Set();
let n = 0;

for (const cat of CATEGORIES) {
  const results = await commonsSearch(cat.query, cat.take * 4);
  let kept = 0;
  for (const r of results) {
    if (kept >= cat.take) break;
    const info = r.info;
    if (!info) continue;
    const license = stripHtml(info.extmetadata?.LicenseShortName?.value);
    if (!OK_LICENSE.test(license)) continue;
    if ((info.width ?? 0) < 1200) continue;
    if (used.has(r.title)) continue;
    used.add(r.title);

    try {
      const res = await fetch(info.thumburl ?? info.url, { headers: { 'User-Agent': UA } });
      if (!res.ok) throw new Error(`img ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      n += 1;
      const id = `${cat.id}-${String(kept + 1).padStart(2, '0')}`;
      const full = `${id}.webp`;
      const thumb = `${id}-thumb.webp`;

      const base = sharp(buf).rotate();
      const meta = await base.metadata();
      const wide = await base.clone().resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(FILES, full));
      await base.clone().resize({ width: 520, withoutEnlargement: true }).webp({ quality: 72 }).toFile(path.join(FILES, thumb));

      const artist = stripHtml(info.extmetadata?.Artist?.value).slice(0, 120);
      images.push({
        id,
        category: cat.id,
        title: stripHtml(r.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '')),
        src: `/images/${full}`,
        thumb: `/images/${thumb}`,
        width: wide.width,
        height: wide.height,
        ratio: Number((wide.width / wide.height).toFixed(3)),
        credit: artist || 'Wikimedia Commons contributor',
        license,
        licenseUrl: stripHtml(info.extmetadata?.LicenseUrl?.value) || 'https://commons.wikimedia.org/wiki/Commons:Licensing',
        sourceUrl: info.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(r.title)}`,
        originalWidth: meta.width,
      });
      kept += 1;
    } catch (err) {
      console.warn(`skip ${r.title}: ${err.message}`);
    }
  }
  console.log(`${cat.id}: ${kept} images`);
}

await writeFile(
  path.join(OUT, 'index.json'),
  JSON.stringify({
    source: {
      name: 'Wikimedia Commons',
      url: 'https://commons.wikimedia.org',
      note: 'Freely licensed files only (CC0, public domain, CC BY, CC BY-SA). Attribution is shown in the gallery.',
      retrieved: new Date().toISOString().slice(0, 10),
    },
    categories: CATEGORIES.map(({ id, nameAr, nameEn }) => ({ id, nameAr, nameEn })),
    images,
  }),
);
console.log(`wrote ${images.length} images`);
