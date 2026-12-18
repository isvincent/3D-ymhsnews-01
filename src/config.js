// 網站設定：新增年份或檔案時，通常只需要更新資料來源，不必改程式。
export const CONFIG = {
  // 若已依 README 部署 Google Apps Script，把網址貼在這裡，網站就會即時讀取雲端硬碟清單。
  // 留空時改讀 data/news.json（可用 tools/build-news.mjs 重新產生）。
  liveUrl: '',

  // 雲端硬碟「新聞剪輯」根資料夾
  driveFolderUrl: 'https://drive.google.com/drive/folders/13BCUSDr706Oahv922mA8EaUQfSoAPxsb',

  // 在最新年份之後保留幾個空抽屜
  futureYears: 10,

  // 抽屜櫃每列幾格
  cabinetColumns: 7,
};
