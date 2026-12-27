# 專案交接 — Citation Forge (`citation-forge`)

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 目標與使用情境
- 學術參考文獻格式產生器（9 人陪審團公投榜 Top 100 #064｜語言教育與數理考試）。
- 對標 Cite This For Me / EasyBib / ZoteroBib；80/20 純淨核心：免看廣告、離線填寫書刊網頁論文欄位，即時產出 APA 7、MLA 9、Chicago 17、IEEE、BibTeX 與 RIS。
- 目標裝置：全裝置（桌面 `1280×800` 雙欄並排、手機 `390×844` 精簡「編輯 / 清單」雙分頁）。

## 使用者已確認的偏好、專案例外及原因
- 使用者明確授權一次完成實作、驗收、本機 Git 首次提交、填妥多語目錄名稱、交接文件、登記 Local `catalog.mjs` 與釋放鎖。
- **嚴守 GH 單線發布解耦**：未執行 `gh repo create`、未空等 `gh-throttle.mjs`、未推送 GitHub、未修改公開 `webApps` 目錄。
- Beta 發表標記：採三位數 `RELEASE = 'v001'`，頁首與歷史視窗低調顯示 `v001 · Beta`。
- 語系：Beta 期 UI 採完整繁體中文（`zh-TW`）與英文（`en`）雙語；18 語系共用說明鍵與 `tools/directory-names.json` 已全數填妥。
- 地區屬性：屬 `(C) 可泛化工具`，不加 `data-region` 硬地區標記。

## 檔案分工、資料保存、版本與快取機制
- `index.html`：主頁面與「？」說明對話框（含離線單檔下載、歷史版本、安裝教學、分享工具連結、意見箱、MIT 授權）。
- `style.css`：紙感米白極簡樣式、襯線懸掛縮排引文預覽、等寬 BibTeX 預覽、手機 RWD 雙分頁與安全區留白。
- `formatter.js`：純 JS 零依賴引文引擎（APA 7 / MLA 9 / Chicago 17 / IEEE / BibTeX / RIS、作者解析、DOI 正規化、唯一 BibTeX Key、XSS 安全轉義、預設 3 筆經典範例）。
- `app.js`：狀態管理、富文本複製（`ClipboardItem` HTML+Text 雙軌）、Undo 復原、JSON 備份與還原、PWA 加入主畫面引導、`localStorage` 容錯。
- `locales.js`：18 語系共用鍵 + `uiMessages`（`en`、`zh-TW`）。
- `version.js`：`const RELEASE = 'v001';`（畫面顯示 `v001 · Beta`）。
- `localStorage` 鍵：`citation-forge.language`、`citation-forge.records.v1`、`citation-forge.prefs.v1`。
- `sw.js`：預快取清單含 `./formatter.js`，支援瀏覽器自動查版與安裝版手動更新隔離。

## 單檔離線版產生與驗收、授權和素材來源
- `offline.html` 由 `node tools/prepare-preview.mjs` 自動產生（內嵌 `style.css`、`version.js`、`locales.js`、`formatter.js`、`app.js` 與完整 `LICENSE`）。
- 專屬圖示由 `tools/icons.mjs` 純 Node.js zlib 自製繪製（無第三方素材），`LICENSE` 為 MIT（TaiOne）。

## 本次更新的通用偏好與範本同步狀態
- 依據 `C:\projects\webApp\webapp-kit` 最新規範建立（查核日期：`2026-12-26`），含 `docs/WEBAPP-RULES.md` 與 `.webapp-kit` 基準，遵守 `TASTE.md` 美學憲法與 R053 分享二分原則。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **Local 清單（`catalog.mjs`）**：已登記 `citation-forge` 並完成 `--refresh`（詳見最終執行結果）。
- **GitHub 公開目錄（`webApps`）**：**待 GH 發布員單線建倉與 Pages 驗收後投遞 `directory-queue`**。

## 本機預覽、測試、建置及發布指令
```powershell
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 預期儲存庫：`peterkuo/citation-forge`（公開，**尚未建立**）
- 分支：`main`（本機已初始化並提交首版 `v001 · Beta`）
- 預期 Pages 來源：`main` 根目錄
- 預期正式網址：`https://peterkuo.github.io/citation-forge/`

## 如何查核線上版本與本機待發布內容
- 本機為首次提交（尚無遠端 `origin`），等待常駐窗口「GH 發布員」依序執行 `gh repo create`、推送 `main`、啟用 Pages、核對線上版本與 `directory-queue` 投遞。

## 統計、搜尋驗證及索引狀態
- `site.js` 已配置 GoatCounter 統計端點 `https://taione.goatcounter.com/count`，固定路徑 `/citation-forge/`，僅限 `https://peterkuo.github.io/citation-forge/` 線上造訪觸發；排除本機、`file://`、離線與查詢參數。
- Google Search Console 尚未設定（待上線後按需辦理）。

## 已測項目與結果、實機待測項目
- 自動化測試：`node --test tools/verify.mjs`（含 18 語系共用鍵、離線單檔一致性、SW 快取清單、preview 放行清單、孤兒控件掃描、GoatCounter 隔離、歷史版本規範、`formatter.js` 五大格式＋RIS＋CJK＋機構作者＋XSS 測試）。
- 無頭瀏覽器煙霧與 RWD 檢查：桌面 `1280×800` 與手機 `390×844` 無水平溢位、0 `console.error` / `pageerror`、核心互動流程通過（暫存驗證腳本測完已刪除）。
- 待實機驗收：iOS Safari / Android Chrome 加入主畫面預填名稱、Word/Google Docs 貼上斜體富文本實測。

## 已知限制與下一步
- 下一步：由「**GH 發布員**」接手單線建倉 `peterkuo/citation-forge`、推送 `main`、啟用 GitHub Pages、線上驗收與同步 `webApps` 公開目錄。
- 後續轉正（移除 `Beta`）前：補齊其餘 16 語系 `uiMessages`、通過 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T13:50:59.992Z
- **GitHub 儲存庫**：https://github.com/peterkuo/citation-forge（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/citation-forge/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs citation-forge --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
