// The screenplay editor: the book editor's ProseMirror view with every paragraph tagged as a
// screenplay element (paragraph attrs.el). Enter and Tab move between elements as in Final Draft,
// ⌘1–⌘8 pick one, names, places and times complete as you type, and ⌘/ finds any element or stock
// phrase (MONTAGE, SMASH CUT TO:, (V.O.)…). The text is stored as Fountain.
import { Plugin, PluginKey, TextSelection } from 'prosemirror-state';
import { h, icon, popover } from './ui.js';
import { ELEMENTS, elementById, NEXT, TAB, BACK, parseFountain, toFountain, runs, SCENE_PREFIXES, TIMES, TRANSITIONS, EXTENSIONS, PHRASES } from '../shared/screenplay.js';

const LABEL_RE = /\{#([\p{L}\p{N}][\p{L}\p{N} _-]{0,39})\}/gu;

/** Fountain → a ProseMirror document of element paragraphs. */
export function fountainToDoc(text, schema) {
  const { elements } = parseFountain(text);
  const inline = (t) => {
    const out = [];
    String(t).split('\n').forEach((line, i) => {
      if (i) out.push(schema.nodes.hard_break.create());
      // Labels in the text ({#name}) are chips, as in a book.
      let at = 0;
      for (const m of line.matchAll(LABEL_RE)) {
        pushRuns(line.slice(at, m.index));
        out.push(schema.nodes.textlabel.create({ name: m[1].trim() }));
        at = m.index + m[0].length;
      }
      pushRuns(line.slice(at));
    });
    function pushRuns(s) {
      if (!s) return;
      for (const r of runs(s)) {
        if (!r.text) continue;
        const marks = [r.b && schema.marks.strong.create(), r.i && schema.marks.em.create(), r.u && schema.marks.underline.create()].filter(Boolean);
        out.push(schema.text(r.text, marks));
      }
    }
    return out;
  };
  const paras = elements.map((e) => schema.nodes.paragraph.create({ el: e.t, dual: !!e.dual }, inline(e.text)));
  return schema.node('doc', null, paras.length ? paras : [schema.nodes.paragraph.create({ el: 'scene' })]);
}

/** A ProseMirror document → Fountain. Anything that isn't an element paragraph becomes action. */
export function docToFountainText(doc) {
  const esc = (s) => s.replace(/([*_\\])/g, '\\$1');
  const inlineText = (node) => {
    let s = '';
    node.forEach((ch) => {
      if (ch.type.name === 'hard_break') { s += '\n'; return; }
      if (ch.type.name === 'textlabel') { s += `{#${ch.attrs.name}}`; return; }
      if (!ch.isText) { s += ch.textContent || ''; return; }
      const has = (n) => ch.marks.some((m) => m.type.name === n);
      let t = esc(ch.text);
      if (has('underline')) t = `_${t}_`;
      if (has('strong') && has('em')) t = `***${t}***`; else if (has('strong')) t = `**${t}**`; else if (has('em')) t = `*${t}*`;
      s += t;
    });
    return s;
  };
  const elements = [];
  doc.forEach((node) => {
    if (node.type.name === 'paragraph') elements.push({ t: node.attrs.el || 'action', text: inlineText(node), ...(node.attrs.dual ? { dual: true } : {}) });
    else if (node.type.name === 'page_break') elements.push({ t: 'pagebreak', text: '' });
    else if (node.textContent.trim()) elements.push({ t: 'action', text: node.textContent });
  });
  // Empty elements are dropped, except the one being typed in (kept as an empty line of its kind).
  return toFountain(elements.filter((e, i) => e.text.trim() || e.t === 'pagebreak' || i === elements.length - 1));
}

/* ------------------------------------------------------------- commands */
/** Make the paragraph(s) at the selection this element. */
export function setElement(view, el, { dual = null } = {}) {
  const { state } = view;
  const { from, to } = state.selection;
  const tr = state.tr;
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (node.type.name === 'paragraph') { tr.setNodeMarkup(pos, null, { ...node.attrs, el, dual: dual ?? (el === 'character' ? node.attrs.dual : false) }); return false; }
    if (node.isTextblock) { tr.setNodeMarkup(pos, state.schema.nodes.paragraph, { el, dual: false }); return false; }
    return true;
  });
  view.dispatch(tr.scrollIntoView());
  view.focus();
}
const curPara = (state) => { const $f = state.selection.$from; return $f.parent.type.name === 'paragraph' ? $f.parent : null; };
export const currentElement = (state) => curPara(state)?.attrs.el || 'action';

/** Enter: a new element of the kind that follows this one; on an empty one, change its kind. */
function enter(view) {
  const { state } = view;
  const p = curPara(state);
  if (!p || !state.selection.empty) return false;
  let el = p.attrs.el || 'action';
  const text = p.textContent;
  if (!text.trim()) { setElement(view, { action: 'character', character: 'action', dialogue: 'action', paren: 'dialogue', scene: 'action', transition: 'scene' }[el] || 'action'); return true; }
  // Typed in action, it's really a heading or a transition: make it one first.
  if (el === 'action' && /^(int|ext|est|i\/e|int\.?\/ext)[.\s]/i.test(text)) { setElement(view, 'scene'); el = 'scene'; }
  else if (el === 'action' && (TRANSITIONS.includes(text.trim().toUpperCase()) || /^[A-Z ]+TO:$/.test(text.trim()))) { setElement(view, 'transition'); el = 'transition'; }
  const s2 = view.state;
  const $f = s2.selection.$from;
  const atEnd = $f.parentOffset === $f.parent.content.size;
  const tr = s2.tr.split(s2.selection.from, 1, [{ type: s2.schema.nodes.paragraph, attrs: { el: atEnd ? NEXT[el] || 'action' : el, dual: false } }]);
  view.dispatch(tr.scrollIntoView());
  return true;
}

/* ---------------------------------------------------------- completion */
const key = new PluginKey('screenplay');
let menuEl = null, items = [], active = 0, applyAt = null;
function closeMenu() { menuEl?.remove(); menuEl = null; items = []; applyAt = null; }
function suggestions(state, names) {
  const p = curPara(state);
  if (!p || !state.selection.empty) return null;
  const $f = state.selection.$from;
  if ($f.parentOffset !== p.content.size) return null; // only at the end of what's typed
  const el = p.attrs.el;
  const raw = p.textContent;
  const up = raw.toUpperCase();
  const start = $f.start(), end = $f.end();
  if (!raw.trim()) return null; // nothing typed yet: Tab and Return change the element instead
  const pick = (list, typed, build) => list.filter((x) => x.toUpperCase().startsWith(typed.toUpperCase()) && x.toUpperCase() !== typed.toUpperCase()).slice(0, 8).map((x) => ({ label: x, full: build(x) }));
  if (el === 'character') {
    const m = /^(.*?)\s+(\(?[A-Z.'\- ]*)$/i.exec(up);
    if (m && names.characters.includes(m[1].trim())) return { start, end, list: pick(EXTENSIONS, m[2], (x) => `${m[1].trim()} ${x}`) };
    if (!up.trim()) return null;
    return { start, end, list: pick(names.characters, up, (x) => x) };
  }
  if (el === 'scene') {
    const pre = /^(INT\.\/EXT\.|EXT\.\/INT\.|INT\.|EXT\.|EST\.|I\/E\.)\s*/.exec(up);
    if (!pre) return { start, end, list: pick(SCENE_PREFIXES, up.trim(), (x) => `${x} `) };
    const rest = up.slice(pre[0].length);
    const dash = rest.lastIndexOf(' - ');
    if (dash >= 0) { const head = `${pre[1]} ${rest.slice(0, dash)} - `; return { start, end, list: pick(TIMES, rest.slice(dash + 3), (x) => head + x) }; }
    if (!rest.trim()) return { start, end, list: names.locations.slice(0, 8).map((x) => ({ label: x, full: `${pre[1]} ${x} - ` })) };
    return { start, end, list: pick(names.locations, rest, (x) => `${pre[1]} ${x} - `) };
  }
  if (el === 'transition') return up.trim() ? { start, end, list: pick(TRANSITIONS, up, (x) => x) } : null;
  return null;
}
function showMenu(view, s) {
  closeMenu();
  if (!s || !s.list.length) return;
  items = s.list; active = 0; applyAt = s;
  const c = view.coordsAtPos(view.state.selection.from);
  menuEl = h('div', { class: 'sp-complete', role: 'listbox' }, items.map((it, i) => h('div', { class: `sp-opt${i === active ? ' on' : ''}`, role: 'option', onmousedown: (e) => { e.preventDefault(); accept(view, i); } }, it.label)));
  Object.assign(menuEl.style, { left: `${c.left}px`, top: `${c.bottom + 4}px` });
  document.body.append(menuEl);
}
function move(d) { if (!menuEl) return; active = (active + d + items.length) % items.length; [...menuEl.children].forEach((x, i) => x.classList.toggle('on', i === active)); }
function accept(view, i = active) {
  const it = items[i], at = applyAt;
  closeMenu();
  if (!it || !at) return false;
  const tr = view.state.tr.insertText(it.full, at.start, at.end);
  tr.setSelection(TextSelection.create(tr.doc, at.start + it.full.length));
  view.dispatch(tr.scrollIntoView());
  return true;
}

/**
 * The screenplay keys and completion. `on()` says whether the open project is a screenplay;
 * `names()` gives { characters, locations } from the whole script.
 */
export function screenplayPlugin({ on, names, find }) {
  return new Plugin({
    key,
    props: {
      handleKeyDown(view, e) {
        if (!on()) return false;
        if (menuEl) {
          if (e.key === 'ArrowDown') { move(1); return true; }
          if (e.key === 'ArrowUp') { move(-1); return true; }
          if (e.key === 'Enter' || e.key === 'Tab') return accept(view);
          if (e.key === 'Escape') { closeMenu(); return true; }
        }
        const mod = e.metaKey || e.ctrlKey;
        if (mod && !e.altKey && /^[1-8]$/.test(e.key)) { const el = ELEMENTS.find((x) => x.key === e.key); if (el) { setElement(view, el.id); return true; } }
        if (mod && e.key === '/') { find?.(); return true; }
        if (e.key === 'Enter' && !e.shiftKey && !mod && !e.altKey) return enter(view);
        if (e.key === 'Tab' && !mod && !e.altKey) {
          const el = currentElement(view.state);
          setElement(view, (e.shiftKey ? BACK : TAB)[el] || (e.shiftKey ? 'action' : 'character'));
          return true;
        }
        return false;
      },
      handleTextInput(view, from, to, text) {
        if (!on()) return false;
        const p = curPara(view.state);
        // "(" at the start of a speech line starts a parenthetical.
        if (text === '(' && p && !p.textContent && ['dialogue', 'character'].includes(p.attrs.el)) { setElement(view, 'paren'); return true; }
        return false;
      },
    },
    view: () => ({
      update(view, prev) {
        if (!on() || !view.hasFocus()) { closeMenu(); return; }
        if (prev && prev.doc.eq(view.state.doc) && prev.selection.eq(view.state.selection)) return;
        if (!prev || !prev.doc.eq(view.state.doc)) showMenu(view, suggestions(view.state, names())); else closeMenu();
      },
      destroy: closeMenu,
    }),
  });
}

/* -------------------------------------------------------- the toolbar */
/** The element menu for the toolbar (in place of the paragraph styles). */
export function elementButton(getView, ctx) {
  const label = h('span', { class: 'sp-el-lbl' }, 'Action');
  const btn = h('button', { type: 'button', class: 'ql-picker sp-el-btn', title: 'Element — ⌘1 to ⌘8; Tab and Enter move between them', onmousedown: (e) => e.preventDefault(),
    onclick: () => popover(btn, ELEMENTS.map((el) => ({ label: el.label, hint: el.key ? `⌘${el.key}` : '', icon: el.id === currentElement(getView().state) ? 'check' : null, onClick: () => setElement(getView(), el.id) })), { width: 230 }) }, label, icon('chevron', 10));
  btn.refresh = (state) => { label.textContent = elementById(currentElement(state)).label; };
  const findBtn = h('button', { type: 'button', class: 'ql-btn sp-find-btn', title: 'Find an element or a stock phrase (⌘/)', 'aria-label': 'Find an element or phrase', onmousedown: (e) => e.preventDefault(), onclick: () => ctx.find() }, icon('search', 15));
  return { btn, findBtn };
}

/** ⌘/: search every element and stock phrase; choosing one sets the element (and types the phrase). */
export function openElementSearch(view, anchor) {
  const all = [
    ...ELEMENTS.map((el) => ({ kind: 'Element', el: el.id, label: el.label, hint: el.hint, text: null })),
    ...PHRASES.map(([el, text]) => ({ kind: elementById(el).label, el, label: text.trim(), hint: '', text })),
    ...EXTENSIONS.map((x) => ({ kind: 'Character extension', el: 'character', label: x, hint: '', text: x, append: true })),
  ];
  const q = h('input', { type: 'search', class: 'sp-find', placeholder: 'Element or phrase — “dual”, “montage”, “cut to”, “V.O.”…', 'aria-label': 'Find an element or phrase' });
  const list = h('div', { class: 'sp-find-list', role: 'listbox' });
  let shown = [], at = 0;
  const score = (it, s) => {
    if (!s) return 1;
    const l = `${it.label} ${it.kind} ${it.hint}`.toLowerCase();
    if (it.label.toLowerCase().startsWith(s)) return 3;
    if (l.includes(s)) return 2;
    // Letters in order (a smart, loose match: "ext" finds "EXTREME CLOSE-UP").
    let i = 0;
    for (const c of l) if (c === s[i]) i++;
    return i === s.length ? 1 : 0;
  };
  const choose = (it) => {
    closer();
    if (!it) return;
    if (it.append) { const { $from } = view.state.selection; view.dispatch(view.state.tr.insertText(` ${it.text}`, $from.end()).scrollIntoView()); setElement(view, 'character'); return; }
    setElement(view, it.el, it.el === 'character' && it.dual ? { dual: true } : {});
    if (it.text) {
      const p = view.state.selection.$from;
      const empty = !p.parent.textContent.trim();
      const tr = empty ? view.state.tr.insertText(it.text, p.start(), p.end()) : view.state.tr.insertText(it.text);
      view.dispatch(tr.scrollIntoView());
    }
    view.focus();
  };
  all.push({ kind: 'Element', el: 'character', label: 'Dual Dialogue', hint: 'This speech beside the one before it', dual: true });
  const draw = () => {
    const s = q.value.trim().toLowerCase();
    shown = all.map((it) => [it, score(it, s)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([it]) => it);
    at = Math.min(at, Math.max(0, shown.length - 1));
    list.replaceChildren(...shown.map((it, i) => h('div', { class: `sp-find-item${i === at ? ' on' : ''}`, role: 'option', onmousedown: (e) => { e.preventDefault(); choose(it); } }, h('b', {}, it.label), h('small', {}, it.kind === 'Element' ? it.hint : it.kind))));
    list.children[at]?.scrollIntoView({ block: 'nearest' });
  };
  q.addEventListener('input', () => { at = 0; draw(); });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); at = Math.min(shown.length - 1, at + 1); draw(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); at = Math.max(0, at - 1); draw(); }
    if (e.key === 'Enter') { e.preventDefault(); choose(shown[at]); }
  });
  const node = h('div', { class: 'sp-find-box' }, q, list);
  popover(anchor, [{ node }], { width: 380 });
  const closer = () => { document.querySelectorAll('.popover').forEach((m) => { m._cleanup?.(); m.remove(); }); };
  draw();
  setTimeout(() => q.focus(), 0);
}
