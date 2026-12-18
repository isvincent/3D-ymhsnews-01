// 把 data/news-raw.tsv（年份<TAB>檔案ID<TAB>檔名<TAB>類型）轉成網站讀取的 data/news.json。
// 用法：node tools/build-news.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rows = readFileSync(join(root, 'data/news-raw.tsv'), 'utf8').split(/\r?\n/).filter(Boolean);
const years = new Map();
for (const row of rows) {
  const [year, id, name] = row.split('\t');
  if (!years.has(year)) years.set(year, []);
  years.get(year).push({ id, name });
}
const out = {
  updated: new Date().toISOString().slice(0, 10),
  source: 'https://drive.google.com/drive/folders/13BCUSDr706Oahv922mA8EaUQfSoAPxsb',
  years: [...years].sort(([a], [b]) => a - b).map(([year, files]) => ({ year: Number(year), files })),
};
writeFileSync(join(root, 'data/news.json'), JSON.stringify(out, null, 1));
console.log(`news.json：${out.years.length} 個年份、${rows.length} 個檔案`);
