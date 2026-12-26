# Citation Forge 專案知識庫（KNOWLEDGE）

## 🎯 願景、憲法與真人原話（神聖不可動）
- Top 100 #064（語言教育與數理考試）：對標 Cite This For Me / EasyBib / ZoteroBib，解決免費站廣告惡劣、強迫看廣告才准複製的痛點。
- 80/20 純淨核心：離線填寫書刊網頁論文欄位，即時產出 APA 7 / MLA 9 / Chicago 17 / IEEE + BibTeX 匯出。
- 技術紅線：100% 純前端靜態網頁（零後端、免登入、零廣告、3 秒即開），開箱即有預設範例，桌面與手機 RWD 高質感排版，嚴防 iOS Safari 記憶體與相容性坑；附 JSON 備份與 PWA 加入主畫面引導。
- 首發採 GH 單線解耦模式，本機驗收提交後交由常駐窗口「GH 發布員」建倉與發布。

## 💡 給人看的技術真相與決策依據
- **富文本斜體複製**：採用 `ClipboardItem` 雙軌寫入 `text/html`（書名/期刊名 `<i>`）與 `text/plain`，不支援或被擋時自動降級純文字複製，讓使用者貼進 Word / Google Docs 直接保留斜體。
- **三位數版號與 Beta 標記**：依規範 `version.js` 維持 `const RELEASE = 'v001';`，`Beta` 只在介面顯示層附加（`v001 · Beta`），避免破壞自動升版與歷史索引的正規表達式。
- **零 `innerHTML` 拼接使用者字串**：`formatter.js` 先全數 `escapeHtml`，`app.js` 的 `appendCitationNodes` 只將受信任的 `<i>...</i>` 區段轉換為真實 `<i>` DOM 節點，杜絕 XSS。
- **Beta 期雙語策略**：保留範本完整 18 語系 `messages` 共用鍵與 18 語系 `tools/directory-names.json`；專用 `uiMessages` 先完整支援 `en` 與 `zh-TW`，其餘語系自動回退英文，節省開發期翻譯成本。

## ⭐ 核心決策與踩坑解法
- `sw.js` 快取清單須包含新增的 `./formatter.js`，否則離線模式缺模組。
- `index.html` 中只對 JS 實際查找的元素保留 `id`，避免 `tools/verify.mjs` 靜態孤兒控件檢查誤報。
- 預設 3 筆真實經典範例（Vaswani 2017、Cormen 2022、Turing 1950）可在未輸入或剛打開時立即體驗 5 種格式差異。

## 📥 近期收件區
- 2026-12-26：完成 `v001 · Beta` 首次實作與本機驗收，標註待 GH 發布員單線建倉與 Pages 發布。
