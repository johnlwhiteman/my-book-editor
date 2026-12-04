// Journals: a scaled-down kind of book, chosen in New Book.
//
//   book.kind = 'journal'      (a regular book has no kind, or 'book')
//
// A journal is a title page and entries. Each entry is titled however you like (the date is one
// keystroke away: ⇧⌘D), and can hold sub-entries, which take the place of a book's scenes. There is
// no copyright page, dedication or back matter, and the app leaves out the tools meant for
// publishing a book: goals, insights, the audit, research, characters, plot, proofreading and the
// printed-book layout. The preview is a spiral notebook, and a journal prints or exports to PDF or Word.
// (Journals made briefly as "diaries" — book.journalStyle = 'diary' — are journals like any other.)
import { defaultBook, ensureSections } from './sections.js';
import { isScreenplay, SCREENPLAY_SECTIONS } from './screenplay.js';

export const isJournal = (book) => book?.kind === 'journal';
/** The generated cover's look: '' for a book, 'journal' for a journal. */
export const coverStyle = (book) => (isJournal(book) ? 'journal' : isScreenplay(book) ? 'screenplay' : '');
/** What the project is called in the interface. */
export const kindLabel = (book) => (isJournal(book) ? 'Journal' : isScreenplay(book) ? 'Screenplay' : 'Book');

/** The only parts a journal has (the others stay in the file, switched off, as in any book). */
export const JOURNAL_SECTIONS = new Set(['title-page', 'toc', 'chapter']);
export const sectionAllowed = (book, type) => (isJournal(book) ? JOURNAL_SECTIONS.has(type) : isScreenplay(book) ? SCREENPLAY_SECTIONS.has(type) : true);

/** A new journal: a title page and one untitled entry. */
export function journalBook(meta = {}, firstTitle = '') {
  const book = defaultBook({ ...meta, title: meta.title || 'Untitled Journal' });
  Object.assign(book, {
    kind: 'journal',
    template: 'journal',
    chapterWord: 'Entry',
    chapterHeading: 'title', // an entry's heading is its title; no "Entry One"
    dropCaps: false,
    goals: {},
  });
  book.print = { ...book.print, dropCaps: false, romanFrontMatter: false };
  for (const sec of book.sections) {
    if (sec.type === 'chapter') sec.title = firstTitle;
    else if (sec.type !== 'title-page') sec.enabled = false;
  }
  return ensureSections(book);
}

/** Two entries with the same title (ignoring case and spacing). */
export const sameTitle = (a, b) => String(a || '').trim().replace(/\s+/g, ' ').toLowerCase() === String(b || '').trim().replace(/\s+/g, ' ').toLowerCase() && !!String(a || '').trim();

/**
 * A book's words for its parts, as a journal says them: chapter → entry, scene → sub-entry.
 * Used on menu items, messages and labels so the scene and chapter tools read naturally in a journal.
 */
const SWAPS = [
  [/\bScenes\b/g, 'Sub-entries'], [/\bscenes\b/g, 'sub-entries'], [/\bScene\b/g, 'Sub-entry'], [/\bscene\b/g, 'sub-entry'],
  [/\bChapters\b/g, 'Entries'], [/\bchapters\b/g, 'entries'], [/\bChapter\b/g, 'Entry'], [/\bchapter\b/g, 'entry'],
  [/(?<![-\w])Book\b/g, 'Journal'], [/(?<![-\w])book\b/g, 'journal'], // not "e-book"
  [/\ba entry\b/g, 'an entry'], [/\bA entry\b/g, 'An entry'], [/\ba sub-entry\b/g, 'a sub-entry'],
];
export function journalWords(text) {
  if (typeof text !== 'string') return text;
  let s = text;
  for (const [re, to] of SWAPS) s = s.replace(re, to);
  return s;
}
/** The same, for a menu: labels, hints, headers, and any submenus or choices. */
export function journalMenu(items) {
  if (!Array.isArray(items)) return items;
  return items.map((it) => {
    if (!it || typeof it !== 'object' || it.node) return it;
    const out = { ...it };
    for (const k of ['label', 'header', 'hint', 'title']) if (typeof out[k] === 'string') out[k] = journalWords(out[k]);
    if (Array.isArray(out.submenu)) out.submenu = journalMenu(out.submenu);
    else if (typeof out.submenu === 'function') { const f = out.submenu; out.submenu = () => journalMenu(f()); }
    if (Array.isArray(out.choices)) out.choices = journalMenu(out.choices);
    return out;
  });
}

/* ---- Paper: each entry is written on plain, ruled, graph or engineering paper (section.paper);
   its sub-entries share it. The whole journal is portrait or landscape (book.notebook.orientation). */
export const PAPERS = [
  { id: 'plain', label: 'Plain' },
  { id: 'ruled', label: 'Ruled' },
  { id: 'graph', label: 'Graph' },
  // Engineering paper: pale green, squares counted per inch, with a heavier line every inch.
  { id: 'eng4', label: 'Engineering 4×4', short: 'Eng. 4×4', perInch: 4 },
  { id: 'eng5', label: 'Engineering 5×5', short: 'Eng. 5×5', perInch: 5 },
  { id: 'eng10', label: 'Engineering 10×10', short: 'Eng. 10×10', perInch: 10 },
];
/** Squares per inch, for engineering paper (0 for any other). */
export const squaresPerInch = (paper) => PAPERS.find((p) => p.id === paper)?.perInch || 0;
export const ORIENTATIONS = [
  { id: 'portrait', label: 'Portrait' },
  { id: 'landscape', label: 'Landscape' },
];
export const entryPaper = (s) => (PAPERS.some((p) => p.id === s?.paper) ? s.paper : 'ruled');
/** "Ruled", "Engineering 5×5" */
export const paperLabel = (s) => PAPERS.find((p) => p.id === entryPaper(s)).label;
/** The paper a new entry starts on: the last one chosen in this journal. */
export const newEntryPaper = (book) => ({ paper: entryPaper(book?.journalPaper) });

/* ---- The notebook look (journal preview, and the Notebook view of a book): how the pages are
   bound and their colors. Stored as book.notebook = { binding, theme }. Print and PDF use the
   theme's line and margin colors on white paper. */
export const NOTEBOOK_BINDINGS = [
  { id: 'spiral', label: 'Spiral' },
  { id: 'rings', label: 'Three-Ring' },
  { id: 'none', label: 'No Binding' },
];
/** paper, ink (text), accent (titles and headings), line, margin; print: line, margin and accent on white paper. */
export const NOTEBOOK_THEMES = [
  { id: 'blue', label: 'School Blue', about: 'White paper, blue lines and a red margin', paper: '#ffffff', ink: '#16213a', accent: '#1f4fa3', line: 'rgba(60,110,200,.55)', margin: 'rgba(214,40,40,.9)', print: ['#8fb0e6', '#d63a3a', '#1f4fa3'] },
  { id: 'black', label: 'Black Ink', about: 'White paper, black lines', paper: '#ffffff', ink: '#000000', accent: '#000000', line: 'rgba(0,0,0,.5)', margin: 'rgba(0,0,0,.7)', print: ['#5a5a5a', '#222222', '#000000'] },
  { id: 'sepia', label: 'Sepia', about: 'Cream paper, brown ink', paper: '#f4ead3', ink: '#3b2a18', accent: '#7a4a1e', line: 'rgba(140,95,45,.4)', margin: 'rgba(150,80,40,.5)', print: ['#cdb08a', '#c08f6c', '#6e4219'] },
  { id: 'green', label: 'Engineer Green', about: 'Pale green paper, green grid', paper: '#e9f3e4', ink: '#17301b', accent: '#2c6b37', line: 'rgba(60,140,75,.45)', margin: 'rgba(40,110,55,.55)', print: ['#9fcb9f', '#7fb487', '#2c6b37'] },
  { id: 'night', label: 'Night', about: 'Dark paper, light ink', paper: '#1d1f24', ink: '#e4e1da', accent: '#9fc1ff', line: 'rgba(220,220,230,.18)', margin: 'rgba(230,120,120,.4)', print: ['#c4c4c4', '#bdbdbd', '#111111'] },
];
export const DEFAULT_THEME = 'blue'; // ruled paper: white, blue lines, a red margin line
/** A project's notebook look. By default: spiral-bound, ruled paper, School Blue (books' Journal view too). */
export function notebookLook(book) {
  const n = book?.notebook || {};
  return {
    binding: NOTEBOOK_BINDINGS.some((b) => b.id === n.binding) ? n.binding : 'spiral', // spiral, ruled, School Blue: the default, books and journals alike
    theme: NOTEBOOK_THEMES.some((t) => t.id === n.theme) ? n.theme : DEFAULT_THEME, // (an older "system" is School Blue now)
    // Every page is portrait or landscape (a journal can't mix them).
    orientation: n.orientation === 'landscape' ? 'landscape' : 'portrait',
    // A book's Journal view has one paper for every page (a journal's is chosen for each entry).
    paper: PAPERS.some((p) => p.id === n.paper) ? n.paper : 'ruled',
    // The type: its size in points (the preview, print and PDF) and the typeface.
    fontPt: Number.isFinite(+n.fontPt) && +n.fontPt >= 8 && +n.fontPt <= 24 ? +n.fontPt : 12,
    font: typeof n.font === 'string' && /^[a-z0-9-]{1,40}$/.test(n.font) ? n.font : 'atkinson',
    wear: cleanWear(n.wear) || [], // coffee stains, torn edges… (Journal view only)
  };
}
export const notebookTheme = (id) => NOTEBOOK_THEMES.find((t) => t.id === id) || NOTEBOOK_THEMES[0];

/** The next number for a new sub-entry in an entry (its own untitled text doesn't count). */
export const nextSubEntryNumber = (entry) => (entry?.scenes || []).filter((sc, i) => !(i === 0 && !String(sc.title || '').trim())).length + 1;

/* ---- Per page: an entry, or a sub-entry, can have its own paper, colors and binding
   (section.paper / .theme / .binding, and the same on a sub-entry). A sub-entry with any of its own
   starts a new page; the sub-entries after it follow on that page. Anything not set comes from the
   entry, then the journal. Portrait or landscape is for the whole journal. */
/** Optional wear and tear on a page, in the Journal view: any of these. */
export const WEAR = [
  { id: 'coffee', label: 'Coffee Stain' },
  { id: 'burn', label: 'Cigarette Burn' },
  { id: 'torn', label: 'Torn Edge' },
  { id: 'holes', label: 'Holes' },
  { id: 'rip', label: 'Rip' },
  { id: 'curl', label: 'Curled Corners' },
];
const cleanWear = (w) => (Array.isArray(w) ? WEAR.map((x) => x.id).filter((id) => w.includes(id)) : null);
export const hasOwnLook = (part) => !!(part && (PAPERS.some((p) => p.id === part.paper) || NOTEBOOK_THEMES.some((t) => t.id === part.theme) || NOTEBOOK_BINDINGS.some((b) => b.id === part.binding) || Array.isArray(part.wear)));
/** The look of a page: its owner (the entry, or the sub-entry that starts it) within its entry. */
export function pageLook(book, part, entry = part) {
  const l = notebookLook(book);
  const pick = (k, list, fallback) => [part, entry].map((x) => x?.[k]).find((v) => list.some((o) => o.id === v)) || fallback;
  return {
    paper: pick('paper', PAPERS, entryPaper(entry)),
    theme: pick('theme', NOTEBOOK_THEMES, l.theme),
    binding: pick('binding', NOTEBOOK_BINDINGS, l.binding),
    orientation: l.orientation,
    wear: cleanWear(part?.wear) || cleanWear(entry?.wear) || cleanWear(book?.notebook?.wear) || [],
    // Wear chosen for this very page is always there; chosen for the whole journal, it turns up now and then.
    wearAlways: !!cleanWear(part?.wear) || (part === entry && !!cleanWear(entry?.wear)),
  };
}
/**
 * An entry's pages: [{ owner, scenes }]. The first page belongs to the entry (or to a first, titled
 * sub-entry with a look of its own); each sub-entry with a look of its own starts a new page.
 */
export function entryPages(entry) {
  const scenes = Array.isArray(entry?.scenes) ? entry.scenes.filter((sc) => !sc.exclude) : [];
  const pages = [{ owner: entry, scenes: [] }];
  scenes.forEach((sc, i) => {
    const main = i === 0 && !String(sc.title || '').trim(); // the entry's own text
    const cur = pages[pages.length - 1];
    if (!main && hasOwnLook(sc)) {
      if (!cur.scenes.length && cur.owner === entry && i === 0) { cur.owner = sc; cur.scenes.push(sc); } else pages.push({ owner: sc, scenes: [sc] });
    } else cur.scenes.push(sc);
  });
  return pages;
}

/** A screenplay's words for its parts: chapter → scene, book → script. */
const SCRIPT_SWAPS = [
  [/\bChapters\b/g, 'Scenes'], [/\bchapters\b/g, 'scenes'], [/\bChapter\b/g, 'Scene'], [/\bchapter\b/g, 'scene'],
  [/(?<![-\w])Book\b/g, 'Script'], [/(?<![-\w])book\b/g, 'script'],
];
export function scriptWords(text) {
  if (typeof text !== 'string') return text;
  let s = text;
  for (const [re, to] of SCRIPT_SWAPS) s = s.replace(re, to);
  return s;
}
export function scriptMenu(items) {
  if (!Array.isArray(items)) return items;
  return items.map((it) => {
    if (!it || typeof it !== 'object' || it.node) return it;
    const out = { ...it };
    for (const k of ['label', 'header', 'hint', 'title']) if (typeof out[k] === 'string') out[k] = scriptWords(out[k]);
    if (Array.isArray(out.submenu)) out.submenu = scriptMenu(out.submenu);
    else if (typeof out.submenu === 'function') { const f = out.submenu; out.submenu = () => scriptMenu(f()); }
    if (Array.isArray(out.choices)) out.choices = scriptMenu(out.choices);
    return out;
  });
}
