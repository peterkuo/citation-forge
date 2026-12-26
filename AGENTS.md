# Citation Forge (`citation-forge`) 專案規範

- 本專案為 `C:\projects\webApp\citation-forge` 獨立靜態 Web App，獨立 Git 儲存庫（分支 `main`），不依賴 `webapp-kit` 即可執行。
- 開工前先核對共用規範（`../webapp-kit/AGENTS.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md`），並閱讀本專案 `README.md`、`docs/HANDOFF.md` 與 `docs/KNOWLEDGE.md`。
- 專案類型：學術參考文獻格式產生器（Top 100 #064｜語言教育與數理考試），屬 `(C) 可泛化工具`，不加 `data-region` 硬地區標記。
- 版本規則：維持 `version.js` 三位數版號（`v001`），試作期介面低調顯示 `v001 · Beta`。
- 語言策略：Beta 期支援繁體中文（`zh-TW`）與英文（`en`）完整雙語 UI，其餘 16 語系保留共用說明／離線／授權翻譯並自動回退英文 UI；`tools/directory-names.json` 已填妥全 18 語系公開顯示名稱。
- 隱私底線：100% 純前端離線運算、零廣告、零追蹤、免登入；書目僅存本機 `localStorage`；GoatCounter 統計僅在正式站 `https://peterkuo.github.io/citation-forge/` 計數一次，排除參數與書目內容。
- 發布規範：本專案為新 App 首發，遵循 **GH 單線發布解耦**——個別開發對話僅完成驗收、本機 `git commit`、Local `catalog.mjs` 登記與釋放鎖，統一由常駐窗口「GH 發布員」單線建倉、推送、啟用 Pages 並投遞 `directory-queue`。

## 常用指令

```powershell
node tools/prepare-preview.mjs
node tools/icons.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
