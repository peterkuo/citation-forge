'use strict';

(function (root) {
  const MONTHS_LONG = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const MONTHS_APA_SHORT = [
    'Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June',
    'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'
  ];
  const MONTHS_MLA_SHORT = [
    'Jan.', 'Feb.', 'Mar.', 'Apr.', 'May', 'June',
    'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'
  ];
  const MONTHS_BIB = [
    'jan', 'feb', 'mar', 'apr', 'may', 'jun',
    'jul', 'aug', 'sep', 'oct', 'nov', 'dec'
  ];
  const PARTICLE_WORDS = new Set([
    'van', 'von', 'de', 'del', 'della', 'di', 'da', 'la', 'le', 'du', 'des', 'dos', 'das', 'ter', 'ten', 'bin', 'al'
  ]);
  const CJK_RE = /[\u3400-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/;
  const STOP_WORDS = new Set(['a', 'an', 'the', 'on', 'in', 'of', 'for', 'to', 'and', 'or', 'is', 'at', 'by', 'with']);

  function escapeHtml(value) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }

  function escapeBib(value) {
    return String(value ?? '')
      .replaceAll('\\', '\\textbackslash{}')
      .replaceAll('{', '\\{')
      .replaceAll('}', '\\}')
      .replaceAll('&', '\\&')
      .replaceAll('%', '\\%')
      .replaceAll('$', '\\$')
      .replaceAll('#', '\\#')
      .replaceAll('_', '\\_');
  }

  function cleanText(value) {
    return String(value ?? '').trim().replace(/\s+/g, ' ');
  }

  function stripTrailingPunct(text) {
    return cleanText(text).replace(/[.,;:\s]+$/, '');
  }

  function ensurePeriod(text) {
    const cleaned = cleanText(text);
    if (!cleaned) return '';
    return /[.!?。！？…"”’]$/.test(cleaned) ? cleaned : cleaned + '.';
  }

  function normalizeDoi(raw) {
    let doi = cleanText(raw);
    if (!doi) return '';
    doi = doi.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
      .replace(/^doi:\s*/i, '')
      .replace(/\s+/g, '')
      .replace(/[.,;]+$/, '');
    return doi;
  }

  function normalizeUrl(raw) {
    const url = cleanText(raw);
    if (!url) return '';
    if (/^https?:\/\//i.test(url)) return url;
    if (/^www\./i.test(url)) return 'https://' + url;
    return url;
  }

  function ordinal(raw) {
    const cleaned = cleanText(raw);
    if (!cleaned) return '';
    const numMatch = /^(\d+)$/.exec(cleaned);
    if (!numMatch) return cleaned.replace(/\s*ed\.?$/i, '').trim();
    const n = Number(numMatch[1]);
    const mod100 = n % 100;
    let suffix = 'th';
    if (mod100 < 11 || mod100 > 13) {
      if (n % 10 === 1) suffix = 'st';
      else if (n % 10 === 2) suffix = 'nd';
      else if (n % 10 === 3) suffix = 'rd';
    }
    return n + suffix;
  }

  function normalizePages(raw, enDash = true) {
    let p = cleanText(raw);
    if (!p) return '';
    p = p.replace(/^(?:pp?\.|pages?)\s*/i, '');
    if (enDash) p = p.replace(/\s*(?:--|-|—)\s*/g, '–');
    else p = p.replace(/\s*(?:–|—)\s*/g, '-');
    return p;
  }

  function parseDateParts(raw) {
    const cleaned = cleanText(raw);
    if (!cleaned) return null;
    const iso = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/.exec(cleaned);
    if (iso) {
      const year = iso[1];
      const month = iso[2] ? Number(iso[2]) : null;
      const day = iso[3] ? Number(iso[3]) : null;
      if (month !== null && (month < 1 || month > 12)) return { year, month: null, day: null, raw: cleaned };
      if (day !== null && (day < 1 || day > 31)) return { year, month, day: null, raw: cleaned };
      return { year, month, day, raw: cleaned };
    }
    const yearOnly = /^(\d{4})$/.exec(cleaned);
    if (yearOnly) return { year: yearOnly[1], month: null, day: null, raw: cleaned };
    return { year: '', month: null, day: null, raw: cleaned };
  }

  function formatDateLong(raw) {
    const d = parseDateParts(raw);
    if (!d) return '';
    if (d.year && d.month && d.day) return `${MONTHS_LONG[d.month - 1]} ${d.day}, ${d.year}`;
    if (d.year && d.month) return `${MONTHS_LONG[d.month - 1]} ${d.year}`;
    return d.year || d.raw;
  }

  function formatDateApa(raw, fallbackYear) {
    const d = parseDateParts(raw);
    if (d && d.year) {
      if (d.month && d.day) return `${d.year}, ${MONTHS_LONG[d.month - 1]} ${d.day}`;
      if (d.month) return `${d.year}, ${MONTHS_LONG[d.month - 1]}`;
      return d.year;
    }
    const y = cleanText(fallbackYear);
    if (/^\d{4}$/.test(y)) return y;
    if (d?.raw) return d.raw;
    return y || 'n.d.';
  }

  function formatDateMla(raw, fallbackYear) {
    const d = parseDateParts(raw);
    if (d && d.year) {
      if (d.month && d.day) return `${d.day} ${MONTHS_MLA_SHORT[d.month - 1]} ${d.year}`;
      if (d.month) return `${MONTHS_MLA_SHORT[d.month - 1]} ${d.year}`;
      return d.year;
    }
    return cleanText(fallbackYear) || d?.raw || '';
  }

  function formatDateIeeeAccess(raw) {
    const d = parseDateParts(raw);
    if (d && d.year && d.month && d.day) return `${MONTHS_APA_SHORT[d.month - 1]} ${d.day}, ${d.year}`;
    if (d && d.year && d.month) return `${MONTHS_APA_SHORT[d.month - 1]} ${d.year}`;
    return d?.raw || cleanText(raw);
  }

  function initials(given) {
    return cleanText(given)
      .split(/\s+/)
      .filter(Boolean)
      .map(part => {
        if (part.includes('-')) {
          return part.split('-').filter(Boolean).map(p => p[0].toUpperCase() + '.').join('-');
        }
        return part[0].toUpperCase() + '.';
      })
      .join(' ');
  }

  function parseSingleAuthor(entry) {
    const raw = cleanText(entry);
    if (!raw) return null;
    if (raw.startsWith('{') && raw.endsWith('}') && raw.length > 2) {
      const org = cleanText(raw.slice(1, -1));
      return { isOrg: true, isCjk: CJK_RE.test(org), full: org, last: org, first: '' };
    }
    if (CJK_RE.test(raw) && !raw.includes(',')) {
      return { isOrg: false, isCjk: true, full: raw, last: raw, first: '' };
    }
    if (raw.includes(',')) {
      const parts = raw.split(',');
      const last = cleanText(parts[0]);
      const rest = cleanText(parts.slice(1).join(', '));
      return { isOrg: !rest, isCjk: CJK_RE.test(raw), full: rest ? `${rest} ${last}` : last, last, first: rest };
    }
    const tokens = raw.split(/\s+/).filter(Boolean);
    if (tokens.length === 1) {
      return { isOrg: true, isCjk: CJK_RE.test(raw), full: raw, last: raw, first: '' };
    }
    let lastStart = tokens.length - 1;
    while (lastStart > 1 && PARTICLE_WORDS.has(tokens[lastStart - 1].toLowerCase())) {
      lastStart--;
    }
    const first = tokens.slice(0, lastStart).join(' ');
    const last = tokens.slice(lastStart).join(' ');
    return { isOrg: false, isCjk: false, full: raw, last, first };
  }

  function parseAuthors(raw) {
    const input = String(raw ?? '').trim();
    if (!input) return [];
    const lines = input.split(/\r?\n|;/).map(s => s.trim()).filter(Boolean);
    const out = [];
    for (const line of lines) {
      const parsed = parseSingleAuthor(line);
      if (parsed) out.push(parsed);
    }
    return out;
  }

  function authorApa(a) {
    if (a.isOrg || a.isCjk) return a.last;
    const init = initials(a.first);
    return init ? `${a.last}, ${init}` : a.last;
  }

  function authorMlaFirst(a) {
    if (a.isOrg || a.isCjk) return a.last;
    return a.first ? `${a.last}, ${a.first}` : a.last;
  }

  function authorNormal(a) {
    if (a.isOrg || a.isCjk) return a.last;
    return a.first ? `${a.first} ${a.last}` : a.last;
  }

  function authorIeee(a) {
    if (a.isOrg || a.isCjk) return a.last;
    const init = initials(a.first);
    return init ? `${init} ${a.last}` : a.last;
  }

  function authorBib(a) {
    if (a.isOrg) return `{${escapeBib(a.last)}}`;
    if (a.isCjk) return `{${escapeBib(a.last)}}`;
    return a.first ? `${escapeBib(a.last)}, ${escapeBib(a.first)}` : escapeBib(a.last);
  }

  function formatAuthorsApa(authors) {
    if (!authors.length) return '';
    const list = authors.map(authorApa);
    if (list.length === 1) return list[0];
    if (list.length === 2) return `${list[0]}, & ${list[1]}`;
    if (list.length <= 20) return `${list.slice(0, -1).join(', ')}, & ${list[list.length - 1]}`;
    return `${list.slice(0, 19).join(', ')}, . . . ${list[list.length - 1]}`;
  }

  function formatAuthorsMla(authors) {
    if (!authors.length) return '';
    if (authors.length === 1) return authorMlaFirst(authors[0]);
    if (authors.length === 2) return `${authorMlaFirst(authors[0])}, and ${authorNormal(authors[1])}`;
    return `${authorMlaFirst(authors[0])}, et al.`;
  }

  function formatAuthorsChicago(authors) {
    if (!authors.length) return '';
    if (authors.length === 1) return authorMlaFirst(authors[0]);
    const list = [authorMlaFirst(authors[0]), ...authors.slice(1).map(authorNormal)];
    if (list.length <= 10) return `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`;
    return `${list.slice(0, 7).join(', ')}, et al.`;
  }

  function formatAuthorsIeee(authors) {
    if (!authors.length) return '';
    const list = authors.map(authorIeee);
    if (list.length === 1) return list[0];
    if (list.length === 2) return `${list[0]} and ${list[1]}`;
    if (list.length <= 6) return `${list.slice(0, -1).join(', ')}, and ${list[list.length - 1]}`;
    return `${list[0]} et al.`;
  }

  function shortTitle(title) {
    const clean = stripTrailingPunct(title);
    if (!clean) return 'Untitled';
    const colon = clean.split(':')[0].trim();
    if (colon.length >= 4 && colon.length <= 48) return colon;
    const words = clean.split(/\s+/);
    if (words.length <= 4) return clean;
    return words.slice(0, 4).join(' ');
  }

  function normalizeRecord(raw) {
    const type = ['article', 'book', 'webpage', 'inproceedings'].includes(raw?.type) ? raw.type : 'article';
    const date = cleanText(raw?.date);
    const derivedYear = date && /^(\d{4})/.test(date) ? RegExp.$1 : '';
    const year = cleanText(raw?.year) || derivedYear;
    return {
      id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id.trim() : 'ref-' + Math.random().toString(36).slice(2, 10),
      type,
      authors: String(raw?.authors ?? '').trim(),
      editors: String(raw?.editors ?? '').trim(),
      year,
      date,
      title: cleanText(raw?.title),
      journal: cleanText(raw?.journal),
      volume: cleanText(raw?.volume),
      issue: cleanText(raw?.issue),
      pages: cleanText(raw?.pages),
      edition: cleanText(raw?.edition),
      city: cleanText(raw?.city),
      publisher: cleanText(raw?.publisher),
      isbn: cleanText(raw?.isbn),
      siteName: cleanText(raw?.siteName),
      accessDate: cleanText(raw?.accessDate),
      booktitle: cleanText(raw?.booktitle),
      location: cleanText(raw?.location),
      doi: normalizeDoi(raw?.doi),
      url: normalizeUrl(raw?.url),
      createdAt: Number.isFinite(raw?.createdAt) ? raw.createdAt : Date.now()
    };
  }

  function slugWord(text) {
    return String(text ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  }

  function buildCitationKeys(records) {
    const used = new Map();
    const map = new Map();
    for (const rec of records) {
      const authors = parseAuthors(rec.authors);
      const authorPart = authors.length
        ? (slugWord(authors[0].last) || 'ref')
        : (slugWord(rec.siteName) || 'anon');
      const yearPart = /^\d{4}$/.test(rec.year) ? rec.year : 'nd';
      const titleWords = (rec.title || '').split(/\s+/).map(slugWord).filter(w => w && !STOP_WORDS.has(w));
      const wordPart = titleWords[0] || 'work';
      const base = `${authorPart}${yearPart}${wordPart}`;
      const count = used.get(base) || 0;
      used.set(base, count + 1);
      const suffix = count === 0 ? '' : String.fromCharCode(96 + ((count - 1) % 26) + 1) + (count > 26 ? String(Math.floor((count - 1) / 26)) : '');
      map.set(rec.id, base + suffix);
    }
    return map;
  }

  // Build safe fragments: [{t: 'text', v: '...'} | {t: 'i', v: '...'}]
  function renderParts(parts) {
    let html = '';
    let text = '';
    for (const p of parts) {
      if (!p || !p.v) continue;
      text += p.v;
      if (p.t === 'i') html += `<i>${escapeHtml(p.v)}</i>`;
      else html += escapeHtml(p.v);
    }
    return { html, text };
  }

  function T(v) { return { t: 'text', v: String(v ?? '') }; }
  function I(v) { return { t: 'i', v: String(v ?? '') }; }

  function formatApa(rec) {
    const authors = parseAuthors(rec.authors);
    const authorStr = formatAuthorsApa(authors);
    const dateStr = formatDateApa(rec.date, rec.year);
    const title = stripTrailingPunct(rec.title) || 'Untitled';
    const pages = normalizePages(rec.pages, true);
    const doiUrl = rec.doi ? `https://doi.org/${rec.doi}` : '';
    const url = rec.url;
    const parts = [];

    if (rec.type === 'article') {
      if (authorStr) parts.push(T(ensurePeriod(authorStr) + ' '));
      parts.push(T(`(${dateStr}). `));
      parts.push(T(ensurePeriod(title) + ' '));
      if (rec.journal) {
        parts.push(I(stripTrailingPunct(rec.journal)));
        if (rec.volume) {
          parts.push(T(', '));
          parts.push(I(rec.volume));
          if (rec.issue) parts.push(T(`(${rec.issue})`));
        }
        if (pages) parts.push(T(`, ${pages}`));
        parts.push(T('.'));
      }
      if (doiUrl) parts.push(T(` ${doiUrl}`));
      else if (url) parts.push(T(` ${url}`));
    } else if (rec.type === 'book') {
      const ed = ordinal(rec.edition);
      if (authorStr) parts.push(T(ensurePeriod(authorStr) + ' '));
      parts.push(T(`(${dateStr}). `));
      parts.push(I(title));
      if (ed) parts.push(T(` (${ed} ed.)`));
      parts.push(T('.'));
      if (rec.publisher) parts.push(T(` ${ensurePeriod(rec.publisher)}`));
      if (doiUrl) parts.push(T(` ${doiUrl}`));
      else if (url) parts.push(T(` ${url}`));
    } else if (rec.type === 'webpage') {
      const site = stripTrailingPunct(rec.siteName);
      const sameOrg = authorStr && site && authorStr.toLowerCase() === site.toLowerCase();
      if (authorStr) {
        parts.push(T(ensurePeriod(authorStr) + ' '));
        parts.push(T(`(${dateStr}). `));
        parts.push(I(title));
        parts.push(T('.'));
        if (site && !sameOrg) parts.push(T(` ${ensurePeriod(site)}`));
      } else {
        parts.push(I(title));
        parts.push(T(`. (${dateStr}).`));
        if (site) parts.push(T(` ${ensurePeriod(site)}`));
      }
      if (rec.accessDate && url) {
        parts.push(T(` Retrieved ${formatDateLong(rec.accessDate)}, from ${url}`));
      } else if (url) {
        parts.push(T(` ${url}`));
      }
    } else {
      // inproceedings
      const conf = stripTrailingPunct(rec.booktitle);
      const eds = parseAuthors(rec.editors);
      if (authorStr) parts.push(T(ensurePeriod(authorStr) + ' '));
      parts.push(T(`(${dateStr}). `));
      parts.push(T(ensurePeriod(title) + ' '));
      if (conf) {
        parts.push(T('In '));
        if (eds.length) parts.push(T(eds.map(authorIeee).join(', ') + (eds.length > 1 ? ' (Eds.), ' : ' (Ed.), ')));
        parts.push(I(conf));
        if (pages) parts.push(T(` (pp. ${pages})`));
        parts.push(T('.'));
      }
      if (rec.publisher) parts.push(T(` ${ensurePeriod(rec.publisher)}`));
      if (doiUrl) parts.push(T(` ${doiUrl}`));
      else if (url) parts.push(T(` ${url}`));
    }

    let inText = '';
    const yr = /^\d{4}$/.test(rec.year) ? rec.year : (parseDateParts(rec.date)?.year || 'n.d.');
    if (!authors.length) inText = `("${shortTitle(title)}," ${yr})`;
    else if (authors.length === 1) inText = `(${authors[0].last}, ${yr})`;
    else if (authors.length === 2) inText = `(${authors[0].last} & ${authors[1].last}, ${yr})`;
    else inText = `(${authors[0].last} et al., ${yr})`;

    return { ...renderParts(parts), inText };
  }

  function formatMla(rec) {
    const authors = parseAuthors(rec.authors);
    const authorStr = formatAuthorsMla(authors);
    const title = stripTrailingPunct(rec.title) || 'Untitled';
    const pages = normalizePages(rec.pages, true);
    const doiUrl = rec.doi ? `https://doi.org/${rec.doi}` : '';
    const parts = [];

    if (authorStr) parts.push(T(ensurePeriod(authorStr) + ' '));

    if (rec.type === 'article') {
      parts.push(T(`"${title}." `));
      const container = [];
      if (rec.journal) parts.push(I(stripTrailingPunct(rec.journal)));
      if (rec.volume) container.push(`vol. ${rec.volume}`);
      if (rec.issue) container.push(`no. ${rec.issue}`);
      if (rec.year) container.push(rec.year);
      if (pages) container.push((pages.includes('–') ? 'pp. ' : 'p. ') + pages);
      if (doiUrl) container.push(doiUrl);
      else if (rec.url) container.push(rec.url);
      if (container.length) parts.push(T((rec.journal ? ', ' : '') + container.join(', ')));
      parts.push(T('.'));
    } else if (rec.type === 'book') {
      const ed = ordinal(rec.edition);
      parts.push(I(title));
      parts.push(T('.'));
      const rest = [];
      if (ed) rest.push(`${ed} ed.`);
      if (rec.publisher) rest.push(stripTrailingPunct(rec.publisher));
      if (rec.year) rest.push(rec.year);
      if (doiUrl) rest.push(doiUrl);
      if (rest.length) parts.push(T(' ' + rest.join(', ') + '.'));
    } else if (rec.type === 'webpage') {
      const site = stripTrailingPunct(rec.siteName);
      const dateStr = formatDateMla(rec.date, rec.year);
      parts.push(T(`"${title}."`));
      if (site) {
        parts.push(T(' '));
        parts.push(I(site));
      }
      const rest = [];
      if (dateStr) rest.push(dateStr);
      if (rec.url) rest.push(rec.url);
      if (rest.length) parts.push(T((site ? ', ' : ' ') + rest.join(', ')));
      parts.push(T('.'));
      if (rec.accessDate) parts.push(T(` Accessed ${formatDateMla(rec.accessDate, '')}.`));
    } else {
      const conf = stripTrailingPunct(rec.booktitle);
      parts.push(T(`"${title}."`));
      if (conf) {
        parts.push(T(' '));
        parts.push(I(conf));
      }
      const rest = [];
      if (rec.publisher) rest.push(stripTrailingPunct(rec.publisher));
      if (rec.year) rest.push(rec.year);
      if (pages) rest.push((pages.includes('–') ? 'pp. ' : 'p. ') + pages);
      if (doiUrl) rest.push(doiUrl);
      else if (rec.url) rest.push(rec.url);
      if (rest.length) parts.push(T((conf ? ', ' : ' ') + rest.join(', ')));
      parts.push(T('.'));
    }

    let inText = '';
    if (!authors.length) inText = `("${shortTitle(title)}")`;
    else if (authors.length === 1) inText = `(${authors[0].last})`;
    else if (authors.length === 2) inText = `(${authors[0].last} and ${authors[1].last})`;
    else inText = `(${authors[0].last} et al.)`;

    return { ...renderParts(parts), inText };
  }

  function formatChicago(rec) {
    const authors = parseAuthors(rec.authors);
    const authorStr = formatAuthorsChicago(authors);
    const title = stripTrailingPunct(rec.title) || 'Untitled';
    const pages = normalizePages(rec.pages, true);
    const doiUrl = rec.doi ? `https://doi.org/${rec.doi}` : '';
    const parts = [];

    if (authorStr) parts.push(T(ensurePeriod(authorStr) + ' '));

    if (rec.type === 'article') {
      parts.push(T(`"${title}." `));
      if (rec.journal) {
        parts.push(I(stripTrailingPunct(rec.journal)));
        if (rec.volume) parts.push(T(` ${rec.volume}`));
        if (rec.issue) parts.push(T(`, no. ${rec.issue}`));
        if (rec.year) parts.push(T(` (${rec.year})`));
        if (pages) parts.push(T(`: ${pages}`));
        parts.push(T('.'));
      } else if (rec.year) {
        parts.push(T(`(${rec.year}).`));
      }
      if (doiUrl) parts.push(T(` ${doiUrl}.`));
      else if (rec.url) parts.push(T(` ${rec.url}.`));
    } else if (rec.type === 'book') {
      const ed = ordinal(rec.edition);
      parts.push(I(title));
      parts.push(T('.'));
      if (ed) parts.push(T(` ${ed} ed.`));
      const pubBits = [];
      if (rec.city && rec.publisher) pubBits.push(`${stripTrailingPunct(rec.city)}: ${stripTrailingPunct(rec.publisher)}`);
      else if (rec.publisher) pubBits.push(stripTrailingPunct(rec.publisher));
      else if (rec.city) pubBits.push(stripTrailingPunct(rec.city));
      if (rec.year) pubBits.push(rec.year);
      if (pubBits.length) parts.push(T(` ${pubBits.join(', ')}.`));
      if (doiUrl) parts.push(T(` ${doiUrl}.`));
    } else if (rec.type === 'webpage') {
      const site = stripTrailingPunct(rec.siteName);
      parts.push(T(`"${title}."`));
      if (site) parts.push(T(` ${ensurePeriod(site)}`));
      if (rec.date) parts.push(T(` ${ensurePeriod(formatDateLong(rec.date))}`));
      else if (rec.year) parts.push(T(` ${rec.year}.`));
      if (rec.accessDate) parts.push(T(` Accessed ${formatDateLong(rec.accessDate)}.`));
      if (rec.url) parts.push(T(` ${rec.url}.`));
    } else {
      const conf = stripTrailingPunct(rec.booktitle);
      parts.push(T(`"${title}."`));
      if (conf) {
        parts.push(T(' In '));
        parts.push(I(conf));
        if (pages) parts.push(T(`, ${pages}`));
        parts.push(T('.'));
      }
      const pubBits = [];
      if (rec.city && rec.publisher) pubBits.push(`${stripTrailingPunct(rec.city)}: ${stripTrailingPunct(rec.publisher)}`);
      else if (rec.publisher) pubBits.push(stripTrailingPunct(rec.publisher));
      if (rec.year) pubBits.push(rec.year);
      if (pubBits.length) parts.push(T(` ${pubBits.join(', ')}.`));
      if (doiUrl) parts.push(T(` ${doiUrl}.`));
      else if (rec.url) parts.push(T(` ${rec.url}.`));
    }

    const yr = /^\d{4}$/.test(rec.year) ? rec.year : (parseDateParts(rec.date)?.year || 'n.d.');
    const lead = authors.length ? (authors.length > 3 ? `${authors[0].last} et al.` : authors.map(a => a.last).join(authors.length === 2 ? ' and ' : ', ')) : '';
    const inText = lead ? `${lead}, "${shortTitle(title)}," ${yr}.` : `"${shortTitle(title)}," ${yr}.`;

    return { ...renderParts(parts), inText };
  }

  function formatIeee(rec, index = 1) {
    const authors = parseAuthors(rec.authors);
    const authorStr = formatAuthorsIeee(authors);
    const title = stripTrailingPunct(rec.title) || 'Untitled';
    const pages = normalizePages(rec.pages, true);
    const parts = [T(`[${index}] `)];
    if (authorStr) parts.push(T(`${authorStr}, `));

    if (rec.type === 'article') {
      parts.push(T(`"${title},"`));
      if (rec.journal) {
        parts.push(T(' '));
        parts.push(I(stripTrailingPunct(rec.journal)));
      }
      const meta = [];
      if (rec.volume) meta.push(`vol. ${rec.volume}`);
      if (rec.issue) meta.push(`no. ${rec.issue}`);
      if (pages) meta.push((pages.includes('–') ? 'pp. ' : 'p. ') + pages);
      if (rec.year) meta.push(rec.year);
      if (rec.doi) meta.push(`doi: ${rec.doi}`);
      if (meta.length) parts.push(T(', ' + meta.join(', ')));
      parts.push(T('.'));
      if (!rec.doi && rec.url) parts.push(T(` [Online]. Available: ${rec.url}`));
    } else if (rec.type === 'book') {
      const ed = ordinal(rec.edition);
      parts.push(I(title));
      if (ed) parts.push(T(`, ${ed} ed.`));
      else parts.push(T('.'));
      const pubBits = [];
      if (rec.city && rec.publisher) pubBits.push(`${stripTrailingPunct(rec.city)}: ${stripTrailingPunct(rec.publisher)}`);
      else if (rec.publisher) pubBits.push(stripTrailingPunct(rec.publisher));
      if (rec.year) pubBits.push(rec.year);
      if (pubBits.length) parts.push(T(` ${pubBits.join(', ')}.`));
      if (rec.doi) parts.push(T(` doi: ${rec.doi}.`));
    } else if (rec.type === 'webpage') {
      parts.push(T(`"${title},"`));
      if (rec.siteName) parts.push(T(` ${stripTrailingPunct(rec.siteName)}.`));
      if (rec.accessDate) parts.push(T(` Accessed: ${formatDateIeeeAccess(rec.accessDate)}.`));
      if (rec.url) parts.push(T(` [Online]. Available: ${rec.url}`));
    } else {
      parts.push(T(`"${title},"`));
      if (rec.booktitle) {
        parts.push(T(' in '));
        parts.push(I(stripTrailingPunct(rec.booktitle)));
      }
      const meta = [];
      if (rec.location) meta.push(stripTrailingPunct(rec.location));
      if (rec.year) meta.push(rec.year);
      if (pages) meta.push((pages.includes('–') ? 'pp. ' : 'p. ') + pages);
      if (rec.doi) meta.push(`doi: ${rec.doi}`);
      if (meta.length) parts.push(T(', ' + meta.join(', ')));
      parts.push(T('.'));
      if (!rec.doi && rec.url) parts.push(T(` [Online]. Available: ${rec.url}`));
    }

    return { ...renderParts(parts), inText: `[${index}]` };
  }

  function formatBibtex(rec, key) {
    const authors = parseAuthors(rec.authors);
    const editors = parseAuthors(rec.editors);
    const entryType = rec.type === 'webpage' ? 'online' : rec.type;
    const fields = [];
    if (authors.length) fields.push(['author', authors.map(authorBib).join(' and ')]);
    if (rec.title) fields.push(['title', `{${escapeBib(rec.title)}}`]);
    if (rec.type === 'article') {
      if (rec.journal) fields.push(['journal', escapeBib(rec.journal)]);
      if (rec.volume) fields.push(['volume', escapeBib(rec.volume)]);
      if (rec.issue) fields.push(['number', escapeBib(rec.issue)]);
      if (rec.pages) fields.push(['pages', normalizePages(rec.pages, false).replace('-', '--')]);
    } else if (rec.type === 'book') {
      if (rec.edition) fields.push(['edition', escapeBib(rec.edition)]);
      if (rec.publisher) fields.push(['publisher', escapeBib(rec.publisher)]);
      if (rec.city) fields.push(['address', escapeBib(rec.city)]);
      if (rec.isbn) fields.push(['isbn', escapeBib(rec.isbn)]);
      if (editors.length) fields.push(['editor', editors.map(authorBib).join(' and ')]);
    } else if (rec.type === 'webpage') {
      if (rec.siteName) fields.push(['organization', escapeBib(rec.siteName)]);
      if (rec.url) fields.push(['url', rec.url]);
      if (rec.accessDate) fields.push(['urldate', rec.accessDate]);
      const d = parseDateParts(rec.date);
      if (d?.month) fields.push(['month', MONTHS_BIB[d.month - 1]]);
    } else {
      if (rec.booktitle) fields.push(['booktitle', escapeBib(rec.booktitle)]);
      if (editors.length) fields.push(['editor', editors.map(authorBib).join(' and ')]);
      if (rec.location) fields.push(['address', escapeBib(rec.location)]);
      if (rec.publisher) fields.push(['publisher', escapeBib(rec.publisher)]);
      if (rec.pages) fields.push(['pages', normalizePages(rec.pages, false).replace('-', '--')]);
    }
    const year = /^\d{4}$/.test(rec.year) ? rec.year : (parseDateParts(rec.date)?.year || '');
    if (year) fields.push(['year', year]);
    if (rec.doi) fields.push(['doi', rec.doi]);
    if (rec.type !== 'webpage' && rec.url) fields.push(['url', rec.url]);

    const lines = [`@${entryType}{${key},`];
    fields.forEach(([k, v], idx) => {
      const comma = idx < fields.length - 1 ? ',' : '';
      lines.push(`  ${k.padEnd(12, ' ')} = {${v}}${comma}`);
    });
    lines.push('}');
    const text = lines.join('\n');
    return { html: escapeHtml(text), text, inText: `\\cite{${key}}`, key };
  }

  function formatRis(rec) {
    const tyMap = { article: 'JOUR', book: 'BOOK', webpage: 'ELEC', inproceedings: 'CONF' };
    const lines = [`TY  - ${tyMap[rec.type] || 'GEN'}`];
    for (const a of parseAuthors(rec.authors)) {
      lines.push(`AU  - ${a.isOrg || a.isCjk ? a.last : (a.first ? `${a.last}, ${a.first}` : a.last)}`);
    }
    if (rec.title) lines.push(`TI  - ${rec.title}`);
    if (rec.type === 'article' && rec.journal) lines.push(`JO  - ${rec.journal}`);
    if (rec.type === 'inproceedings' && rec.booktitle) lines.push(`T2  - ${rec.booktitle}`);
    if (rec.type === 'webpage' && rec.siteName) lines.push(`T2  - ${rec.siteName}`);
    if (rec.year) lines.push(`PY  - ${rec.year}`);
    if (rec.date) lines.push(`DA  - ${rec.date.replaceAll('-', '/')}`);
    if (rec.volume) lines.push(`VL  - ${rec.volume}`);
    if (rec.issue) lines.push(`IS  - ${rec.issue}`);
    if (rec.pages) {
      const norm = normalizePages(rec.pages, false);
      const [sp, ep] = norm.split('-');
      if (sp) lines.push(`SP  - ${sp}`);
      if (ep) lines.push(`EP  - ${ep}`);
    }
    if (rec.edition) lines.push(`ET  - ${rec.edition}`);
    if (rec.city) lines.push(`CY  - ${rec.city}`);
    if (rec.publisher) lines.push(`PB  - ${rec.publisher}`);
    if (rec.isbn) lines.push(`SN  - ${rec.isbn}`);
    if (rec.doi) lines.push(`DO  - ${rec.doi}`);
    if (rec.url) lines.push(`UR  - ${rec.url}`);
    if (rec.accessDate) lines.push(`Y2  - ${rec.accessDate.replaceAll('-', '/')}`);
    lines.push('ER  - ');
    return lines.join('\n');
  }

  function formatCitation(rawRec, style = 'apa', options = {}) {
    const rec = normalizeRecord(rawRec);
    const index = options.index || 1;
    const key = options.key || buildCitationKeys([rec]).get(rec.id);
    switch (style) {
      case 'mla': return formatMla(rec);
      case 'chicago': return formatChicago(rec);
      case 'ieee': return formatIeee(rec, index);
      case 'bibtex': return formatBibtex(rec, key);
      case 'apa':
      default: return formatApa(rec);
    }
  }

  function sortKey(rec) {
    const authors = parseAuthors(rec.authors);
    const first = authors.length ? authors[0].last : stripTrailingPunct(rec.title);
    return (first || '').toLocaleLowerCase() + '|' + (rec.year || '9999') + '|' + (rec.title || '').toLocaleLowerCase();
  }

  function sortRecords(records, style, mode = 'auto') {
    const list = records.slice();
    if (mode === 'added') return list;
    if (mode === 'alpha' || (mode === 'auto' && style !== 'ieee')) {
      return list.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
    }
    return list;
  }

  const SAMPLE_RECORDS = [
    {
      id: 'sample-vaswani-2017',
      type: 'inproceedings',
      authors: 'Vaswani, Ashish\nShazeer, Noam\nParmar, Niki\nUszkoreit, Jakob\nJones, Llion\nGomez, Aidan N.\nKaiser, Łukasz\nPolosukhin, Illia',
      year: '2017',
      title: 'Attention Is All You Need',
      booktitle: 'Advances in Neural Information Processing Systems',
      location: 'Long Beach, CA, USA',
      publisher: 'Curran Associates, Inc.',
      pages: '5998-6008',
      url: 'https://proceedings.neurips.cc/paper/2017/hash/3f5ee243547dee91fbd053c1c4a845aa-Abstract.html',
      createdAt: 1700000001000
    },
    {
      id: 'sample-cormen-2022',
      type: 'book',
      authors: 'Cormen, Thomas H.\nLeiserson, Charles E.\nRivest, Ronald L.\nStein, Clifford',
      year: '2022',
      title: 'Introduction to Algorithms',
      edition: '4',
      city: 'Cambridge, MA',
      publisher: 'MIT Press',
      isbn: '978-0-262-04630-5',
      createdAt: 1700000002000
    },
    {
      id: 'sample-turing-1950',
      type: 'article',
      authors: 'Turing, Alan M.',
      year: '1950',
      title: 'Computing machinery and intelligence',
      journal: 'Mind',
      volume: '59',
      issue: '236',
      pages: '433-460',
      doi: '10.1093/mind/LIX.236.433',
      createdAt: 1700000003000
    }
  ];

  const api = {
    SAMPLE_RECORDS,
    escapeHtml,
    escapeBib,
    normalizeDoi,
    normalizeUrl,
    normalizeRecord,
    parseAuthors,
    buildCitationKeys,
    formatCitation,
    formatRis,
    sortRecords
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CitationForge = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
