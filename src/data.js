import { CONFIG } from './config.js';

/**
 * 解析「日期_主題.pdf」。也容忍少數不規則命名，例如「2026.9.11AI導入…」少了底線，
 * 或日期用 - / 分隔、只有年月。
 */
export function parseName(name) {
  const base = name.replace(/\.(pdf|png|jpe?g)$/i, '').trim();
  const compact = base.match(/^(\d{4})(\d{2})(\d{2})\s*[_＿\-–]?\s*(.*)$/); // 例：20211018_主題
  const m = compact || base.match(/^(\d{4})(?:[.\-\/年](\d{1,2}))?(?:[.\-\/月](\d{1,2}))?日?\s*[_＿\-–]?\s*(.*)$/);
  if (!m) return { date: '', sortKey: '9999', title: base };
  const [, y, mo, d, rest] = m;
  const pad = (v) => (v ? String(v).padStart(2, '0') : '');
  const date = [y, pad(mo), pad(d)].filter(Boolean).join('.');
  const sortKey = `${y}${pad(mo) || '00'}${pad(d) || '00'}`;
  const title = (rest || '').replace(/^[_＿\s]+/, '').trim() || base;
  return { date, sortKey, title };
}

function normalise(raw) {
  // 接受兩種格式：{ years: [{ year, files: [{ id, name }] }] } 或 { years: { "2019": [...] } }
  const list = Array.isArray(raw.years)
    ? raw.years
    : Object.entries(raw.years || {}).map(([year, files]) => ({ year: Number(year), files }));

  const byYear = new Map();
  for (const entry of list) {
    const year = Number(String(entry.year).replace(/\D/g, ''));
    if (!year) continue;
    const files = (entry.files || [])
      .filter((f) => f && f.id && /\.(pdf|png|jpe?g)$/i.test(f.name || f.title || ''))
      .map((f) => {
        const name = f.name || f.title;
        const kind = /\.pdf$/i.test(name) ? 'pdf' : 'image';
        return { id: f.id, name, year, kind, ...parseName(name) };
      })
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey) || a.title.localeCompare(b.title, 'zh-Hant'));
    byYear.set(year, (byYear.get(year) || []).concat(files));
  }
  return byYear;
}

export async function loadNews() {
  const sources = [];
  if (CONFIG.liveUrl) sources.push({ url: CONFIG.liveUrl, live: true });
  sources.push({ url: `data/news.json?v=${Date.now()}`, live: false });

  let lastErr;
  for (const src of sources) {
    try {
      const res = await fetch(src.url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      const byYear = normalise(raw);
      return { byYear, live: src.live, updated: raw.updated || '' };
    } catch (err) {
      lastErr = err;
      console.warn('新聞清單讀取失敗：', src.url, err);
    }
  }
  throw lastErr;
}

/** 依資料決定要做哪些抽屜：第一年 → 最新年份（或今年）＋保留年數。 */
export function buildYearSlots(byYear) {
  const years = [...byYear.keys()].sort((a, b) => a - b);
  const thisYear = new Date().getFullYear();
  const first = years[0] || thisYear;
  const latest = Math.max(years[years.length - 1] || thisYear, thisYear);
  const slots = [];
  for (let y = first; y <= latest + CONFIG.futureYears; y++) {
    const files = byYear.get(y) || [];
    slots.push({ year: y, files, future: y > latest || (y > thisYear && files.length === 0) });
  }
  return slots;
}

export const previewUrl = (id) => `https://drive.google.com/file/d/${id}/preview`;
export const viewUrl = (id) => `https://drive.google.com/file/d/${id}/view`;
