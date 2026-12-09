/**
 * Turns docs/hadith-chapter-names.md into the SQL that fills in Arabic chapter
 * names.
 *
 * It prints; it does not write. Nothing reaches the database until the owner
 * has approved the list and the output is piped into psql:
 *
 *   node scripts/apply-chapter-names.mjs | psql "$DATABASE_URL"
 *
 * Each statement is matched on the collection name and the English title as it
 * stands today, so a title that has already changed is left alone rather than
 * overwritten with a guess.
 */
import { readFileSync } from 'node:fs';

const FILE = new URL('../docs/hadith-chapter-names.md', import.meta.url);
const sql = (value) => `'${String(value).replaceAll("'", "''")}'`;

const lines = readFileSync(FILE, 'utf8').split('\n');
let collection = null;
const rows = [];

for (const line of lines) {
  const heading = line.match(/^## (.+)$/);
  if (heading) {
    collection = heading[1].trim();
    continue;
  }
  if (!collection || !line.startsWith('|')) continue;
  const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
  if (cells.length !== 2) continue;
  if (cells[0] === 'English as it stands' || cells[0].startsWith('---')) continue;
  rows.push({ collection, english: cells[0], arabic: cells[1] });
}

if (rows.length === 0) {
  console.error('No mappings found in docs/hadith-chapter-names.md');
  process.exit(1);
}

console.log('-- Arabic chapter names, from docs/hadith-chapter-names.md');
console.log(`-- ${rows.length} mappings, applied by collection name and English title.\n`);
for (const row of rows) {
  console.log(`-- ${row.collection} · ${row.english}`);
  console.log(
    'update hadith_books b\n'
    + `   set name_ar = ${sql(row.arabic)}\n`
    + '  from hadith_collections c\n'
    + ` where c.id = b.collection_id\n`
    + `   and c.name_ar = ${sql(row.collection)}\n`
    + `   and b.name_en = ${sql(row.english)};\n`,
  );
}
console.error(`${rows.length} mappings printed; nothing written.`);
