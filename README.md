# Citation Forge

Live site (pending GitHub Pages publication): `https://peterkuo.github.io/citation-forge/`

A clean, ad-free, offline academic citation generator for phones, tablets, and desktops. Fill in source fields for **journal articles, books, web pages, and conference papers** to generate real-time formatted citations in **APA 7, MLA 9, Chicago 17, IEEE, BibTeX, and RIS**—with zero sign-up, zero ads, and rich-text italics preserved when copying.

## Key Features

- **Five citation formats + RIS export**: Instant live preview and bibliography list switching across APA 7, MLA 9, Chicago 17, IEEE, and BibTeX, plus `.bib` and `.ris` export (compatible with Zotero, EndNote, and Mendeley).
- **Rich-text copy (with italics)**: Copies both `text/html` (keeping book/journal titles italicized for Word and Google Docs) and clean `text/plain` simultaneously, plus one-tap in-text citation copy.
- **Smart parsing**: Supports multi-line or `;`-separated authors, `Last, First` or `First Last`, `{Organization}` names, CJK author names, automatic DOI normalization, and collision-free BibTeX citation keys.
- **Offline-first & local backup**: Works completely offline via Service Worker or single-file `offline.html` download (`Ctrl+S` / `⌘S`). Includes one-tap JSON backup/restore and undo toast after deletion or clearing.
- **Starter references included**: Opens with three classic academic references so you can immediately explore styles, sorting, and export without typing from scratch.
- **Installable (PWA)**: Add to Home Screen on iOS Safari or Android Chrome. Installed windows stay on their current version until you tap **Check for updates and install** in Help (`?`).

## Platforms & Privacy

- Responsive layout for desktop (`1280×800`, side-by-side editor & preview/bibliography) and mobile (`390×844`, compact Edit / List tabs).
- **100% client-side**: All references and preferences stay in your browser's `localStorage`. Nothing is uploaded to any server.
- **Analytics**: When hosted on the official GitHub Pages URL, a privacy-friendly GoatCounter pixel counts online page views only (`/citation-forge/`), with no query parameters, user inputs, or offline tracking.

## Languages

- Beta (`v001 · Beta`) provides full UI translations in **English (`en`)** and **Traditional Chinese (`zh-TW`)**, with shared help/install/offline strings in all 18 standard languages.

## Development & Verification

```bash
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author & License

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

Licensed under the [MIT License](./LICENSE).
