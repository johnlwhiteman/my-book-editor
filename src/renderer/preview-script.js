// The screenplay preview: the script as printed pages in industry format — US Letter, Courier 12 pt,
// 1½-inch left margin, 55 lines a page, every element at its standard indent, page numbers at the
// top right. The same pages are printed and saved as PDF.
import { h } from './ui.js';
import { scriptElements, runs, UNPRINTED, elementById } from '../shared/screenplay.js';
import { escapeHtml as esc } from '../shared/markdown.js';

// A page, in CSS pixels (96 to the inch): the page itself, its margins and one line of type.
const PAGE = { w: 816, h: 1056, top: 96, bottom: 96, left: 144, right: 96, line: 16 };
const BODY_H = PAGE.h - PAGE.top - PAGE.bottom; // 864 px: 54 lines

export const SCRIPT_CSS = `
.spp-page{position:relative;width:${PAGE.w}px;height:${PAGE.h}px;background:#fff;color:#111;box-sizing:border-box;padding:${PAGE.top}px ${PAGE.right}px ${PAGE.bottom}px ${PAGE.left}px;font:12pt/${PAGE.line}px 'Courier Prime','Courier New',Courier,monospace;overflow:hidden}
.spp-num{position:absolute;top:48px;right:${PAGE.right}px;font:inherit}
.spp-b{margin:0;padding:0;white-space:pre-wrap;word-wrap:break-word}
.spp-b.gap{margin-top:${PAGE.line}px}
.spp-b.first{margin-top:0}
.spp-scene,.spp-shot,.spp-transition,.spp-character,.spp-act,.spp-endact{text-transform:uppercase}
.spp-scene{position:relative}
.spp-scene .snl,.spp-scene .snr{position:absolute;top:0}
.spp-scene .snl{left:-56px}.spp-scene .snr{right:-40px}
.spp-character{margin-left:211px}
.spp-paren{margin-left:154px;width:240px;padding-left:9.6px;text-indent:-9.6px}
.spp-dialogue,.spp-lyrics{margin-left:96px;width:336px}
.spp-lyrics{font-style:italic}
.spp-transition{margin-left:384px;width:192px;text-align:right}
.spp-centered,.spp-act,.spp-endact{text-align:center}
.spp-act{text-decoration:underline}
.spp-dual{display:flex;gap:16px}
.spp-dual>div{flex:1;min-width:0}
.spp-dual .spp-character{margin-left:70px}.spp-dual .spp-paren{margin-left:40px;width:auto}.spp-dual .spp-dialogue{margin-left:0;width:auto}
.spp-title{display:flex;flex-direction:column}
.spp-title .t{margin-top:${PAGE.line * 18}px;text-align:center;text-transform:uppercase}
.spp-title .c{margin-top:${PAGE.line * 2}px;text-align:center}
.spp-title .a{margin-top:${PAGE.line}px;text-align:center}
.spp-title .s{margin-top:${PAGE.line * 2}px;text-align:center}
.spp-title .k{position:absolute;left:${PAGE.left}px;bottom:${PAGE.bottom}px;white-space:pre-wrap}
.spp-title .d{position:absolute;right:${PAGE.right}px;bottom:${PAGE.bottom}px}
`;

/** One element's line(s) as HTML: inline emphasis, labels left out. */
const inline = (text, caps) => runs(caps ? String(text).toUpperCase() : String(text)).map((r) => {
  let s = esc(r.text);
  if (r.u) s = `<u>${s}</u>`; if (r.i) s = `<i>${s}</i>`; if (r.b) s = `<b>${s}</b>`;
  return s;
}).join('');

/**
 * The script as blocks, in order: [{ html, kind, scene, keepNext, speech }]. A speech (character,
 * parentheticals, dialogue) is kept together; dual dialogue is one block of two columns.
 */
export function scriptBlocks(book, contents) {
  const els = scriptElements(book, contents).filter((e) => !UNPRINTED.has(e.t));
  const blocks = [];
  let sceneNo = 0;
  const one = (e) => {
    const caps = elementById(e.t).caps;
    let body = inline(e.t === 'paren' ? `(${String(e.text).replace(/^\(|\)$/g, '')})` : e.text, caps);
    if (e.t === 'scene' && book.screenplay?.sceneNumbers) body = `<span class="snl">${sceneNo}</span>${body}<span class="snr">${sceneNo}</span>`;
    return `<p class="spp-b spp-${e.t}">${body || '&nbsp;'}</p>`;
  };
  for (let i = 0; i < els.length; i++) {
    const e = els[i];
    if (e.t === 'pagebreak') { blocks.push({ kind: 'pagebreak', scene: e.scene }); continue; }
    if (e.t === 'scene') sceneNo++;
    if (e.t === 'character') {
      const speech = [e];
      while (els[i + 1] && ['paren', 'dialogue'].includes(els[i + 1].t)) speech.push(els[++i]);
      // Dual dialogue: this speech beside the one just before it.
      if (e.dual && blocks.length && blocks[blocks.length - 1].kind === 'speech') {
        const prev = blocks.pop();
        blocks.push({ kind: 'speech', scene: prev.scene, html: `<div class="spp-b spp-dual"><div>${prev.inner}</div><div>${speech.map(one).join('')}</div></div>` });
        continue;
      }
      const inner = speech.map(one).join('');
      blocks.push({ kind: 'speech', scene: e.scene, inner, html: `<div class="spp-b spp-speech">${inner}</div>` });
      continue;
    }
    blocks.push({ kind: e.t, scene: e.scene, html: one(e), keepNext: e.t === 'scene' || e.t === 'shot' || e.t === 'act' });
  }
  return blocks;
}

/** Blocks → pages of HTML, measured in `measure` (an element laid out like a page's text area). */
export function paginate(blocks, measure) {
  measure.innerHTML = blocks.map((b, i) => (b.kind === 'pagebreak' ? '' : b.html.replace(/^<(\w+) class="/, `<$1 data-i="${i}" class="`))).join(''); // our own markup
  const hs = new Map();
  for (const el of measure.querySelectorAll('[data-i]')) hs.set(+el.dataset.i, el.offsetHeight);
  const pages = [];
  let cur = [], used = 0;
  const flush = () => { if (cur.length) pages.push(cur); cur = []; used = 0; };
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.kind === 'pagebreak') { flush(); continue; }
    const hgt = hs.get(i) || PAGE.line;
    const gap = cur.length ? PAGE.line : 0;
    // A heading never ends a page: it goes with what follows.
    const next = blocks[i + 1] && blocks[i + 1].kind !== 'pagebreak' ? (hs.get(i + 1) || PAGE.line) + PAGE.line : 0;
    const need = gap + hgt + (b.keepNext ? Math.min(next, PAGE.line * 3) : 0);
    if (cur.length && used + need > BODY_H) flush();
    cur.push({ ...b, first: !cur.length });
    used += (cur.length > 1 ? PAGE.line : 0) + hgt;
  }
  flush();
  return pages;
}

/** The title page. */
export function titlePageHtml(book) {
  const sp = book.screenplay || {};
  return `<div class="spp-page spp-title"><div class="t">${esc(book.title || 'Untitled Screenplay')}</div><div class="c">${esc(sp.credit || 'Written by')}</div><div class="a">${esc(book.author || '')}</div>${sp.basedOn ? `<div class="s">${esc(sp.basedOn)}</div>` : ''}<div class="k">${esc(sp.contact || '')}</div><div class="d">${esc(sp.draftDate || '')}</div></div>`;
}
const pageHtml = (page, n, current) => `<div class="spp-page" data-page="${n}">${n > 1 ? `<div class="spp-num">${n}.</div>` : ''}${page.map((b) => b.html.replace(/class="spp-b /, `data-scene="${esc(b.scene)}" class="spp-b ${b.first ? 'first' : 'gap'} ${b.scene === current ? 'cur ' : ''}`)).join('')}</div>`;

/**
 * The screenplay's preview: the script as a real PDF, made exactly as Export › PDF makes it and shown
 * in Chromium's PDF viewer (zoom, page through, print, save). It's made again a moment after you stop
 * typing, and opens at the page of the scene you're in. Two frames take turns, so it doesn't flash.
 */
export function createScriptPreview(host, app) {
  const style = h('style', {}, `${SCRIPT_CSS}
.spp-desk{flex:1;min-height:0;position:relative;background:#525659}
.spp-pdf{position:absolute;inset:0;width:100%;height:100%;border:0;background:#525659;visibility:hidden}
.spp-pdf.on{visibility:visible}
.spp-busy{position:absolute;right:14px;bottom:12px;font-size:11px;color:#fff;background:rgba(0,0,0,.45);padding:3px 9px;border-radius:10px;opacity:0;transition:opacity .2s;pointer-events:none}
.spp-busy.on{opacity:1}
.spp-measure{position:absolute;left:-99999px;top:0;width:${PAGE.w - PAGE.left - PAGE.right}px;font:12pt/${PAGE.line}px 'Courier Prime','Courier New',monospace;visibility:hidden}`);
  const frames = [h('iframe', { class: 'spp-pdf on', title: 'Script preview (PDF)' }), h('iframe', { class: 'spp-pdf', title: 'Script preview (PDF)', 'aria-hidden': 'true' })];
  let front = 0;
  const busy = h('div', { class: 'spp-busy' }, 'Updating…');
  const desk = h('div', { class: 'spp-desk' }, ...frames, busy);
  const measure = h('div', { class: 'spp-measure', 'aria-hidden': 'true' });
  // The measuring box lives outside the preview, so exports can lay out pages even when it's hidden.
  host.append(style, desk); document.body.append(measure);
  const countLbl = h('span', { class: 'spp-count hint' });
  const numsBtn = h('button', { type: 'button', class: 'chip-toggle', title: 'Scene numbers in the margins', onclick: () => { const sp = (app.book.screenplay ||= {}); sp.sceneNumbers = !sp.sceneNumbers; app.markDirty(); numsBtn.classList.toggle('on', sp.sceneNumbers); render({ currentId: lastCurId, now: true }); } }, '#');
  const row1 = h('div', { class: 'pv-row1-items' }, numsBtn, countLbl);

  /** The script as a print-ready page, and which page each scene starts on. */
  function layout(book) {
    const pages = paginate(scriptBlocks(book, app.contents), measure);
    const firstPage = new Map();
    pages.forEach((p, i) => { for (const b of p) if (b.scene && !firstPage.has(b.scene)) firstPage.set(b.scene, i + 2); }); // the title page is page 1
    const html = `<!DOCTYPE html><html lang="${esc(book.language || 'en')}"><head><meta charset="utf-8"><title>${esc(book.title || 'Screenplay')}</title>
<link rel="stylesheet" href="app://lutefisk/styles/fonts.css">
<style>@page{size:8.5in 11in;margin:0}html,body{margin:0;padding:0;background:#fff}${SCRIPT_CSS}.spp-page{break-after:page;page-break-after:always}</style></head>
<body>${titlePageHtml(book)}${pages.map((p, i) => pageHtml(p, i + 1, null)).join('')}</body></html>`;
    return { html, pages, firstPage };
  }

  let lastHtml = '', lastUrl = '', lastPage = 0, lastCurId = null, timer = 0, running = false, again = false, pageCount = 0;
  function render({ currentId, now = false } = {}) {
    lastCurId = currentId ?? lastCurId;
    clearTimeout(timer);
    timer = setTimeout(draw, now || !lastUrl ? 0 : 1100);
  }
  async function draw() {
    const book = app.book;
    if (!book) return;
    if (running) { again = true; return; }
    numsBtn.classList.toggle('on', !!book.screenplay?.sceneNumbers);
    const { html, pages, firstPage } = layout(book);
    pageCount = pages.length;
    countLbl.textContent = `${pageCount} page${pageCount === 1 ? '' : 's'} · about ${pageCount} min`;
    const page = firstPage.get(lastCurId) || (lastCurId ? lastPage || 1 : 1);
    if (html === lastHtml && page === lastPage) return;
    running = true;
    busy.classList.add('on');
    try {
      if (html !== lastHtml) { lastUrl = await app.scriptPdf(html); lastHtml = html; }
      lastPage = page;
      const back = frames[1 - front];
      await new Promise((resolve) => {
        const done = () => { back.removeEventListener('load', done); resolve(); };
        back.addEventListener('load', done);
        setTimeout(done, 4000);
        back.src = `${lastUrl}#page=${page}&navpanes=0&view=FitH`;
      });
      await new Promise((r) => setTimeout(r, 120)); // the viewer draws its first page
      back.classList.add('on'); back.removeAttribute('aria-hidden');
      frames[front].classList.remove('on'); frames[front].setAttribute('aria-hidden', 'true');
      front = 1 - front;
    } catch (err) { countLbl.textContent = `Preview failed: ${String(err?.message || err).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')}`; }
    finally {
      running = false; busy.classList.remove('on');
      if (again) { again = false; draw(); }
    }
  }
  function reset() { lastHtml = ''; lastUrl = ''; lastPage = 0; for (const f of frames) f.removeAttribute('src'); }
  /** The script for print and PDF: the title page, then every page. */
  function exportHtml() { return { paper: { w: 8.5, h: 11 }, html: layout(app.book).html }; }
  return { row1, zoom: null, render, reset, exportHtml, get pageCount() { return pageCount; } };
}
