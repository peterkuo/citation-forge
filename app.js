'use strict';

(() => {
  const el = id => document.getElementById(id);
  const CF = globalThis.CitationForge;
  const APP_ID = 'citation-forge';
  const LANG_KEY = APP_ID + '.language';
  const DATA_KEY = APP_ID + '.records.v1';
  const PREFS_KEY = APP_ID + '.prefs.v1';
  const VERSION_LABEL = RELEASE + ' · Beta';
  const TOOL_URL = 'https://peterkuo.github.io/citation-forge/';

  const languageSel = el('language');
  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');

  const form = el('sourceForm');
  const typeButtons = [...document.querySelectorAll('.type-btn')];
  const styleButtons = [...document.querySelectorAll('.pill')];
  const fieldGroups = [...document.querySelectorAll('[data-for]')];
  const tabEditor = el('tabEditor');
  const tabList = el('tabList');
  const editorPane = el('editorPane');
  const listPane = el('listPane');

  let toastTimer = 0;
  let undoCallback = null;
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

  let currentType = 'article';
  let currentStyle = 'apa';
  let currentSort = 'auto';
  let mobileTab = 'editor';
  let editingId = null;
  let records = [];
  let isDirty = false;
  let lastSavedCount = 0;

  globalThis.citationForgeCanApplyUpdate = () => !isDirty;

  function activeLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  function ui(key) {
    const code = activeLang();
    const pack = (typeof uiMessages !== 'undefined' && (uiMessages[code] || uiMessages.en)) || {};
    return pack[key] ?? (typeof uiMessages !== 'undefined' ? uiMessages.en[key] : '') ?? key;
  }

  function showToast(message, durationMs = 2000, onUndo = null) {
    if (!toast || !toastText) return;
    clearTimeout(toastTimer);
    undoCallback = onUndo;
    toastText.textContent = String(message ?? '');
    toastUndo.hidden = !onUndo;
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      undoCallback = null;
      toastUndo.hidden = true;
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, onUndo ? 5000 : durationMs);
  }

  toastUndo.onclick = () => {
    const fn = undoCallback;
    undoCallback = null;
    clearTimeout(toastTimer);
    toast.classList.remove('show');
    toastUndo.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
    if (typeof fn === 'function') fn();
  };

  function safeLoadRecords() {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      if (raw === null) return CF.SAMPLE_RECORDS.map(r => CF.normalizeRecord(r));
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return CF.SAMPLE_RECORDS.map(r => CF.normalizeRecord(r));
      return parsed
        .filter(item => item && typeof item === 'object' && !Array.isArray(item))
        .slice(0, 500)
        .map(item => CF.normalizeRecord(item));
    } catch {
      return CF.SAMPLE_RECORDS.map(r => CF.normalizeRecord(r));
    }
  }

  function safeSaveRecords() {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(records));
    } catch {}
    lastSavedCount = records.length;
  }

  function safeLoadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        if (['apa', 'mla', 'chicago', 'ieee', 'bibtex'].includes(p.style)) currentStyle = p.style;
        if (['auto', 'alpha', 'added'].includes(p.sort)) currentSort = p.sort;
      }
    } catch {}
  }

  function safeSavePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ style: currentStyle, sort: currentSort }));
    } catch {}
  }

  function appendCitationNodes(target, formattedHtml, isMono = false) {
    target.replaceChildren();
    target.classList.toggle('mono', isMono);
    if (isMono) {
      target.textContent = formattedHtml
        .replaceAll('&lt;', '<')
        .replaceAll('&gt;', '>')
        .replaceAll('&quot;', '"')
        .replaceAll('&#39;', "'")
        .replaceAll('&amp;', '&');
      return;
    }
    const parts = formattedHtml.split(/(<i>[\s\S]*?<\/i>)/g);
    const decode = str => str
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>')
      .replaceAll('&quot;', '"')
      .replaceAll('&#39;', "'")
      .replaceAll('&amp;', '&');
    for (const part of parts) {
      if (!part) continue;
      if (part.startsWith('<i>') && part.endsWith('</i>')) {
        const em = document.createElement('i');
        em.textContent = decode(part.slice(3, -4));
        target.append(em);
      } else {
        target.append(document.createTextNode(decode(part)));
      }
    }
  }

  function draftFromForm() {
    return CF.normalizeRecord({
      id: editingId || 'preview-draft',
      type: currentType,
      authors: el('fAuthors').value,
      editors: el('fEditors').value,
      year: el('fYear').value,
      date: el('fDate').value,
      title: el('fTitle').value,
      journal: el('fJournal').value,
      volume: el('fVolume').value,
      issue: el('fIssue').value,
      pages: currentType === 'inproceedings' ? el('fConfPages').value : el('fPages').value,
      edition: el('fEdition').value,
      city: el('fCity').value,
      publisher: currentType === 'inproceedings' ? el('fConfPublisher').value : el('fPublisher').value,
      isbn: el('fIsbn').value,
      siteName: el('fSiteName').value,
      accessDate: el('fAccessDate').value,
      booktitle: el('fBooktitle').value,
      location: el('fLocation').value,
      doi: el('fDoi').value,
      url: el('fUrl').value
    });
  }

  function hasAnyDraftContent(d) {
    return Boolean(
      d.title || d.authors || d.journal || d.publisher || d.siteName ||
      d.booktitle || d.doi || d.url || d.year || d.date
    );
  }

  function fillForm(rec) {
    setSourceType(rec.type || 'article');
    el('fAuthors').value = rec.authors || '';
    el('fEditors').value = rec.editors || '';
    el('fYear').value = rec.year || '';
    el('fDate').value = rec.date || '';
    el('fTitle').value = rec.title || '';
    el('fJournal').value = rec.journal || '';
    el('fVolume').value = rec.volume || '';
    el('fIssue').value = rec.issue || '';
    el('fPages').value = rec.type === 'article' ? (rec.pages || '') : '';
    el('fEdition').value = rec.edition || '';
    el('fCity').value = rec.city || '';
    el('fPublisher').value = rec.type === 'book' ? (rec.publisher || '') : '';
    el('fIsbn').value = rec.isbn || '';
    el('fSiteName').value = rec.siteName || '';
    el('fAccessDate').value = rec.accessDate || '';
    el('fBooktitle').value = rec.booktitle || '';
    el('fLocation').value = rec.location || '';
    el('fConfPages').value = rec.type === 'inproceedings' ? (rec.pages || '') : '';
    el('fConfPublisher').value = rec.type === 'inproceedings' ? (rec.publisher || '') : '';
    el('fDoi').value = rec.doi || '';
    el('fUrl').value = rec.url || '';
  }

  function resetForm() {
    editingId = null;
    isDirty = false;
    form.reset();
    el('editingBadge').hidden = true;
    el('cancelEdit').hidden = true;
    el('saveEntry').textContent = ui('addEntry');
    setSourceType(currentType);
    renderPreview();
    renderBibliography();
  }

  function setSourceType(type) {
    currentType = ['article', 'book', 'webpage', 'inproceedings'].includes(type) ? type : 'article';
    for (const btn of typeButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.sourceType === currentType ? 'true' : 'false');
    }
    for (const group of fieldGroups) {
      const allowed = group.dataset.for.split(/\s+/);
      group.hidden = !allowed.includes(currentType);
    }
    renderPreview();
  }

  function setStyle(style) {
    currentStyle = ['apa', 'mla', 'chicago', 'ieee', 'bibtex'].includes(style) ? style : 'apa';
    for (const btn of styleButtons) {
      btn.setAttribute('aria-pressed', btn.dataset.style === currentStyle ? 'true' : 'false');
    }
    safeSavePrefs();
    renderPreview();
    renderBibliography();
  }

  function setMobileTab(tab) {
    mobileTab = tab === 'list' ? 'list' : 'editor';
    tabEditor.setAttribute('aria-selected', mobileTab === 'editor' ? 'true' : 'false');
    tabList.setAttribute('aria-selected', mobileTab === 'list' ? 'true' : 'false');
    editorPane.dataset.mobileHidden = mobileTab === 'editor' ? 'false' : 'true';
    listPane.dataset.mobileHidden = mobileTab === 'list' ? 'false' : 'true';
  }

  function activePreviewSource() {
    const draft = draftFromForm();
    if (hasAnyDraftContent(draft)) return draft;
    if (records.length > 0) return records[0];
    return CF.SAMPLE_RECORDS[2];
  }

  function renderPreview() {
    const source = activePreviewSource();
    const sorted = CF.sortRecords(records, currentStyle, currentSort);
    const keyMap = CF.buildCitationKeys(sorted.some(r => r.id === source.id) ? sorted : [...sorted, source]);
    const idx = sorted.findIndex(r => r.id === source.id);
    const result = CF.formatCitation(source, currentStyle, {
      index: idx >= 0 ? idx + 1 : records.length + 1,
      key: keyMap.get(source.id)
    });
    const box = el('previewBox');
    const isMono = currentStyle === 'bibtex';
    box.classList.toggle('hanging', !isMono && currentStyle !== 'ieee');
    appendCitationNodes(box, result.html, isMono);
    el('intextPreview').textContent = result.inText;
    el('previewModeNote').textContent = isMono ? ui('bibtexNote') : ui('richNote');
  }

  function typeLabel(type) {
    if (type === 'book') return ui('typeBook');
    if (type === 'webpage') return ui('typeWebpage');
    if (type === 'inproceedings') return ui('typeInproceedings');
    return ui('typeArticle');
  }

  async function copyRich(html, plainText, label) {
    let copiedRich = false;
    try {
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined' && html !== null) {
        const item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' })
        });
        await navigator.clipboard.write([item]);
        copiedRich = true;
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(plainText);
      } else {
        throw Error('Clipboard API unavailable');
      }
    } catch {
      const ta = document.createElement('textarea');
      ta.value = plainText;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.append(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove();
    }
    showToast(label || (copiedRich ? ui('copiedRich') : ui('copiedPlain')));
  }

  function renderBibliography() {
    const list = el('bibList');
    const empty = el('emptyState');
    const sorted = CF.sortRecords(records, currentStyle, currentSort);
    const keyMap = CF.buildCitationKeys(sorted);
    const isMono = currentStyle === 'bibtex';

    el('bibCount').textContent = String(records.length);
    el('tabListCount').textContent = String(records.length);
    el('copyAll').disabled = records.length === 0;
    el('exportBib').disabled = records.length === 0;
    el('exportRis').disabled = records.length === 0;
    el('exportJson').disabled = records.length === 0;
    el('clearAll').disabled = records.length === 0;
    empty.hidden = records.length > 0;

    list.replaceChildren();
    sorted.forEach((rec, i) => {
      const formatted = CF.formatCitation(rec, currentStyle, { index: i + 1, key: keyMap.get(rec.id) });
      const li = document.createElement('li');
      li.className = 'bib-item' + (rec.id === editingId ? ' is-editing' : '');

      const entry = document.createElement('div');
      entry.className = 'bib-entry';
      appendCitationNodes(entry, formatted.html, isMono);

      const meta = document.createElement('div');
      meta.className = 'bib-item-meta';

      const tag = document.createElement('span');
      tag.className = 'type-tag';
      tag.textContent = typeLabel(rec.type) + (currentStyle === 'bibtex' ? ` · ${formatted.key}` : '');

      const actions = document.createElement('div');
      actions.className = 'item-actions';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn small';
      copyBtn.textContent = ui('copy');
      copyBtn.onclick = () => {
        const html = isMono ? null : formatted.html;
        copyRich(html, formatted.text, isMono ? ui('copiedPlain') : ui('copiedRich'));
      };

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn small';
      editBtn.textContent = ui('edit');
      editBtn.onclick = () => {
        editingId = rec.id;
        fillForm(rec);
        isDirty = false;
        el('editingBadge').hidden = false;
        el('cancelEdit').hidden = false;
        el('saveEntry').textContent = ui('saveChanges');
        setMobileTab('editor');
        renderBibliography();
        renderPreview();
        el('fTitle').focus({ preventScroll: false });
      };

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn small danger-btn';
      delBtn.textContent = ui('delete');
      delBtn.onclick = () => {
        const prev = records.slice();
        records = records.filter(r => r.id !== rec.id);
        if (editingId === rec.id) resetForm();
        safeSaveRecords();
        renderBibliography();
        renderPreview();
        showToast(ui('deletedOne'), 5000, () => {
          records = prev;
          safeSaveRecords();
          renderBibliography();
          renderPreview();
          showToast(ui('restored'));
        });
      };

      actions.append(copyBtn, editBtn, delBtn);
      meta.append(tag, actions);
      li.append(entry, meta);
      list.append(li);
    });
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', filename);
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function translate() {
    const code = activeLang();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = ui('appTitle');
    el('appTitle').textContent = ui('appTitle');
    languageSel.options[0].textContent = t.auto;
    languageSel.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
    for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
    for (const node of document.querySelectorAll('[data-ui]')) node.textContent = ui(node.dataset.ui);
    for (const node of document.querySelectorAll('[data-ui-placeholder]')) {
      node.setAttribute('placeholder', ui(node.dataset.uiPlaceholder));
    }
    el('saveEntry').textContent = editingId ? ui('saveChanges') : ui('addEntry');
    el('version').textContent = VERSION_LABEL;
    const activeVer = el('activeVersion');
    if (activeVer) activeVer.textContent = VERSION_LABEL;
    const fb = el('feedback');
    if (fb) {
      const params = new URLSearchParams({ app: APP_ID, v: RELEASE, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    renderPreview();
    renderBibliography();
  }

  // Wire header controls
  languageSel.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) languageSel.add(new Option(text.name, code));
  languageSel.onchange = () => {
    choice = matchLanguage(languageSel.value);
    try {
      if (choice) localStorage.setItem(LANG_KEY, choice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });
  el('help').onclick = () => dialog.showModal();
  el('shareTool').onclick = () => copyRich(null, TOOL_URL, ui('copiedToolLink'));
  el('pwaTipBtn').onclick = () => {
    dialog.showModal();
    el('installHeading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Wire tabs
  tabEditor.onclick = () => setMobileTab('editor');
  tabList.onclick = () => setMobileTab('list');

  // Wire source type buttons
  for (const btn of typeButtons) {
    btn.onclick = () => {
      isDirty = true;
      setSourceType(btn.dataset.sourceType);
    };
  }

  // Wire citation style buttons
  for (const btn of styleButtons) {
    btn.onclick = () => setStyle(btn.dataset.style);
  }

  // Wire live input preview
  form.addEventListener('input', () => {
    isDirty = true;
    renderPreview();
  });
  form.addEventListener('change', () => {
    isDirty = true;
    renderPreview();
  });

  el('todayBtn').onclick = () => {
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    el('fAccessDate').value = iso;
    isDirty = true;
    renderPreview();
  };

  form.addEventListener('submit', event => {
    event.preventDefault();
    const draft = draftFromForm();
    if (!draft.title && !draft.authors && !draft.url && !draft.doi) {
      showToast(ui('needTitleOrAuthor'));
      el('fTitle').focus();
      return;
    }
    if (editingId) {
      const idx = records.findIndex(r => r.id === editingId);
      if (idx >= 0) {
        records[idx] = { ...draft, id: editingId, createdAt: records[idx].createdAt };
      } else {
        records.push({ ...draft, id: 'ref-' + Date.now().toString(36), createdAt: Date.now() });
      }
      safeSaveRecords();
      resetForm();
      showToast(ui('updatedEntry'));
    } else {
      const created = { ...draft, id: 'ref-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6), createdAt: Date.now() };
      records.push(created);
      safeSaveRecords();
      resetForm();
      showToast(ui('addedEntry'));
      if (window.innerWidth <= 860) setMobileTab('list');
    }
  });

  el('cancelEdit').onclick = () => resetForm();
  el('clearForm').onclick = () => {
    form.reset();
    isDirty = false;
    renderPreview();
    showToast(ui('fieldsCleared'));
  };

  el('copyPreview').onclick = () => {
    const source = activePreviewSource();
    const sorted = CF.sortRecords(records, currentStyle, currentSort);
    const keyMap = CF.buildCitationKeys(sorted.some(r => r.id === source.id) ? sorted : [...sorted, source]);
    const idx = sorted.findIndex(r => r.id === source.id);
    const out = CF.formatCitation(source, currentStyle, { index: idx >= 0 ? idx + 1 : records.length + 1, key: keyMap.get(source.id) });
    if (currentStyle === 'bibtex') copyRich(null, out.text, ui('copiedPlain'));
    else copyRich(out.html, out.text, ui('copiedRich'));
  };

  el('copyPreviewPlain').onclick = () => {
    const source = activePreviewSource();
    const sorted = CF.sortRecords(records, currentStyle, currentSort);
    const keyMap = CF.buildCitationKeys(sorted.some(r => r.id === source.id) ? sorted : [...sorted, source]);
    const idx = sorted.findIndex(r => r.id === source.id);
    const out = CF.formatCitation(source, currentStyle, { index: idx >= 0 ? idx + 1 : records.length + 1, key: keyMap.get(source.id) });
    copyRich(null, out.text, ui('copiedPlain'));
  };

  el('copyIntext').onclick = () => {
    copyRich(null, el('intextPreview').textContent, ui('copiedIntext'));
  };

  el('sortMode').onchange = () => {
    currentSort = el('sortMode').value;
    safeSavePrefs();
    renderBibliography();
    renderPreview();
  };

  el('copyAll').onclick = () => {
    if (!records.length) return;
    const sorted = CF.sortRecords(records, currentStyle, currentSort);
    const keyMap = CF.buildCitationKeys(sorted);
    const items = sorted.map((rec, i) => CF.formatCitation(rec, currentStyle, { index: i + 1, key: keyMap.get(rec.id) }));
    const plain = items.map(x => x.text).join('\n\n');
    const html = currentStyle === 'bibtex'
      ? null
      : items.map(x => `<p style="padding-left:2em;text-indent:-2em;margin:0 0 0.8em;">${x.html}</p>`).join('\n');
    copyRich(html, plain, ui('copiedAll').replace('{n}', String(sorted.length)));
  };

  el('exportBib').onclick = () => {
    if (!records.length) return;
    const sorted = CF.sortRecords(records, 'bibtex', currentSort);
    const keyMap = CF.buildCitationKeys(sorted);
    const body = sorted.map(rec => CF.formatCitation(rec, 'bibtex', { key: keyMap.get(rec.id) }).text).join('\n\n') + '\n';
    downloadFile('references.bib', body, 'application/x-bibtex;charset=utf-8');
    showToast(ui('exportedBib'));
  };

  el('exportRis').onclick = () => {
    if (!records.length) return;
    const sorted = CF.sortRecords(records, 'apa', currentSort);
    const body = sorted.map(rec => CF.formatRis(rec)).join('\n\n') + '\n';
    downloadFile('references.ris', body, 'application/x-research-info-systems;charset=utf-8');
    showToast(ui('exportedRis'));
  };

  el('exportJson').onclick = () => {
    const payload = {
      app: APP_ID,
      version: RELEASE,
      exportedAt: new Date().toISOString(),
      records
    };
    downloadFile('citation-forge-backup.json', JSON.stringify(payload, null, 2) + '\n', 'application/json;charset=utf-8');
    showToast(ui('exportedJson'));
  };

  el('importJsonBtn').onclick = () => el('importJsonFile').click();
  el('importJsonFile').onchange = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw Error('Too large');
      const parsed = JSON.parse(await file.text());
      const incoming = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.records) ? parsed.records : null);
      if (!incoming) throw Error('Invalid structure');
      const cleaned = incoming
        .filter(item => item && typeof item === 'object' && !Array.isArray(item))
        .slice(0, 500)
        .map(item => CF.normalizeRecord(item));
      if (!cleaned.length) throw Error('Empty');
      const prev = records.slice();
      records = cleaned;
      safeSaveRecords();
      renderBibliography();
      renderPreview();
      showToast(ui('importedJson').replace('{n}', String(cleaned.length)), 5000, () => {
        records = prev;
        safeSaveRecords();
        renderBibliography();
        renderPreview();
        showToast(ui('restored'));
      });
    } catch {
      showToast(ui('importFailed'));
    }
  };

  el('loadSamples').onclick = () => {
    records = CF.SAMPLE_RECORDS.map(r => CF.normalizeRecord(r));
    safeSaveRecords();
    renderBibliography();
    renderPreview();
    showToast(ui('loadedSamples'));
  };

  el('clearAll').onclick = () => {
    if (!records.length) return;
    const prev = records.slice();
    records = [];
    safeSaveRecords();
    if (editingId) resetForm();
    renderBibliography();
    renderPreview();
    showToast(ui('clearedAll'), 5000, () => {
      records = prev;
      safeSaveRecords();
      renderBibliography();
      renderPreview();
      showToast(ui('restored'));
    });
  };

  // Boot
  safeLoadPrefs();
  records = safeLoadRecords();
  lastSavedCount = records.length;
  el('sortMode').value = currentSort;
  setStyle(currentStyle);
  setSourceType('article');
  setMobileTab('editor');
  translate();
})();
