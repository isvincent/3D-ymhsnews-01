/**
 * 梅高新聞檔案館：即時讀取雲端硬碟「新聞剪輯」資料夾清單。
 * 部署方式見 README。網站會依「年份資料夾」自動產生抽屜，並保留未來 10 年。
 */
const ROOT_ID = '13BCUSDr706Oahv922mA8EaUQfSoAPxsb';
const CACHE_SECONDS = 600; // 10 分鐘內重複造訪直接用快取

function doGet() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('news');
  if (hit) return output_(hit);

  const years = [];
  const folders = DriveApp.getFolderById(ROOT_ID).getFolders();
  while (folders.hasNext()) {
    const folder = folders.next();
    const year = parseInt(folder.getName(), 10); // 「2019年」→ 2019
    if (!year) continue;
    const files = [];
    collect_(folder, files);
    years.push({ year: year, files: files });
  }
  years.sort(function (a, b) { return a.year - b.year; });

  const json = JSON.stringify({ updated: new Date().toISOString().slice(0, 10), years: years });
  if (json.length < 95000) cache.put('news', json, CACHE_SECONDS);
  return output_(json);
}

function collect_(folder, files) {
  const it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    files.push({ id: f.getId(), name: f.getName() });
  }
  const sub = folder.getFolders();
  while (sub.hasNext()) collect_(sub.next(), files);
}

function output_(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}
