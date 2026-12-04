// The notebook preview: a journal's pages (and the Notebook view of a book). Each entry is a
// loose-leaf insert, bound by a spiral, three rings or nothing, in a color theme (System follows
// day and night). For a journal, each entry is
// on the entry's own paper (plain, ruled or graph; portrait or landscape), in a large, easy-to-read
// typeface you can size with the A–A slider.
// There are no devices or printed-book spreads here: a journal prints, or exports to PDF or Word,
// and exportHtml() makes those pages (clean, without the rings).
import { h, icon, rangeBubble, popover, closePopovers } from './ui.js';
import { wearMarkup } from './wear.js';
import { fontStack } from '../shared/fonts.js';
import { baseCss, templateCss, templateById, withCasePrefs } from '../shared/templates.js';
import { escapeHtml as esc } from '../shared/markdown.js';
import { entryPaper, squaresPerInch, isJournal, notebookLook, notebookTheme, pageLook, NOTEBOOK_BINDINGS, NOTEBOOK_THEMES, PAPERS, WEAR } from '../shared/journal.js';

/** Typefaces chosen for easy reading on screen and paper. */
export const JOURNAL_FONTS = [
  ['Readable', [['atkinson', 'Atkinson Hyperlegible'], ['literata', 'Literata'], ['lora', 'Lora'], ['merriweather', 'Merriweather'], ['source-serif', 'Source Serif'], ['opendyslexic', 'OpenDyslexic']]],
  ['Fixed width', [['roboto-mono', 'Roboto Mono'], ['jetbrains-mono', 'JetBrains Mono'], ['ibm-plex-mono', 'IBM Plex Mono'], ['courier-prime', 'Courier Prime']]],
  ['Handwritten', [['caveat', 'Caveat'], ['patrick-hand', 'Patrick Hand'], ['kalam', 'Kalam'], ['indie-flower', 'Indie Flower'], ['shadows-into-light', 'Shadows Into Light']]],
];

/**
 * One inch of engineering paper as an SVG tile: a fine line after each of the per-inch squares and a
 * heavier one at the inch. (Thin gradient tiles don't survive PDF rendering; vector lines do.)
 */
function engTile(per, color = '#8fbf93') {
  const u = 96, step = u / per, r = [];
  const c = color.replace('#', '%23');
  for (let i = 1; i < per; i++) {
    const at = (i * step - 0.35).toFixed(2);
    r.push(`<rect x='${at}' y='0' width='0.7' height='${u}' fill='${c}' fill-opacity='.55'/><rect x='0' y='${at}' width='${u}' height='0.7' fill='${c}' fill-opacity='.55'/>`);
  }
  r.push(`<rect x='${u - 1.1}' y='0' width='1.1' height='${u}' fill='${c}'/><rect x='0' y='${u - 1.1}' width='${u}' height='1.1' fill='${c}'/>`);
  return `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='${u}' height='${u}' viewBox='0 0 ${u} ${u}'>${r.join('')}</svg>")`;
}

/** Pages for print and PDF: Letter for American English, A4 elsewhere. */
export const journalPaper = (book) => (['en', 'en-US'].includes(book?.language || 'en') ? { name: 'Letter', w: 8.5, h: 11 } : { name: 'A4', w: 8.27, h: 11.69 });

export function createJournalPreview(host, app) {
  // The type's size (points) and typeface are the journal's own (book.notebook), so print and PDF
  // match the preview. On screen a point is drawn at 1.6 px.
  const PX = 1.6;
  const opts = { get size() { return notebookLook(app.book).fontPt * PX; }, get font() { return notebookLook(app.book).font; } };
  const styleEl = h('style');
  const desk = h('div', { class: 'jn-desk', tabindex: '-1' });
  host.append(styleEl, desk);

  // The options row: portrait or landscape, type size, look (binding, colors, paper), typeface.
  const fontSel = h('select', { class: 'jn-font no-i18n', 'aria-label': 'Typeface', title: 'Typeface' },
    JOURNAL_FONTS.map(([group, list]) => h('optgroup', { label: group }, list.map(([id, name]) => h('option', { value: id }, name)))));
  fontSel.addEventListener('change', () => setLook({ font: fontSel.value }));
  const range = h('input', { type: 'range', min: 8, max: 24, step: 0.5, value: '12', class: 'pv-size', 'aria-label': 'Text size' });
  rangeBubble(range, (v) => `${v} pt`);
  const sizeLbl = h('span', { class: 'jn-size-lbl no-i18n' });
  const setSize = (v) => setLook({ fontPt: Math.min(24, Math.max(8, Math.round(v * 2) / 2)) });
  range.addEventListener('input', () => setSize(+range.value));
  range.addEventListener('dblclick', () => setSize(12));
  const sizeCtl = h('div', { class: 'pv-ctl size-ctl', title: 'Text size — in the preview, print and PDF (double-click for 12 pt)' },
    h('button', { class: 'small-a', 'aria-label': 'Smaller text', onclick: () => setSize(notebookLook(app.book).fontPt - 0.5) }, 'A'), range,
    h('button', { class: 'big-a', 'aria-label': 'Larger text', onclick: () => setSize(notebookLook(app.book).fontPt + 0.5) }, 'A'), sizeLbl);
  const lookLbl = h('span', {});
  const lookBtn = h('button', { type: 'button', class: 'pv-ctl jn-look-btn', title: 'Template — paper, colors and binding', onclick: () => lookMenu() }, icon('palette', 14), lookLbl, icon('chevron', 10));
  const drawControls = () => {
    if (!app.book) return;
    const l = notebookLook(app.book);
    const part = isJournal(app.book) ? currentPart() : null;
    lookLbl.textContent = notebookTheme(part ? pageLook(app.book, part, entryOf(part)).theme : l.theme).label;
    fontSel.value = l.font; range.value = String(l.fontPt); sizeLbl.textContent = `${l.fontPt} pt`;
    for (const b of orientBtns) b.classList.toggle('on', b.dataset.o === l.orientation);
  };
  const setLook = (patch) => {
    const book = app.book;
    book.notebook = { ...notebookLook(book), ...patch };
    app.markDirty?.();
    restyle(); shown.clear(); app.refreshPreview?.();
  };
  // The page being written: a sub-entry (one with a look of its own starts a page), or its entry.
  const entryOf = (part) => (part?.type === 'chapter' ? part : app.book.sections.find((x) => x.scenes?.includes(part)));
  const currentPart = () => {
    const id = app.currentId;
    const ch = app.book.sections.find((x) => x.id === id && x.type === 'chapter');
    if (ch) return ch;
    const entry = app.book.sections.find((x) => x.scenes?.some((sc) => sc.id === id));
    if (!entry) return null;
    const sc = entry.scenes.find((x) => x.id === id);
    return entry.scenes[0] === sc && !String(sc.title || '').trim() ? entry : sc;
  };
  /** Paper, colors and binding for one page (a journal), or for every page (a book's Journal view). */
  // Everything the Template menu can change, to undo, redo or cancel: the journal's look, and every
  // entry's and sub-entry's own paper, colors, binding and wear.
  const LOOK_KEYS = ['paper', 'theme', 'binding', 'wear'];
  function lookState() {
    const book = app.book;
    const parts = {};
    for (const s of book.sections) {
      if (s.type !== 'chapter') continue;
      for (const x of [s, ...(s.scenes || [])]) { const o = {}; for (const k of LOOK_KEYS) if (x[k] !== undefined) o[k] = x[k]; parts[x.id] = o; }
    }
    return JSON.stringify({ notebook: book.notebook || null, journalPaper: book.journalPaper || null, parts });
  }
  function setLookState(json) {
    const st = JSON.parse(json);
    const book = app.book;
    if (st.notebook) book.notebook = st.notebook; else delete book.notebook;
    if (st.journalPaper) book.journalPaper = st.journalPaper; else delete book.journalPaper;
    for (const s of book.sections) {
      if (s.type !== 'chapter') continue;
      for (const x of [s, ...(s.scenes || [])]) { for (const k of LOOK_KEYS) delete x[k]; Object.assign(x, st.parts[x.id] || {}); }
    }
    app.markDirty?.(); restyle(); shown.clear(); app.refreshPreview?.(); app.refreshSidebar?.();
  }
  let session = null; // the open Template menu: { start, undo, redo, cancel }
  /**
   * The Template menu: paper, colors, binding and wear for one page (a journal) or every page (a
   * book's Journal view). Changes show at once; Cancel puts everything back, Save keeps it, and
   * Undo and Redo step through the changes made while it's open.
   */
  function lookMenu(at = null, forPart = null, ses = null) {
    const l = notebookLook(app.book);
    const J = isJournal(app.book);
    const part = J ? forPart || currentPart() : null;
    const entry = part ? entryOf(part) : null;
    const cur = part ? pageLook(app.book, part, entry) : l;
    const me = ses || { start: lookState(), undo: [], redo: [] };
    const again = () => setTimeout(() => { if (session === me) lookMenu(at, part, me); });
    // (session is set once the menu is open: closing the old copy of it ends nothing.)
    const change = (fn) => { me.undo.push(lookState()); me.redo.length = 0; fn(); again(); };
    const set = (k, v) => change(() => {
      if (!part) { setLook({ [k]: v }); return; }
      part[k] = v;
      if (k === 'paper' && part === entry) app.book.journalPaper = { paper: v }; // new entries start on it
      app.markDirty?.(); shown.clear(); app.refreshPreview?.(); app.refreshSidebar?.();
    });
    const applyAll = () => change(() => {
      const book = app.book;
      book.notebook = { ...notebookLook(book), theme: cur.theme, binding: cur.binding, wear: cur.wear };
      book.journalPaper = { paper: cur.paper };
      for (const s of book.sections) {
        if (s.type !== 'chapter') continue;
        s.paper = cur.paper; delete s.theme; delete s.binding; delete s.wear;
        for (const sc of s.scenes || []) { delete sc.paper; delete sc.theme; delete sc.binding; delete sc.wear; }
      }
      app.markDirty?.(); restyle(); shown.clear(); app.refreshPreview?.(); app.refreshSidebar?.();
    });
    const step = (from, to) => { if (!from.length) return; to.push(lookState()); setLookState(from.pop()); again(); };
    const end = (keep) => {
      if (session === me) session = null;
      if (!keep && lookState() !== me.start) setLookState(me.start);
      closePopovers();
    };
    me.cancel = () => end(false);
    const choice = (list, val, onPick, swatch) => h('div', { class: 'jn-look-row', role: 'radiogroup' }, list.map((o) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(o.id === val), class: `jn-look-opt${o.id === val ? ' on' : ''}`, title: o.about || o.label,
      onclick: () => { if (o.id !== val) onPick(o.id); },
    }, swatch ? swatch(o) : null, h('span', {}, o.label))));
    const themeSwatch = (t) => h('span', { class: `jn-theme-sw jn-sw-${t.id}`, style: { '--sw-paper': t.paper, '--sw-line': t.line, '--sw-margin': t.margin }, 'aria-hidden': 'true' });
    const bindSwatch = (b) => h('span', { class: `jn-bind-sw jn-bind-${b.id}`, 'aria-hidden': 'true' });
    const paperSwatch = (p) => h('span', { class: `jp-swatch jp-${p.id} jn-mini`, 'aria-hidden': 'true' });
    const papers = PAPERS.map((p) => ({ ...p, label: p.short || p.label }));
    const pageName = part ? (part === entry ? part.title : `${entry?.title || 'Entry'} › ${part.title}`) || 'Untitled' : '';
    const tbtn = (ic, title, on, fn) => h('button', { type: 'button', class: 'jn-look-ib', title, 'aria-label': title, disabled: !on, onclick: fn }, icon(ic, 14));
    const node = h('div', { class: 'jn-look' },
      h('div', { class: 'jn-look-top' },
        h('div', { class: 'jn-look-name' }, h('b', {}, 'Template'), part ? h('span', { class: 'jn-look-page', title: 'The page these choices are for' }, pageName) : null)),
      h('div', { class: 'jn-look-bar' },
        tbtn('undo', 'Undo (⌘Z)', me.undo.length, () => step(me.undo, me.redo)),
        tbtn('redo', 'Redo (⇧⌘Z)', me.redo.length, () => step(me.redo, me.undo)),
        part ? h('button', { type: 'button', class: 'btn small plain jn-look-all', title: 'Use this page’s paper, colors, binding and wear on every page', onclick: applyAll }, 'Apply to All Pages') : null,
        h('span', { class: 'spacer' }),
        h('button', { type: 'button', class: 'btn small', onclick: () => end(false) }, 'Cancel'),
        h('button', { type: 'button', class: 'btn small primary', onclick: () => end(true) }, 'Save')),
      example({ ...l, ...cur }, cur.paper || 'ruled'),
      J && !part ? null : [h('div', { class: 'jn-look-head' }, 'Paper'), choice(papers, cur.paper, (v) => set('paper', v), paperSwatch)],
      h('div', { class: 'jn-look-head' }, 'Colors'), choice(NOTEBOOK_THEMES, cur.theme, (v) => set('theme', v), themeSwatch),
      h('div', { class: 'jn-look-head' }, 'Binding'), choice(NOTEBOOK_BINDINGS, cur.binding, (v) => set('binding', v), bindSwatch),
      h('div', { class: 'jn-look-head' }, 'Wear and tear (optional)'),
      h('div', { class: 'jn-wear-row' }, WEAR.map((w) => {
        const on = cur.wear.includes(w.id);
        return h('button', { type: 'button', class: `jn-wear-opt${on ? ' on' : ''}`, 'aria-pressed': String(on), onclick: () => set('wear', on ? cur.wear.filter((x) => x !== w.id) : [...cur.wear, w.id]) }, h('span', { class: `jn-wear-sw w-${w.id}`, 'aria-hidden': 'true' }), w.label);
      })),
      h('p', { class: 'jn-look-note' }, part ? 'Wear chosen for every page turns up here and there, at random; chosen for this page, it’s always here.' : 'Wear turns up here and there, at random.'));
    // Over the right side of the editor, out of the preview's way — from the binder and the editor's
    // menu too — or, with the editor hidden, beside what opened it.
    const pane = document.querySelector('.editor-pane');
    const er = pane && pane.offsetParent ? pane.getBoundingClientRect() : null;
    const br = (at || lookBtn).getBoundingClientRect();
    const onEditor = er && er.width > 360;
    const top = onEditor ? Math.max(er.top + 8, Math.min(br.bottom + 2, er.top + 60)) : at ? br.top : br.bottom + 2;
    const anchor = h('span', { class: 'ctx-anchor', style: { left: `${Math.round(onEditor ? er.right - 10 : br.right)}px`, top: `${Math.round(at && onEditor ? er.top + 8 : top)}px` } });
    document.body.append(anchor);
    // Clicking away keeps the changes, as Save does.
    popover(anchor, [{ node }], { width: 360, align: onEditor || !at ? 'right' : 'left', onClose: () => { if (session === me) session = null; } });
    session = me;
    setTimeout(() => anchor.remove(), 0);
  }
  /** A small page in the chosen paper, colors and binding, for when the preview isn't in view. */
  function example(l, paper) {
    const th = notebookTheme(l.theme);
    const W = 600; // drawn at this width, shown at half size
    const per = squaresPerInch(paper);
    const inch = W / (l.orientation === 'landscape' ? 11 : 8.5);
    const lineH = 30;
    const sq = per ? inch / per : 0;
    const line = per ? Math.max(1, Math.ceil(26 / sq)) * sq : lineH;
    const page = h('div', { class: 'jn-page' }, h('div', { class: 'bk' },
      h('header', { class: 'bk-head' }, h('h1', { class: 'bk-title' }, 'Title'), h('p', { class: 'bk-subtitle' }, 'Today at work')),
      h('div', { class: 'bk-body' }, h('p', {}, 'The kettle has opinions. So does the photocopier. Neither of them is right.'))));
    page.style.setProperty('--jn-line', `${line}px`); page.style.setProperty('--jn-inch', `${inch}px`);
    if (per) { page.style.setProperty('--jn-sq', `${sq}px`); page.style.setProperty('--jn-major', `${inch}px`); }
    const sheet = h('article', { class: `jn-sheet jn-example bind-${l.binding} paper-${paper}${per ? ' paper-eng' : ''}${l.orientation === 'landscape' ? ' land' : ''}`, style: { width: `${W}px` } },
      h('div', { class: 'jn-rings', 'aria-hidden': 'true' }, h('span', { class: 'jn-ring' }), h('span', { class: 'jn-ring' }), h('span', { class: 'jn-ring' })), page);
    return h('div', { class: 'jn-example-wrap', 'aria-hidden': 'true' },
      h('div', { class: `jn-desk jn-example-desk bind-${l.binding} theme-${l.theme}`, style: { '--nb-paper': th.paper, '--nb-ink': th.ink, '--nb-accent': th.accent, '--nb-line': th.line, '--nb-margin': th.margin } }, sheet));
  }
  // Esc closes the Look menu.
  // In the Template menu: Esc cancels; ⌘Z and ⇧⌘Z undo and redo.
  document.addEventListener('keydown', (e) => {
    if (!document.querySelector('.popover .jn-look')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (session?.cancel) session.cancel(); else closePopovers(); }
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopPropagation(); document.querySelector(`.popover .jn-look-bar .jn-look-ib:nth-child(${e.shiftKey ? 2 : 1})`)?.click(); }
  }, true);
  // Portrait or landscape: every page (a journal can't mix them).
  const orientBtns = ['portrait', 'landscape'].map((o) => h('button', { type: 'button', class: `jn-orient jn-orient-${o}`, 'data-o': o, title: o === 'portrait' ? 'Portrait' : 'Landscape', 'aria-label': o === 'portrait' ? 'Portrait' : 'Landscape',
    onclick: () => setLook({ orientation: o }) }, h('span', { 'aria-hidden': 'true' })));
  const orientCtl = h('div', { class: 'jn-orient-ctl', role: 'group', 'aria-label': 'Page orientation' }, orientBtns);
  const row1 = h('div', { class: 'pv-row1-items jn-row' }, orientCtl, lookBtn, fontSel);
  const zoom = sizeCtl;

  function restyle() {
    const book = app.book;
    if (!book) return;
    const tpl = withCasePrefs(templateById(book.template), book);
    const lh = 1.65;
    const line = (opts.size * lh).toFixed(2);
    const look = notebookLook(book);
    const th = notebookTheme(look.theme);
    const vars = (t) => `--nb-paper:${t.paper};--nb-ink:${t.ink};--nb-accent:${t.accent};--nb-line:${t.line};--nb-margin:${t.margin};`;
    desk.className = `jn-desk bind-${look.binding} theme-${look.theme}`;
    requestAnimationFrame(measure);
    drawControls();
    styleEl.textContent = `
.jn-desk{${vars(th)}}
${baseCss('.jn-page .bk', 'device')}
${templateCss(tpl, '.jn-page .bk', { ctx: 'device', bodyFont: opts.font, dropCaps: false, color: false })}
.jn-page .bk{font-size:${opts.size}px;line-height:${lh};}
.jn-page .bk, .jn-page .bk .bk-body p, .jn-page .bk .bk-title, .jn-page .bk .bk-subtitle, .jn-page .bk .bk-body :is(h2, h3, h4){font-family:${fontStack(opts.font)};}
.jn-page .bk .bk-head{margin:0 0 ${line}px;}
.jn-desk .jn-sheet{--jn-line:${line}px;}
.jn-page .bk .bk-head .bk-title{font-size:1.6em;font-weight:700;line-height:1.2;}
.jn-page .bk .bk-head .bk-subtitle{font-size:1.05em;font-style:italic;font-weight:400;opacity:.85;}
`;
  }

  // One insert per entry; only the ones whose text changed are redrawn while you type.
  const shown = new Map(); // id → html
  function render({ sections, currentId, caret }) {
    const book = app.book;
    if (!book) return;
    if (!styleEl.textContent) restyle();
    // A journal's inserts are its entries; a book's are every part of it after the title page.
    const J = isJournal(book);
    const entries = J ? sections.filter((s) => s.type === 'chapter') : sections.filter((s) => s.type !== 'title-page');
    const look = notebookLook(book);
    // The first insert: the title page.
    let title = desk.querySelector('.jn-sheet[data-id="__title"]');
    if (!title) { title = sheet('__title'); desk.prepend(title); }
    const tHtml = `<div class="jn-cover-text"><div class="jn-t">${esc(book.title || 'Untitled Journal')}</div>${book.subtitle ? `<div class="jn-s">${esc(book.subtitle)}</div>` : ''}${book.author ? `<div class="jn-a">${esc(book.author)}</div>` : ''}</div>`;
    if (shown.get('__title') !== tHtml) { title.querySelector('.jn-page').innerHTML = tHtml; shown.set('__title', tHtml); }
    for (const bd of NOTEBOOK_BINDINGS) title.classList.toggle(`bind-${bd.id}`, look.binding === bd.id);
    let prev = title;
    const want = ['__title'];
    let currentKey = null;
    for (const s of entries) {
      // A journal entry can be several pages (a sub-entry with its own look starts one); a book's part is one.
      const src = book.sections.find((x) => x.id === s.id) || s;
      const pages = J ? app.journalPages(s) : [{ key: s.id, owner: null, entry: src, ids: [s.id], html: app.renderSectionHtml(s) }];
      for (const pg of pages) {
        want.push(pg.key);
        let el = desk.querySelector(`.jn-sheet[data-id="${CSS.escape(pg.key)}"]`);
        if (!el) el = sheet(pg.key);
        el.dataset.select = pg.owner && pg.owner !== src ? pg.owner.id : s.id;
        if (prev.nextSibling !== el) prev.after(el);
        const html = pg.html; // trusted: our Markdown renderer, raw HTML disabled
        if (shown.get(pg.key) !== html) { el.querySelector('.jn-page').innerHTML = `<div class="bk tpl-${esc(book.template || 'journal')}">${html}</div>`; shown.set(pg.key, html); }
        const isCur = pg.ids.includes(app.currentId) || (pg.key === s.id && s.id === currentId && !pages.slice(1).some((p) => p.ids.includes(app.currentId)));
        el.classList.toggle('current', isCur);
        if (isCur && !currentKey) currentKey = pg.key;
        // The page's paper, colors and binding (prepared sections are copies: read the entry itself).
        const lk = J ? pageLook(book, pg.owner, src) : look;
        for (const p of PAPERS) el.classList.toggle(`paper-${p.id}`, lk.paper === p.id);
        el.classList.toggle('paper-eng', !!squaresPerInch(lk.paper));
        el.dataset.per = String(squaresPerInch(lk.paper) || '');
        for (const bd of NOTEBOOK_BINDINGS) el.classList.toggle(`bind-${bd.id}`, lk.binding === bd.id);
        const th = notebookTheme(lk.theme);
        for (const [k, v] of Object.entries({ '--nb-paper': th.paper, '--nb-ink': th.ink, '--nb-accent': th.accent, '--nb-line': th.line, '--nb-margin': th.margin })) el.style.setProperty(k, v);
        el.classList.toggle('land', look.orientation === 'landscape');
        // Wear and tear: where each mark falls varies from page to page (but stays put).
        const wsig = `${lk.wear.join(',')}|${lk.wearAlways}`;
        if (el.dataset.wear !== wsig) { el.dataset.wear = wsig; el.querySelector('.jn-wear').innerHTML = wearMarkup(lk.wear, pg.key, lk.wearAlways); } // our own SVG
        prev = el;
      }
    }
    for (const el of [...desk.querySelectorAll('.jn-sheet')]) if (!want.includes(el.dataset.id)) { shown.delete(el.dataset.id); el.remove(); }
    desk.querySelector('.jn-empty')?.remove();
    measure();
    follow(currentKey || currentId, caret);
    drawControls(); // the Template button names the open page's colors
  }
  /**
   * Engineering paper has real squares: 4, 5 or 10 to an inch of the page (8.5 in wide, or 11 on its
   * side). Each line of writing is a whole number of squares, the fewest that fit the type.
   */
  function measure() {
    // Every page knows its inch (ruled paper puts its red margin line 1¼ inches in).
    for (const el of desk.querySelectorAll('.jn-sheet:not(.jn-title)')) el.querySelector('.jn-page')?.style.setProperty('--jn-inch', `${(el.clientWidth / (el.classList.contains('land') ? 11 : 8.5)).toFixed(3)}px`);
    for (const el of desk.querySelectorAll('.jn-sheet.paper-eng')) {
      const per = +el.dataset.per || 5;
      const page = el.querySelector('.jn-page');
      const inch = el.clientWidth / (el.classList.contains('land') ? 11 : 8.5);
      const sq = inch / per;
      const k = Math.max(1, Math.ceil((opts.size * 1.45) / sq));
      page.style.setProperty('--jn-sq', `${sq.toFixed(3)}px`);
      page.style.setProperty('--jn-major', `${inch.toFixed(3)}px`);
      page.style.setProperty('--jn-line', `${(k * sq).toFixed(3)}px`);
    }
  }
  new ResizeObserver(() => measure()).observe(desk);
  function sheet(id) {
    const el = h('article', { class: `jn-sheet${id === '__title' ? ' jn-title' : ''}`, 'data-id': id },
      h('div', { class: 'jn-rings', 'aria-hidden': 'true' }, h('span', { class: 'jn-ring' }), h('span', { class: 'jn-ring' }), h('span', { class: 'jn-ring' })),
      h('div', { class: 'jn-page' }),
      h('div', { class: 'jn-wear', 'aria-hidden': 'true' }));
    if (id !== '__title') el.addEventListener('click', () => { const to = el.dataset.select || id; if (app.currentId !== to) app.selectSection(to); });
    return el;
  }
  // Keep the entry being written in view; while typing, the paragraph with the cursor.
  let lastId = null;
  function follow(id, caret) {
    const el = desk.querySelector(`.jn-sheet[data-id="${CSS.escape(id || '')}"]`);
    if (!el) return;
    if (id !== lastId) { lastId = id; el.scrollIntoView({ block: 'start', behavior: 'instant' }); desk.scrollTop -= 14; return; }
    if (caret && Number.isInteger(caret.index)) {
      const blocks = el.querySelectorAll('.bk-body > *');
      const b = blocks[Math.min(blocks.length - 1, caret.index)];
      b?.scrollIntoView({ block: 'nearest' });
    }
  }
  function reset() { desk.replaceChildren(); shown.clear(); lastId = null; styleEl.textContent = ''; }

  /** The journal as plain pages for printing and PDF: the title, then every entry, in the chosen typeface. */
  function exportHtml() {
    const book = app.book;
    const tpl = withCasePrefs(templateById(book.template), book);
    const look = notebookLook(book);
    // Letter or A4, turned sideways for a landscape journal.
    const sheet = journalPaper(book);
    const land = look.orientation === 'landscape';
    const paper = { name: sheet.name, w: land ? sheet.h : sheet.w, h: land ? sheet.w : sheet.h };
    const entries = app.sections().filter((s) => s.type === 'chapter');
    const pt = look.fontPt; // the journal's own text size
    const lineIn = (pt * 1.6) / 72; // one ruled line, in inches
    // The theme's line, margin and title colors, on white paper; a bound journal gets a wider inside margin.
    const [, , accentC] = notebookTheme(look.theme).print;
    const left = look.binding === 'none' ? 0.85 : 1.15;
    // Every page on its own paper, in its own colors (line, margin, title), with its binding's margin.
    const body = entries.flatMap((s) => app.journalPages(s).map((pg) => {
      const lk = isJournal(book) ? pageLook(book, pg.owner, pg.entry) : look; // a book's Journal view: one look
      const per = squaresPerInch(lk.paper);
      const [lc, mc, ac] = notebookTheme(lk.theme).print;
      // Engineering paper: squares of 1/4, 1/5 or 1/10 inch; each line of writing a whole number of them.
      const vars = `--lc:${lc};--mc:${mc};--ac:${ac};--left:${lk.binding === 'none' ? 0.85 : 1.15}in${per ? `;--l:${(Math.ceil((pt * 1.45) / 72 * per) / per).toFixed(4)}in` : ''}`;
      return `<div class="jx-entry paper-${lk.paper}${per ? ' paper-eng' : ''} th-${lk.theme}" style="${vars}">${pg.html}</div>`;
    })).join('\n');
    return { paper, html: `<!DOCTYPE html><html lang="${esc(book.language || 'en')}"><head><meta charset="utf-8"><title>${esc(book.title || 'Journal')}</title>
<link rel="stylesheet" href="app://lutefisk/styles/fonts.css">
<style>
@page{size:${paper.w}in ${paper.h}in;margin:0.8in 0 0.9in 0}
html,body{margin:0;padding:0;background:#fff;color:#111}
${baseCss('.bk', 'print')}
${templateCss(tpl, '.bk', { ctx: 'print', bodyFont: look.font, dropCaps: false, color: false })}
.bk{font-size:${pt}pt;line-height:1.6}
.bk, .bk .bk-body p, .bk .bk-title, .bk .bk-subtitle, .bk .bk-body :is(h2,h3,h4){font-family:${fontStack(look.font)}}
.bk .bk-head{margin:0 0 1em;color:var(--ac,${accentC})}
.bk .bk-head .bk-title{font-size:1.6em;font-weight:700;line-height:1.2}
.bk .bk-head .bk-subtitle{font-size:1.05em;font-style:italic;font-weight:400;opacity:.85}
.bk :is(.bk-title,.bk-body h2,.bk-body h3,.bk-body h4){color:var(--ac,${accentC})}
.jx-title{padding:0 0.85in 0 ${left}in;height:${(paper.h - 1.7).toFixed(2)}in;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;break-after:page;page-break-after:always}
.jx-title .t{font-size:2.4em;line-height:1.15}.jx-title .s{font-size:1.2em;font-style:italic;margin-top:.5em}.jx-title .a{margin-top:2.5em;letter-spacing:.12em;text-transform:uppercase;font-size:.9em}
/* Each entry starts a page, on its own paper. */
.jx-entry{break-before:page;page-break-before:always;min-height:${(paper.h - 1.72).toFixed(2)}in;box-sizing:border-box}
.jx-entry:not(.paper-ruled){margin:0 0.85in 0 var(--left)}
.jx-entry:is(.paper-graph,.paper-eng){border-left:0.9pt solid var(--mc);padding-left:0.18in}
/* Ruled paper as it comes: blue lines from edge to edge below a blank top band (the page's top margin),
   and the red margin line 1¼ inches in from the left, with the writing just right of it. */
.jx-entry.paper-ruled{padding:0 0.85in 0 1.45in}
.jx-entry:is(.paper-ruled,.paper-graph,.paper-plain){--l:${lineIn.toFixed(4)}in}
.jx-entry:is(.paper-ruled,.paper-graph,.paper-eng){line-height:var(--l)}
.jx-entry.paper-eng{background-size:1in 1in}
${NOTEBOOK_THEMES.map((t) => [4, 5, 10].map((n) => `.jx-entry.paper-eng${n}.th-${t.id}{background-image:${engTile(n, t.print[0])}}`).join('\n')).join('\n')}
.jx-entry.paper-ruled{background-image:linear-gradient(to right,var(--mc),var(--mc)),linear-gradient(to bottom,transparent calc(100% - 0.6pt),var(--lc) calc(100% - 0.6pt));background-size:0.9pt 100%,100% var(--l);background-position:1.25in 0,0 0;background-repeat:no-repeat,repeat}
.jx-entry.paper-graph{background-image:linear-gradient(to bottom,transparent calc(100% - 0.5pt),var(--lc) calc(100% - 0.5pt)),linear-gradient(to right,transparent calc(100% - 0.5pt),var(--lc) calc(100% - 0.5pt));background-size:var(--l) var(--l)}
.jx-entry:is(.paper-ruled,.paper-graph,.paper-eng) .bk-head{margin:0 0 var(--l);padding:0;border:0}
.jx-entry:is(.paper-ruled,.paper-graph,.paper-eng) :is(.bk-title,.bk-subtitle,.bk-orn,.bk-num){margin:0;line-height:var(--l)}
.jx-entry:is(.paper-ruled,.paper-graph,.paper-eng) .bk-body>*{margin-top:0;margin-bottom:var(--l)}
.jx-entry:is(.paper-ruled,.paper-graph,.paper-eng) .bk-body :is(p,li,h2,h3,h4,h5,h6){line-height:var(--l);margin-top:0;text-indent:0}
.jx-entry:is(.paper-ruled,.paper-graph,.paper-eng) .bk-body p{margin-bottom:var(--l)}
.jx-entry:is(.paper-ruled,.paper-graph,.paper-eng) .bk-body :is(li p,blockquote p){margin-bottom:0}
.jx-entry:is(.paper-ruled,.paper-graph,.paper-eng) .bk-body :is(h2,h3,h4){font-size:1.12em}
.bk-head{break-after:avoid;page-break-after:avoid}
</style></head><body><div class="bk tpl-${esc(book.template || 'journal')}">
<div class="jx-title"><div class="t">${esc(book.title || 'Untitled Journal')}</div>${book.subtitle ? `<div class="s">${esc(book.subtitle)}</div>` : ''}${book.author ? `<div class="a">${esc(book.author)}</div>` : ''}</div>
${body}
</div></body></html>` };
  }

  /** The Template menu for one page (from the binder or the editor), beside `at` (anything with getBoundingClientRect). */
  const templateMenu = (part, at) => lookMenu(at, part);
  return { row1, zoom, render, restyle, reset, exportHtml, templateMenu };
}
