# 梅高新聞檔案館

**桃園市立楊梅高級中等學校　歷年新聞剪輯 3D 互動展間**

這是一間可以在瀏覽器裡走進去的 3D 新聞編輯室，收錄楊梅高中 2009 年以來的新聞剪輯。後牆有一座年份抽屜櫃：點一個抽屜，那一年的剪報會一張張飛出來；點一張剪報，就能閱讀雲端硬碟上的 PDF 原件。最後十格抽屜上了鎖，保留給未來十年。

- 首頁：`index.html`
- 支援電腦、平板、手機，直向橫向都可以（RWD）
- 可安裝到主畫面，離線也能進入展間（PWA）
- 純靜態網站，不需要後端，可以直接放在 GitHub Pages

---

## 目錄

1. [功能](#功能)
2. [操作方式](#操作方式)
3. [專案架構](#專案架構)
4. [上傳到 GitHub 並發佈](#上傳到-github-並發佈)
5. [新增年份與剪報](#新增年份與剪報)
6. [RWD 響應式設計](#rwd-響應式設計)
7. [PWA 漸進式網頁應用程式](#pwa-漸進式網頁應用程式)
8. [本機預覽](#本機預覽)
9. [設定值](#設定值)
10. [技術與授權](#技術與授權)
11. [常見問題](#常見問題)

---

## 功能

| 區域 | 內容 | 互動 |
|---|---|---|
| 年份抽屜櫃 | 每格一個年份，標示剪報數。最新年份之後保留 10 格上鎖抽屜 | 點抽屜拉開，剪報飛出排好，左側（手機在下方）列出標題清單 |
| 剪報紙張 | 每張印著日期與標題，貼著膠帶，邊緣泛黃 | 點紙張或標題就打開 PDF，可切換上一則、下一則 |
| 校徽 | 後牆牌匾、地毯中央、App 圖示 | — |
| 印刷機 | 滾筒、飛輪、齒輪轉動，紙帶捲動，出紙台疊報紙 | 點一下全速印號外，警示燈旋轉，儀表指針跳動 |
| 新聞牆 | 右牆大螢幕，有統計儀表板、焦點剪報、歷年時間軸三種畫面 | 點一下切換畫面 |
| 辦公桌螢幕 | 剪報索引捲動、伺服器狀態、版面圓餅圖 | — |
| 典藏環境監測 | 溫度、濕度、照度儀表與濕度曲線 | 點一下看保存說明 |
| 擺鐘 | 照真實時間走，鐘擺會擺動 | 點一下報時 |
| LED 跑馬燈 | 抽屜櫃上方捲動最新剪報標題 | — |
| 人物 | 記者、總編輯、檔案管理員（會巡走）、印刷技師、讀報學生 | 點人物會揮手、轉頭看你、說話，說的內容來自真實剪報資料 |
| 其他 | 吊扇、地球儀、收音機（原創片頭曲）、三腳架相機（閃光燈）、牆上裱框剪報 | 都可以點 |

所有音效都由 Tone.js 即時合成，沒有外部音檔。

## 操作方式

| | 電腦 | 手機／平板 |
|---|---|---|
| 旋轉視角 | 左鍵拖曳 | 單指拖曳 |
| 縮放 | 滾輪 | 雙指開合 |
| 平移 | 右鍵拖曳 | 雙指拖曳 |
| 回到全景 | 「全景」按鈕或 Esc | 「全景」按鈕 |
| 剪報上下則 | ← → 方向鍵 | ‹ › 按鈕 |

工具列另有「抽屜櫃」「導覽」「音效」「安裝」「說明」。

網址可加參數直接進入特定畫面：`?view=cabinet` 直接到抽屜櫃，`?view=tour` 自動導覽。PWA 捷徑選單也用這兩個網址。

---

## 專案架構

```
ymhs-news-archive/
├── index.html                  首頁（介面、PWA 標籤、import map）
├── styles.css                  介面樣式與 RWD 斷點
├── manifest.webmanifest        PWA 設定：名稱、圖示、顏色、捷徑
├── sw.js                       Service Worker：離線快取與更新
├── .nojekyll                   讓 GitHub Pages 原樣提供所有檔案
├── .gitignore
├── README.md
├── 校徽.jpg                     原始校徽檔
│
├── .github/
│   └── workflows/
│       └── pages.yml           推送後自動發佈到 GitHub Pages
│
├── src/                        網站程式（ES 模組）
│   ├── main.js                 主程式：場景、鏡頭、點擊、抽屜、PDF 檢視、導覽、RWD
│   ├── config.js               ★ 設定檔：即時清單網址、保留年數、每列格數
│   ├── data.js                 讀取清單、解析「日期_主題.pdf」、產生年份抽屜
│   ├── pwa.js                  註冊 Service Worker、安裝按鈕、離線提示
│   ├── world.js                房間、窗景、燈光、家具、校徽牌匾、地毯
│   ├── cabinet.js              年份抽屜櫃、LED 跑馬燈
│   ├── papers.js               剪報紙張的產生、排列、飛行動畫
│   ├── people.js               五位可互動人物（關節骨架與動作）
│   ├── machines.js             印刷機、吊扇、擺鐘、儀表、新聞牆、螢幕、地球儀、收音機、相機
│   ├── audio.js                Tone.js 音效
│   ├── textures.js             以 Canvas 繪製木紋、地板、報紙等貼圖
│   └── kit.js                  建模小工具
│
├── data/
│   ├── news.json               網站讀取的剪報清單（年份 → 檔案 ID 與檔名）
│   └── news-raw.tsv            清單原始表格，可用工具轉成 news.json
│
├── assets/
│   └── emblem.jpg              校徽（3D 場景與介面用）
│
├── icons/                      PWA 與瀏覽器圖示
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── maskable-512.png        Android 自適應圖示
│   ├── apple-touch-icon.png    iPhone／iPad 主畫面圖示
│   └── favicon-32.png
│
├── vendor/                     第三方程式庫（本機存放，不依賴 CDN）
│   ├── three/
│   │   ├── three.module.js
│   │   ├── three.core.js
│   │   ├── LICENSE
│   │   └── addons/
│   │       ├── controls/OrbitControls.js
│   │       └── geometries/RoundedBoxGeometry.js
│   ├── gsap.min.js
│   ├── Tone.js
│   └── LICENSES.md
│
├── apps-script/
│   └── Code.gs                 Google Apps Script：即時讀取雲端硬碟清單
│
└── tools/
    ├── build-news.mjs          news-raw.tsv → news.json
    └── serve.py                本機預覽伺服器（停用快取）
```

---

## 上傳到 GitHub 並發佈

### 方法一：網頁上傳（不需要安裝任何程式）

1. 登入 GitHub，按右上角「＋ → New repository」。名稱例如 `ymhs-news-archive`，選 **Public**，按 Create。
2. 在新 repo 頁面點「uploading an existing file」。
3. 把整個專案資料夾的內容拖進去，注意要包含 `.github`、`.nojekyll` 這兩個以「.」開頭的項目。
   - Windows 檔案總管預設看不到隱藏檔，請先在「檢視 → 顯示 → 隱藏的項目」打勾。
   - 如果網頁拖曳上傳漏掉 `.github` 資料夾，可改用下面的方法二，或到 repo 按「Add file → Create new file」，檔名輸入 `.github/workflows/pages.yml`，再貼上內容。
4. 按「Commit changes」。
5. 到 **Settings → Pages**，「Build and deployment」的 Source 選 **GitHub Actions**。
6. 到 **Actions** 分頁等「發佈到 GitHub Pages」跑完（約 1 分鐘），網址會是：
   `https://<你的帳號>.github.io/ymhs-news-archive/`

### 方法二：Git 指令

在專案資料夾開 PowerShell：

```powershell
git init -b main
```

```powershell
git add .
```

```powershell
git commit -m "梅高新聞檔案館初版"
```

```powershell
git remote add origin https://github.com/<你的帳號>/ymhs-news-archive.git
```

```powershell
git push -u origin main
```

接著照方法一的第 5、6 步開啟 Pages。之後每次 `git push`，網站都會自動更新。

### 不想用 Actions？

到 Settings → Pages，把 Source 改成「Deploy from a branch」，選 `main` 和 `/ (root)` 也能發佈。差別是 Service Worker 的版本號不會自動更新，改了檔案後請手動把 `sw.js` 的 `const VERSION = 'v1'` 改成 `'v2'`、`'v3'`……

---

## 新增年份與剪報

雲端硬碟根資料夾：https://drive.google.com/drive/folders/13BCUSDr706Oahv922mA8EaUQfSoAPxsb

維持原本的放法就好：

- 每年一個資料夾，名稱以年份開頭，例如「2027年」。
- 檔名格式是 `日期_主題.pdf`。日期寫 `2027.03.05`、`2027.3.5` 或 `20270305` 都可以，底線也可以省略，網站會自動解析。也支援 PNG、JPG 圖片。
- 檔案分享權限設為「知道連結的任何人都能檢視」，網站才能嵌入顯示。

網站自動處理的部分：

- 依年份資料夾產生抽屜，同一抽屜內依日期排序。
- 最新年份之後永遠保留 10 格上鎖抽屜。例如 2027 年有了剪報，保留區就自動變成 2028–2037。
- 年份增加時，櫃子自動多一列。新聞牆、統計、跑馬燈也會跟著更新。

網站有兩種方式得知雲端多了新檔案，擇一即可。

### 方式 A：即時同步（推薦，設定一次就好）

1. 打開 https://script.google.com ，按「新專案」，把 `apps-script/Code.gs` 全部貼上並存檔。
2. 按右上「部署 → 新增部署作業」，類型選「網頁應用程式」。
   - 執行身分：**我**
   - 誰可以存取：**所有人**
3. 按「部署」並授權，複製產生的網址（結尾是 `/exec`）。
4. 打開 `src/config.js`，把網址貼進 `liveUrl: ''` 的引號中，然後上傳到 GitHub。

完成後，新的剪報放進雲端硬碟，網站最慢 10 分鐘內就會出現。如果即時連線失敗，網站會自動改用 `data/news.json`。

### 方式 B：更新清單檔

1. 把清單整理成 `data/news-raw.tsv`。每行一筆，欄位用 Tab 分隔：`年份	檔案ID	檔名	類型`。檔案 ID 是雲端網址 `/file/d/` 後面那一段。
2. 執行下面的指令，重新產生 `data/news.json`：

   ```powershell
   node tools/build-news.mjs
   ```

3. 把 `data/` 上傳到 GitHub。

---

## RWD 響應式設計

| 裝置 | 版面 |
|---|---|
| 桌機（>1100px） | 工具列在右上，抽屜清單在左側，剪報排在右側空間 |
| 大螢幕（≥1600px） | 字級與清單加寬 |
| 平板（721–1100px） | 清單變窄，工具列按鈕縮小 |
| 手機直向（≤720px） | 工具列移到畫面底部（拇指好按），清單從下方滑出，剪報排在上半部 |
| 手機橫向（高度 ≤500px） | 頂列與工具列壓縮成單行圖示，清單在左側，PDF 全螢幕 |
| 極窄手機（≤360px） | 按鈕與字級再縮小 |

另外還有這些處理：

- 剪報的排列欄數與鏡頭距離，依「沒被清單遮住的實際畫面區域」計算，所以任何尺寸都能看到全部剪報。
- 視窗縮放或手機轉向時，剪報會自動重新排列，鏡頭也會重新取景。
- 支援 iPhone 瀏海與圓角安全區（`env(safe-area-inset-*)`），並使用 `100dvh` 避免網址列遮住畫面。
- 手機自動降低解析度倍率（最高 1.5 倍），陰影貼圖也縮小，以保持流暢。
- 觸控裝置不顯示滑鼠提示框。系統開啟「減少動態效果」時，介面動畫會關閉。

## PWA 漸進式網頁應用程式

- **可安裝**：Chrome 和 Edge 會出現「安裝」按鈕。iPhone 和 iPad 請用 Safari 的「分享 → 加入主畫面」，按工具列「安裝」會顯示這個提示。
- **獨立視窗**：安裝後以 App 形式開啟，沒有網址列，使用校徽圖示與梅高紫主題色。
- **離線瀏覽**：`sw.js` 會預先快取網站本體與 3D 程式庫，沒有網路也能進入展間、開抽屜、看剪報標題。PDF 原件存在雲端硬碟，需要網路才能開啟，離線時會跳出提示。
- **永遠最新**：首頁和 `data/news.json` 採「網路優先」，其餘檔案採「先快取、背景更新」。GitHub Actions 每次發佈時會自動更換快取版本，使用者下次開啟會看到「網站已更新」的提示。
- **捷徑**：在手機上長按 App 圖示，可直接進入「抽屜櫃」或「自動導覽」。

PWA 必須透過 **HTTPS** 或 `localhost` 才會啟用。GitHub Pages 本身就是 HTTPS。

## 本機預覽

網站使用 ES 模組，不能直接雙擊 `index.html`，請用網頁伺服器開啟：

```powershell
python tools/serve.py 8765
```

然後在瀏覽器打開 http://localhost:8765 。

## 設定值

`src/config.js`：

| 設定 | 預設 | 說明 |
|---|---|---|
| `liveUrl` | `''` | Apps Script 網址。留空則讀 `data/news.json` |
| `driveFolderUrl` | 雲端根資料夾 | 參考用 |
| `futureYears` | `10` | 最新年份後保留幾格抽屜 |
| `cabinetColumns` | `7` | 抽屜櫃每列幾格 |

## 技術與授權

| 技術 | 用途 |
|---|---|
| [Three.js](https://threejs.org/) 0.187 | 3D 幾何、材質、光源（日光、聚光、點光、半球光）、陰影、鏡頭與 OrbitControls |
| [GSAP](https://gsap.com/) 3.15 | 抽屜、剪報、鏡頭飛行與導覽的動畫 |
| [Tone.js](https://tonejs.github.io/) 15.1 | 即時合成音效與收音機片頭曲 |
| Canvas 2D | 即時繪製新聞牆、儀表板、螢幕、跑馬燈、剪報紙面 |
| Web App Manifest、Service Worker | PWA 安裝與離線 |
| Google Apps Script | 即時列出雲端硬碟檔案（選用） |

需求清單也提到 Babylon.js、CesiumJS、MapLibre 與 Rapier，這裡沒有用：

- Babylon.js 與 Three.js 功能重疊，同一頁放兩套 3D 引擎會拖慢手機。
- CesiumJS、MapLibre 是地圖引擎，室內場景用不到。
- Rapier 是物理引擎，這裡的運動都是設計好的動畫，不需要物理模擬。

第三方程式庫的授權見 `vendor/LICENSES.md`。新聞剪輯的著作權屬於各原刊登媒體，本網站僅供校史典藏與教學使用。

## 常見問題

**打開是黑畫面或一直顯示「整理剪報中」？**
請確認是用網頁伺服器或 GitHub Pages 開啟，不是直接雙擊檔案。也請確認瀏覽器支援 WebGL（新版 Chrome、Edge、Safari、Firefox 都支援）。

**PDF 顯示「需要權限」？**
那個檔案在雲端硬碟上沒有公開。請把分享權限改成「知道連結的任何人」。

**改了檔案，手機上還是舊版？**
PWA 會快取網站。GitHub Actions 發佈時會自動換版本；如果是手動發佈，請改 `sw.js` 的 `VERSION`。使用者重新整理一次就會更新。

**2015 年的抽屜是空的？**
雲端硬碟「2015年」資料夾目前沒有檔案。補上檔案後，抽屜就會自動裝滿。
