// Screenplays: a third kind of project, beside books and journals (book.kind = 'screenplay').
//
// A screenplay is a title page and scenes. Each scene is a section of type 'chapter' whose text, in
// chapters/<id>.md, is Fountain (https://fountain.io) — the plain-text screenplay format — starting
// with its scene heading. A few elements Fountain has no mark for (Shot, General, New Act, End of
// Act) are kept as "::shot:: TEXT" lines; exports turn them into standard forms.
//
// This module is shared by the editor, the previews, the exporters and the tests: parsing and
// writing Fountain and Final Draft (.fdx), plain-text layout, the scene list and the checks the
// Audit runs on a script.
import { defaultBook, ensureSections } from './sections.js';

export const isScreenplay = (book) => book?.kind === 'screenplay';

/* -------------------------------------------------------------- elements */
/** Every element, in the order of the element menu. `caps`: written in capitals. */
export const ELEMENTS = [
  { id: 'scene', label: 'Scene Heading', key: '1', caps: true, hint: 'INT. KITCHEN - NIGHT' },
  { id: 'action', label: 'Action', key: '2', hint: 'What we see and hear' },
  { id: 'character', label: 'Character', key: '3', caps: true, hint: 'Who speaks — MARY (V.O.)' },
  { id: 'paren', label: 'Parenthetical', key: '4', hint: '(quietly)' },
  { id: 'dialogue', label: 'Dialogue', key: '5', hint: 'What they say' },
  { id: 'transition', label: 'Transition', key: '6', caps: true, hint: 'CUT TO:' },
  { id: 'shot', label: 'Shot', key: '7', caps: true, hint: 'ANGLE ON THE DOOR' },
  { id: 'general', label: 'General', key: '8', hint: 'Anything else' },
  { id: 'lyrics', label: 'Lyrics', hint: 'Sung words' },
  { id: 'centered', label: 'Centered', hint: 'THE END' },
  { id: 'act', label: 'New Act', caps: true, hint: 'ACT ONE (television)' },
  { id: 'endact', label: 'End of Act', caps: true, hint: 'END OF ACT ONE' },
  { id: 'section', label: 'Outline Section', hint: 'A heading for you — not printed' },
  { id: 'synopsis', label: 'Synopsis', hint: 'What happens here — not printed' },
  { id: 'note', label: 'Note', hint: 'A note to yourself — not printed' },
  { id: 'pagebreak', label: 'Page Break', hint: 'The next element starts a new page' },
];
export const elementById = (id) => ELEMENTS.find((e) => e.id === id) || ELEMENTS[1];
/** Elements that never print (they're for the writer). */
export const UNPRINTED = new Set(['section', 'synopsis', 'note']);
const CUSTOM = { shot: 'shot', general: 'general', act: 'act', endact: 'endact' };

/** Enter from each element goes to this one (as in Final Draft). Tab and Shift+Tab: `tab`/`back`. */
export const NEXT = { scene: 'action', action: 'action', character: 'dialogue', paren: 'dialogue', dialogue: 'action', transition: 'scene', shot: 'action', general: 'general', lyrics: 'lyrics', centered: 'action', act: 'scene', endact: 'act', section: 'scene', synopsis: 'scene', note: 'action', pagebreak: 'action' };
export const TAB = { action: 'character', scene: 'action', character: 'transition', transition: 'scene', dialogue: 'paren', paren: 'dialogue', shot: 'action', general: 'action' };
export const BACK = { character: 'action', transition: 'character', paren: 'dialogue', dialogue: 'character', action: 'scene', scene: 'transition' };

/** The stock words of a script, for the smart search and for completion. */
export const SCENE_PREFIXES = ['INT.', 'EXT.', 'INT./EXT.', 'EXT./INT.', 'I/E.', 'EST.'];
export const TIMES = ['DAY', 'NIGHT', 'MORNING', 'AFTERNOON', 'EVENING', 'DAWN', 'DUSK', 'SUNRISE', 'SUNSET', 'CONTINUOUS', 'LATER', 'MOMENTS LATER', 'SAME TIME', 'SAME', 'MAGIC HOUR'];
export const TRANSITIONS = ['CUT TO:', 'SMASH CUT TO:', 'MATCH CUT TO:', 'JUMP CUT TO:', 'HARD CUT TO:', 'DISSOLVE TO:', 'FADE TO:', 'FADE TO BLACK.', 'FADE IN:', 'FADE OUT.', 'CUT TO BLACK.', 'WIPE TO:', 'IRIS OUT.', 'TIME CUT:', 'INTERCUT WITH:', 'BACK TO:', 'FLASH CUT TO:', 'TITLE CARD:'];
export const EXTENSIONS = ['(V.O.)', '(O.S.)', '(O.C.)', "(CONT'D)", '(PRE-LAP)', '(ON PHONE)', '(ON TV)', '(ON RADIO)', '(FILTERED)', '(SUBTITLED)', '(SINGING)', '(INTO PHONE)'];
export const PHRASES = [
  ['scene', 'INT. '], ['scene', 'EXT. '], ['scene', 'INT./EXT. '], ['scene', 'I/E. '], ['scene', 'EST. '],
  ['action', 'MONTAGE - '], ['action', 'END MONTAGE'], ['action', 'SERIES OF SHOTS - '], ['action', 'END SERIES OF SHOTS'],
  ['action', 'INTERCUT - '], ['action', 'BEGIN FLASHBACK:'], ['action', 'END FLASHBACK'], ['action', 'SUPER: '], ['action', 'TITLE: '], ['action', 'CHYRON: '],
  ['action', 'INSERT - '], ['action', 'BACK TO SCENE'], ['action', 'FREEZE FRAME'], ['action', 'SPLIT SCREEN'], ['action', 'BLACK.'], ['action', 'OVER BLACK:'],
  ['shot', 'ANGLE ON '], ['shot', 'CLOSE ON '], ['shot', 'CLOSE-UP - '], ['shot', 'EXTREME CLOSE-UP - '], ['shot', 'WIDE SHOT - '], ['shot', 'POV - '], ['shot', 'OVER THE SHOULDER - '], ['shot', 'AERIAL SHOT - '], ['shot', 'TRACKING SHOT - '], ['shot', 'REVERSE ANGLE'], ['shot', 'TWO SHOT - '], ['shot', 'ESTABLISHING SHOT - '],
  ...TRANSITIONS.map((t) => [t === 'FADE IN:' ? 'transition' : 'transition', t]),
  ['paren', 'beat'], ['paren', 'pause'], ['paren', 'continuing'], ['paren', 'whispering'], ['paren', 'sarcastic'], ['paren', 'to himself'], ['paren', 'to herself'], ['paren', 'off his look'], ['paren', 'off her look'], ['paren', 'into phone'], ['paren', 'beat; then'],
  ['act', 'ACT ONE'], ['act', 'ACT TWO'], ['act', 'ACT THREE'], ['act', 'ACT FOUR'], ['act', 'ACT FIVE'], ['act', 'COLD OPEN'], ['act', 'TEASER'], ['act', 'TAG'],
  ['endact', 'END OF ACT ONE'], ['endact', 'END OF ACT TWO'], ['endact', 'END OF ACT THREE'], ['endact', 'END OF COLD OPEN'], ['endact', 'END OF TEASER'],
  ['centered', 'THE END'],
];

/* ---------------------------------------------------------------- Fountain */
const SCENE_RE = /^(?:\.(?![.\s])|(?:INT\.?\/EXT|EXT\.?\/INT|INT|EXT|EST|I\/E|E\/I)[.\s])/i;
const isCaps = (s) => /\p{Lu}/u.test(s) && !/\p{Ll}/u.test(s.replace(/\([^)]*\)/g, ''));
const stripSceneNum = (s) => s.replace(/\s*#[\w.-]+#\s*$/, '');

/**
 * Fountain text → { title: {key: value}, elements: [{ t, text, dual? }] }. Lines within an element
 * (action across lines, a long speech) are kept with '\n'.
 */
export function parseFountain(src) {
  let text = String(src || '').replace(/\r\n?/g, '\n').replace(/\/\*[\s\S]*?\*\//g, ''); // boneyard
  const title = {};
  // A title page: "Key: value" lines (values may continue on indented lines), up to the first blank.
  const tp = /^((?:[A-Za-z][A-Za-z ]*:[^\n]*\n(?:[ \t]+[^\n]*\n)*)+)\n/.exec(text.startsWith('\n') ? '' : `${text}\n`);
  if (tp && /^(title|credit|author|authors|source|draft date|date|contact|notes|copyright)\s*:/im.test(tp[1].split('\n')[0])) {
    let key = null;
    for (const line of tp[1].split('\n')) {
      const m = /^([A-Za-z][A-Za-z ]*):\s*(.*)$/.exec(line);
      if (m) { key = m[1].trim().toLowerCase(); title[key] = m[2].trim(); } else if (key && line.trim()) title[key] = `${title[key]}${title[key] ? '\n' : ''}${line.trim()}`;
    }
    text = text.slice(tp[0].length);
  }
  const lines = text.split('\n');
  const out = [];
  const blank = (i) => i < 0 || i >= lines.length || !lines[i].trim();
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) continue;
    const prevBlank = blank(i - 1), nextBlank = blank(i + 1);
    let m;
    if (/^={3,}$/.test(line)) { out.push({ t: 'pagebreak', text: '' }); continue; }
    if ((m = /^::(shot|general|act|endact)::\s?(.*)$/.exec(line))) { out.push({ t: m[1], text: m[2] }); continue; }
    if (/^#+\s*/.test(line)) { out.push({ t: 'section', text: line.replace(/^#+\s*/, '') }); continue; }
    if (/^=(?!=)/.test(line)) { out.push({ t: 'synopsis', text: line.replace(/^=\s*/, '') }); continue; }
    if ((m = /^\[\[([\s\S]*)\]\]$/.exec(line))) { out.push({ t: 'note', text: m[1].trim() }); continue; }
    if ((m = /^>\s*(.*?)\s*<$/.exec(line))) { out.push({ t: 'centered', text: m[1] }); continue; }
    if (line.startsWith('~')) { out.push({ t: 'lyrics', text: line.slice(1).trim() }); continue; }
    if (prevBlank && SCENE_RE.test(line) && !line.startsWith('..')) { out.push({ t: 'scene', text: stripSceneNum(line.replace(/^\./, '')).trim() }); continue; }
    if (line.startsWith('>')) { out.push({ t: 'transition', text: line.slice(1).trim() }); continue; }
    if (prevBlank && nextBlank && isCaps(line) && (/TO:$/.test(line) || TRANSITIONS.includes(line))) { out.push({ t: 'transition', text: line }); continue; }
    if (line.startsWith('!')) { const a = [line.slice(1)]; while (!blank(i + 1)) a.push(lines[++i].trim()); out.push({ t: 'action', text: a.join('\n') }); continue; }
    // A character: capitals (or @forced), after a blank line, with words right under it.
    if (prevBlank && !nextBlank && (line.startsWith('@') || (isCaps(line) && /\p{L}/u.test(line)))) {
      let name = line.replace(/^@/, '');
      const dual = /\^\s*$/.test(name);
      if (dual) name = name.replace(/\s*\^\s*$/, '');
      out.push({ t: 'character', text: name.trim(), ...(dual ? { dual: true } : {}) });
      let speech = null;
      while (!blank(i + 1)) {
        const l = lines[++i].trim();
        if (/^\(.*\)$/.test(l)) { speech = null; out.push({ t: 'paren', text: l.slice(1, -1).trim() }); } else if (speech) speech.text += `\n${l}`; else { speech = { t: 'dialogue', text: l }; out.push(speech); }
      }
      continue;
    }
    const a = [line];
    while (!blank(i + 1)) a.push(lines[++i].trim());
    out.push({ t: 'action', text: a.join('\n') });
  }
  return { title, elements: out };
}

/* ------------------------------------------------------------ plain text */
const SHOT_RE = /^(ANGLE ON|CLOSE ON|CLOSE-UP|CLOSE UP|EXTREME CLOSE|WIDE( SHOT)?|MEDIUM SHOT|TWO SHOT|POV|.*'S POV|INSERT|BACK TO SCENE|AERIAL|OVER THE SHOULDER|TRACKING|PUSH IN|PULL BACK|REVERSE ANGLE)\b/;
const ACT_RE = /^(ACT [A-Z0-9]+|COLD OPEN|TEASER|TAG)$/;
const ENDACT_RE = /^END OF (ACT [A-Z0-9]+|COLD OPEN|TEASER)$/;
const CENTER_RE = /^(THE END\.?|END CREDITS\.?|FIN\.?)$/;
const isTransition = (s) => isCaps(s) && (/\bTO:$/.test(s) || /^FADE (IN|OUT)[.:]?$|^(CUT|FADE) TO BLACK\.?$|^FADE OUT\.$/.test(s) || TRANSITIONS.includes(s));
/** A character cue: a name in capitals, maybe with an extension — not a sentence. */
const isCue = (s) => isCaps(s) && !/\s[-–—]\s/.test(s) && /^[\p{Lu}0-9][\p{Lu}0-9 .'’&-]*(\s*\([^)]*\))*\s*(\^)?$/u.test(s) && s.replace(/\([^)]*\)/g, '').trim().length <= 38 && !/[.!?:]$/.test(s.replace(/\([^)]*\)/g, '').trim()) && !SCENE_RE.test(s) && !isTransition(s);

/**
 * A screenplay typed or saved as plain text (or copied out of a PDF) → { title, elements }. It does
 * its best: page numbers, (MORE) and CONTINUED lines go; a speech split across pages is joined; scene
 * numbers come off the headings; a title page before the first scene is read. When lines are indented
 * as on the page (dialogue about 10 spaces in, names about 22, transitions far right), indentation
 * decides each line; otherwise capitals and blank lines do, as in Fountain.
 */
export function parsePlainScript(src) {
  let lines = String(src || '').replace(/\r\n?/g, '\n').replace(/\f/g, '\n').replace(/\t/g, '    ').split('\n').map((l) => l.replace(/\s+$/, ''));
  // Page furniture.
  const JUNK = [/^\s*\d+[A-Z]?\.?\s*$/, /^\s*-\s*\d+\s*-\s*$/, /^\s*page \d+( of \d+)?\s*$/i, /^\s*\(?CONTINUED\)?:?\s*(\(\d+\))?\s*$/i, /^\s*\(\s*CONT(INUED|['’]D)\s*\)\s*$/i];
  const kept = [];
  let more = false;
  for (const l of lines) {
    if (/^\s*\(MORE\)\s*$/i.test(l)) { more = true; continue; }
    if (JUNK.some((re) => re.test(l))) continue;
    kept.push({ l, more });
    if (l.trim()) more = false;
  }
  // Scene numbers on either side of a heading: "12  INT. HOUSE - DAY  12".
  lines = kept.map(({ l }) => l.replace(/^(\s*)\d+[A-Z]?\.?\s+(?=(?:INT|EXT|EST|I\/E|E\/I)[./\s])/i, '$1').replace(/^(\s*(?:INT|EXT|EST|I\/E|E\/I)[./\s].*?)\s{2,}\d+[A-Z]?\.?$/i, '$1'));
  const moreAt = kept.map((k) => k.more);

  // A title page: what comes before FADE IN or the first scene heading, if it's short.
  const title = {};
  const first = lines.findIndex((l) => SCENE_RE.test(l.trim()) || /^FADE IN/i.test(l.trim()) || ACT_RE.test(l.trim()) || /^(COLD OPEN|TEASER)$/.test(l.trim()));
  if (first > 0) {
    const tp = lines.slice(0, first).map((l) => l.trim()).filter(Boolean);
    if (tp.length && tp.length <= 30 && !tp.some((l) => l.length > 80)) {
      const by = tp.findIndex((l) => /^(written|screenplay|teleplay|story|script)\b.*\bby\b|^by\b/i.test(l));
      title.title = tp[0].replace(/^title:\s*/i, '');
      if (isCaps(title.title)) title.title = title.title.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
      const rest = [];
      // The draft date: a line saying "draft", or else one with a date (not a phone number).
      let draftAt = tp.findIndex((l, k) => k > 0 && /\bdraft\b/i.test(l));
      if (draftAt < 0) draftAt = tp.findIndex((l, k) => k > 0 && /\b(19|20)\d\d\b|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/.test(l) && !/@|\(\d{3}\)|\d{3}[-. ]\d{3,4}\b(?![/.-])/.test(l));
      tp.slice(1).forEach((l, k) => {
        const i = k + 1;
        if (i === by) title.credit = /^by$/i.test(l) ? 'Written by' : l.replace(/\s*by\s*(.*)$/i, ' by').replace(/^./, (c) => c.toUpperCase());
        else if (by >= 0 && i === by + 1 && !title.author) title.author = l;
        else if (by >= 0 && i === by && /\bby\s+\S/i.test(l)) title.author = l.replace(/^.*?\bby\s+/i, '');
        else if (/^(based on|from)\b/i.test(l)) title.source = l;
        else if (i === draftAt) title['draft date'] = l;
        else rest.push(l);
      });
      if (by >= 0 && /\bby\s+\S/i.test(tp[by])) title.author ||= tp[by].replace(/^.*?\bby\s+/i, '');
      if (rest.length) title.contact = rest.join('\n');
      lines = lines.slice(first); moreAt.splice(0, first);
    }
  }

  // Laid out like the page? Find the left margin and look for dialogue-width indents.
  const body = lines.filter((l) => l.trim());
  const ind = (l) => l.length - l.trimStart().length;
  const base = body.length ? Math.min(...body.map(ind)) : 0;
  const rel = (l) => ind(l) - base;
  const layout = body.filter((l) => rel(l) >= 8).length > body.length * 0.15;

  const out = [];
  const push = (t, text, extra = {}) => { const e = { t, text, ...extra }; out.push(e); return e; };
  const wrapJoin = (a, b, prevLen) => (prevLen >= 30 ? `${a} ${b}` : `${a}\n${b}`);
  let cur = null; // the element lines are being added to
  let speaking = false; // under a character cue
  let lastSpeaker = '';
  const cont = new Set(); // speeches carried over a page: the next line joins with a space
  const cueOf = (s) => s.replace(/\s*\^$/, '').replace(/\s*\((CONT['’]D|CONTINUED|CONT)\)\s*/gi, ' ').trim().replace(/\s*\(.*$/, '');
  const startCue = (s, i) => {
    const name = cueOf(s);
    // "(MORE)" at a page end and the same name again: the speech carries on.
    if (moreAt[i] && name === lastSpeaker && out.length) { speaking = true; cur = out[out.length - 1].t === 'dialogue' ? out[out.length - 1] : null; if (cur) cont.add(cur); return; }
    const dual = /\^\s*$/.test(s);
    push('character', s.replace(/\s*\^\s*$/, ''), dual ? { dual: true } : {});
    lastSpeaker = name; speaking = true; cur = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) { speaking = false; cur = null; continue; }
    const prevBlank = i === 0 || !lines[i - 1].trim();
    const nextLine = (lines[i + 1] || '').trim();
    let m;
    if ((m = /^>\s*(.*?)\s*<$/.exec(line))) { push('centered', m[1]); cur = null; continue; }
    if (SCENE_RE.test(line) && prevBlank && !speaking) { push('scene', line.replace(/^\./, '').replace(/\s+/g, ' ').toUpperCase()); cur = null; continue; }
    if (ACT_RE.test(line) && prevBlank && !nextLine) { push('act', line); cur = null; continue; }
    if (ENDACT_RE.test(line) && prevBlank && !nextLine) { push('endact', line); cur = null; continue; }
    if (CENTER_RE.test(line) && !nextLine) { push('centered', line.replace(/\.$/, '')); cur = null; continue; }
    if (layout) {
      const r = rel(raw);
      // Two names on one line, far apart: dual dialogue. Split it and the speech under it in two.
      const two = /^(\S.*?)\s{4,}(\S.*)$/.exec(line);
      if (two && isCue(two[1]) && isCue(two[2]) && r >= 12) {
        const col = raw.indexOf(two[2], ind(raw) + two[1].length);
        const left = [], right = [];
        while (i + 1 < lines.length && lines[i + 1].trim()) { const l = lines[++i]; left.push(l.slice(0, col).trim()); right.push(l.slice(col).trim()); }
        for (const [cue, ls, dual] of [[two[1], left, false], [two[2], right, true]]) {
          push('character', cue, dual ? { dual: true } : {});
          let sp = null;
          for (const l of ls.filter(Boolean)) {
            if (/^\(/.test(l) || (sp?.t === 'paren' && !/\)\s*$/.test(sp.text))) { if (sp?.t === 'paren' && !/\)\s*$/.test(sp.text)) sp.text += ` ${l}`; else sp = push('paren', l); }
            else if (sp?.t === 'dialogue') sp.text = wrapJoin(sp.text, l, 30); else sp = push('dialogue', l);
          }
          for (const e of out) if (e.t === 'paren') e.text = e.text.replace(/^\(|\)$/g, '').trim();
        }
        lastSpeaker = cueOf(two[2]); speaking = false; cur = null; continue;
      }
      if (isCaps(line) && (r >= 34 || (r >= 20 && isTransition(line)))) { push('transition', line); cur = null; speaking = false; continue; }
      if (r >= 16 && r < 34 && isCue(line) && nextLine) { startCue(line, i); continue; }
      if (speaking && (/^\(/.test(line) || (cur?.t === 'paren' && !/\)$/.test(cur.text)))) {
        if (cur?.t === 'paren' && !/\)$/.test(cur.text)) cur.text += ` ${line}`; else cur = push('paren', line);
        continue;
      }
      if (speaking && r >= 5) { if (cur?.t === 'dialogue') cur.text = wrapJoin(cur.text, line, cont.delete(cur) ? 99 : (lines[i - 1] || '').trim().length); else cur = push('dialogue', line); continue; }
      speaking = false;
      if (isTransition(line) && prevBlank && !nextLine) { push('transition', line); cur = null; continue; }
    } else {
      // Flush left: capitals, parentheses and blank lines tell the elements apart, as in Fountain.
      if (prevBlank && isTransition(line) && !nextLine) { push('transition', line); cur = null; continue; }
      if (prevBlank && isCue(line) && nextLine && !SCENE_RE.test(nextLine)) { startCue(line, i); continue; }
      if (speaking) {
        if (/^\(/.test(line) || (cur?.t === 'paren' && !/\)$/.test(cur.text))) { if (cur?.t === 'paren' && !/\)$/.test(cur.text)) cur.text += ` ${line}`; else cur = push('paren', line); continue; }
        if (cur?.t === 'dialogue') cur.text = wrapJoin(cur.text, line, cont.delete(cur) ? 99 : (lines[i - 1] || '').trim().length); else cur = push('dialogue', line);
        continue;
      }
    }
    // A short line in capitals on its own: a camera direction.
    if (prevBlank && !nextLine && isCaps(line) && SHOT_RE.test(line)) { push('shot', line); cur = null; continue; }
    if (cur?.t === 'action' && !prevBlank) cur.text = wrapJoin(cur.text, line, (lines[i - 1] || '').trim().length);
    else cur = push('action', line);
  }
  for (const e of out) if (e.t === 'paren') e.text = e.text.replace(/^\(|\)$/g, '').trim();
  return { title, elements: out.filter((e) => e.t === 'pagebreak' || e.t === 'dialogue' || e.text) };
}

/** Plain text that's already Fountain (a title page "Title:" key, or Fountain's marks) is read as Fountain. */
export function looksLikeFountain(src) {
  const s = String(src || '');
  return /^\s*title\s*:/im.test(s.slice(0, 400)) || /^\s*(\.[A-Z]|@[A-Z]|>.*<\s*$|\[\[|={3,}\s*$|#+ )/m.test(s) || /^[ \t]*[A-Z][A-Z ]+\^\s*$/m.test(s);
}

/** Elements → Fountain (our own, with ::shot:: lines; `standard` writes plain Fountain for others). */
export function toFountain(elements, { title = null, standard = false } = {}) {
  const parts = [];
  if (title && Object.values(title).some(Boolean)) {
    const tp = [];
    for (const [k, v] of Object.entries(title)) if (v) tp.push(`${k.replace(/\b\w/g, (c) => c.toUpperCase())}: ${String(v).includes('\n') ? `\n${String(v).split('\n').map((l) => `    ${l}`).join('\n')}` : v}`);
    parts.push(tp.join('\n'), '');
  }
  let inBlock = false; // a speech: character, parentheticals and dialogue, without blank lines between
  for (const e of elements) {
    const t = String(e.text ?? '');
    const speech = e.t === 'paren' || e.t === 'dialogue';
    if (!(speech && inBlock) && parts.length && parts[parts.length - 1] !== '') parts.push('');
    inBlock = e.t === 'character' || (speech && inBlock);
    switch (e.t) {
      case 'scene': parts.push(SCENE_RE.test(t) && !t.startsWith('.') ? t.toUpperCase() : `.${t.toUpperCase()}`); break;
      case 'character': { const n = t.toUpperCase(); parts.push(`${/\p{L}/u.test(n) && !SCENE_RE.test(n) ? n : `@${n}`}${e.dual ? ' ^' : ''}`); break; }
      case 'paren': parts.push(`(${t.replace(/^\(|\)$/g, '')})`); break;
      case 'dialogue': parts.push(t || ' '); break;
      case 'transition': { const u = t.toUpperCase(); parts.push(/TO:$/.test(u) || TRANSITIONS.includes(u) ? u : `> ${u}`); break; }
      case 'centered': parts.push(`> ${t} <`); break;
      case 'lyrics': parts.push(t.split('\n').map((l) => `~${l}`).join('\n')); break;
      case 'section': parts.push(`# ${t}`); break;
      case 'synopsis': parts.push(`= ${t}`); break;
      case 'note': parts.push(`[[${t}]]`); break;
      case 'pagebreak': parts.push('==='); break;
      case 'shot': case 'act': case 'endact': parts.push(standard ? (e.t === 'shot' ? `!${t.toUpperCase()}` : `> ${t.toUpperCase()} <`) : `::${CUSTOM[e.t]}:: ${t.toUpperCase()}`); break;
      case 'general': parts.push(standard ? `!${t}` : `::general:: ${t}`); break;
      default: {
        // Action: forced with ! when it would read as something else (capitals, a heading).
        const first = t.split('\n')[0].trim();
        const risky = SCENE_RE.test(first) || (isCaps(first) && t.split('\n').length === 1) || /^[@~>!.#=[]/.test(first);
        parts.push(risky ? `!${t}` : t);
      }
    }
  }
  return `${parts.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

/* ------------------------------------------------------------- the script */
/** The scene heading a scene's text begins with ('' if none). */
export function sceneHeading(fountain) {
  const e = parseFountain(fountain).elements.find((x) => x.t !== 'section' && x.t !== 'synopsis' && x.t !== 'note' && x.t !== 'transition');
  return e?.t === 'scene' ? e.text : '';
}
/** The whole script's elements, scene after scene (the sections in order). */
export function scriptElements(book, contents) {
  const out = [];
  for (const s of book.sections || []) {
    if (s.type !== 'chapter' || s.enabled === false || s.exclude) continue;
    const { elements } = parseFountain(contents[s.id] || '');
    for (const e of elements) out.push({ ...e, scene: s.id });
  }
  return out;
}
/** Split a whole script into scenes, at its scene headings (what comes before the first is its own scene). */
export function splitIntoScenes(elements) {
  const scenes = [];
  let cur = null;
  for (const e of elements) {
    if (e.t === 'scene' || !cur) { cur = { heading: e.t === 'scene' ? e.text : '', elements: [] }; scenes.push(cur); }
    cur.elements.push(e);
  }
  // What comes before the first heading (FADE IN:, an act, an outline note) opens the first scene.
  if (scenes.length > 1 && !scenes[0].heading) { const [lead, next] = scenes; next.elements = [...lead.elements, ...next.elements]; scenes.shift(); }
  return scenes;
}
/** Every speaking character's name (without extensions like (V.O.)), most lines first. */
export function characterNames(elements) {
  const n = new Map();
  for (const e of elements) if (e.t === 'character') { const k = cueName(e.text); if (k) n.set(k, (n.get(k) || 0) + 1); }
  return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
}
export const cueName = (s) => String(s || '').replace(/\([^)]*\)/g, '').replace(/\^/g, '').trim().toUpperCase();
/** Locations from scene headings ("INT. KITCHEN - NIGHT" → "KITCHEN"). */
export function locations(elements) {
  const out = new Set();
  for (const e of elements) if (e.t === 'scene') { const m = /^(?:INT\.?\/EXT\.?|EXT\.?\/INT\.?|INT\.?|EXT\.?|EST\.?|I\/E\.?)\s*(.*?)(?:\s+-\s+.*)?$/i.exec(e.text); if (m && m[1]) out.add(m[1].toUpperCase()); }
  return [...out];
}

/** A new screenplay: a title page and its first scene. */
export function screenplayBook(meta = {}) {
  const book = ensureSections(defaultBook({ title: meta.title || 'Untitled Screenplay', subtitle: '', author: meta.author || '' }));
  book.kind = 'screenplay';
  book.template = 'screenplay';
  book.screenplay = { sceneNumbers: false, contact: meta.contact || '', draftDate: meta.draftDate || '', credit: 'Written by', basedOn: '' };
  for (const s of book.sections) if (!['title-page', 'chapter'].includes(s.type)) s.enabled = false;
  const first = book.sections.find((s) => s.type === 'chapter');
  if (first) first.title = 'INT. LOCATION - DAY';
  book.sections = book.sections.filter((s) => s.type !== 'chapter' || s === first);
  return book;
}
/** The only parts a screenplay has. */
export const SCREENPLAY_SECTIONS = new Set(['title-page', 'chapter']);

/* --------------------------------------------------------------- inline text */
/** Fountain emphasis (***bold italic***, **bold**, *italic*, _underline_) → runs [{ text, b, i, u }]. */
export function runs(text) {
  const out = [];
  const re = /(\*\*\*|\*\*|\*|_)(?=\S)([\s\S]*?\S)\1/g;
  let at = 0, m;
  const st = { b: false, i: false, u: false };
  const push = (t, s) => { if (t) out.push({ text: t.replace(/\\([*_])/g, '$1'), ...s }); };
  while ((m = re.exec(text))) {
    push(text.slice(at, m.index), st);
    const s = { ...st, ...(m[1] === '***' ? { b: true, i: true } : m[1] === '**' ? { b: true } : m[1] === '*' ? { i: true } : { u: true }) };
    for (const r of runs(m[2])) out.push({ ...r, b: r.b || s.b, i: r.i || s.i, u: r.u || s.u });
    at = m.index + m[0].length;
  }
  push(text.slice(at), st);
  return out.length ? out : [{ text: '', ...st }];
}
const plain = (text) => runs(text).map((r) => r.text).join('');

/* -------------------------------------------------------------- Final Draft */
const FDX_TYPE = { scene: 'Scene Heading', action: 'Action', character: 'Character', paren: 'Parenthetical', dialogue: 'Dialogue', transition: 'Transition', shot: 'Shot', general: 'General', lyrics: 'Lyrics', centered: 'Action', act: 'New Act', endact: 'End of Act' };
const FROM_FDX = { 'Scene Heading': 'scene', Action: 'action', Character: 'character', Parenthetical: 'paren', Dialogue: 'dialogue', Transition: 'transition', Shot: 'shot', General: 'general', Lyrics: 'lyrics', 'New Act': 'act', 'End of Act': 'endact', 'Cast List': 'general' };
const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fdxText = (text, caps) => runs(caps ? String(text).toUpperCase() : String(text)).map((r) => {
  const style = [r.b && 'Bold', r.i && 'Italic', r.u && 'Underline'].filter(Boolean).join('+');
  return `<Text${style ? ` Style="${style}"` : ''}>${xml(r.text)}</Text>`;
}).join('');

/** Elements (and the title page) → a Final Draft document (.fdx). */
export function toFdx(elements, meta = {}) {
  const paras = [];
  let breakNext = false;
  const para = (e) => {
    const type = FDX_TYPE[e.t] || 'Action';
    const attrs = [`Type="${type}"`, ...(e.t === 'centered' ? ['Alignment="Center"'] : []), ...(breakNext ? ['StartsNewPage="Yes"'] : [])];
    breakNext = false;
    const text = e.t === 'paren' ? `(${String(e.text).replace(/^\(|\)$/g, '')})` : e.text;
    return `    <Paragraph ${attrs.join(' ')}>${fdxText(text, elementById(e.t).caps)}</Paragraph>`;
  };
  for (let i = 0; i < elements.length; i++) {
    const e = elements[i];
    if (e.t === 'pagebreak') { breakNext = true; continue; }
    if (UNPRINTED.has(e.t)) continue;
    // Dual dialogue: this speech and the one before it, side by side.
    if (e.t === 'character' && e.dual) {
      let j = paras.length - 1;
      const prev = [];
      while (j >= 0 && /Type="(Dialogue|Parenthetical)"/.test(paras[j])) prev.unshift(paras[j--]);
      if (j >= 0 && /Type="Character"/.test(paras[j])) {
        prev.unshift(paras[j]);
        paras.length = j;
        const mine = [para(e)];
        while (elements[i + 1] && ['paren', 'dialogue'].includes(elements[i + 1].t)) mine.push(para(elements[++i]));
        paras.push(`    <Paragraph>\n      <DualDialogue>\n  ${[...prev, ...mine].join('\n  ')}\n      </DualDialogue>\n    </Paragraph>`);
        continue;
      }
    }
    paras.push(para(e));
  }
  const center = (t, extra = '') => `      <Paragraph Alignment="Center"${extra}>${fdxText(t)}</Paragraph>`;
  const left = (t) => `      <Paragraph Alignment="Left">${fdxText(t)}</Paragraph>`;
  const tp = [];
  if (meta.title) {
    tp.push(...Array.from({ length: 16 }, () => center('')), center(String(meta.title).toUpperCase()), center(''), center(meta.credit || 'Written by'), center(''), center(meta.author || ''));
    if (meta.basedOn) tp.push(center(''), center(meta.basedOn));
    if (meta.contact || meta.draftDate) tp.push(...Array.from({ length: 12 }, () => center('')), ...String(meta.contact || '').split('\n').map(left), ...(meta.draftDate ? [left(meta.draftDate)] : []));
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="no" ?>
<FinalDraft DocumentType="Script" Template="No" Version="5">
  <Content>
${paras.join('\n')}
  </Content>
${tp.length ? `  <TitlePage>\n    <Content>\n${tp.join('\n')}\n    </Content>\n  </TitlePage>\n` : ''}</FinalDraft>
`;
}

/** A Final Draft document (text) → { title, elements }. `parseXml(text)` gives a DOM Document. */
export function fromFdx(text, parseXml) {
  const doc = parseXml(String(text));
  if (!doc || doc.getElementsByTagName('parsererror').length) throw new Error('This isn’t a readable Final Draft file');
  const root = doc.getElementsByTagName('FinalDraft')[0];
  if (!root) throw new Error('This isn’t a Final Draft file');
  const textOf = (p) => [...p.childNodes].filter((n) => n.nodeName === 'Text').map((t) => {
    const s = (t.getAttribute('Style') || '').split('+');
    let v = (t.textContent || '').replace(/([*_])/g, '\\$1');
    if (!v.trim()) return v;
    if (s.includes('Underline')) v = `_${v}_`;
    if (s.includes('Bold') && s.includes('Italic')) v = `***${v}***`; else if (s.includes('Bold')) v = `**${v}**`; else if (s.includes('Italic')) v = `*${v}*`;
    return v;
  }).join('');
  const elements = [];
  const content = [...root.childNodes].find((n) => n.nodeName === 'Content');
  const walk = (p, dual = false) => {
    const dd = [...p.childNodes].find((n) => n.nodeName === 'DualDialogue');
    if (dd) { let first = true; for (const q of [...dd.childNodes].filter((n) => n.nodeName === 'Paragraph')) { const t = q.getAttribute('Type'); walk(q, t === 'Character' && !first); if (t === 'Character') first = false; } return; }
    const type = FROM_FDX[p.getAttribute('Type')] || (p.getAttribute('Alignment') === 'Center' ? 'centered' : 'action');
    if (p.getAttribute('StartsNewPage') === 'Yes' && elements.length) elements.push({ t: 'pagebreak', text: '' });
    let v = textOf(p).replace(/\r/g, '').trim();
    if (type === 'paren') v = v.replace(/^\(|\)$/g, '').trim();
    if (!v && type !== 'dialogue') return;
    elements.push({ t: type === 'action' && p.getAttribute('Alignment') === 'Center' ? 'centered' : type, text: v, ...(dual ? { dual: true } : {}) });
  };
  for (const p of [...(content?.childNodes || [])].filter((n) => n.nodeName === 'Paragraph')) walk(p);
  // The title page: the first centered lines are the title, "written by" and the author.
  const title = {};
  const tpage = [...root.childNodes].find((n) => n.nodeName === 'TitlePage');
  if (tpage) {
    const lines = [...tpage.getElementsByTagName('Paragraph')].map((p) => ({ text: textOf(p).replace(/[*_]/g, '').trim(), center: p.getAttribute('Alignment') !== 'Left' })).filter((l) => l.text);
    const c = lines.filter((l) => l.center);
    // Title pages print the title in capitals; bring it back to title case.
    if (c[0]) title.title = isCaps(c[0].text) ? c[0].text.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : c[0].text;
    const by = c.findIndex((l) => /^(written|screenplay|teleplay|story)\b|^by$/i.test(l.text));
    if (by >= 0) { title.credit = c[by].text; if (c[by + 1]) title.author = c[by + 1].text; }
    let l = lines.filter((x) => !x.center).map((x) => x.text);
    // The last left line, when it reads like a draft or a date, is the draft date.
    const dd = l.length && /\bdraft\b|\b\d{4}\b|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/i.test(l[l.length - 1]) && !/@/.test(l[l.length - 1]) ? l[l.length - 1] : '';
    if (dd) { title.draftDate = dd; l = l.slice(0, -1); }
    if (l.length) title.contact = l.join('\n');
  }
  return { title, elements };
}

/* ------------------------------------------------------------------ text */
/** The script as plain text, laid out as it prints (Courier, 10 characters to the inch). */
export function toPlainText(elements, meta = {}) {
  const W = 60;
  const wrap = (s, width) => {
    const out = [];
    for (const para of String(s).split('\n')) {
      let line = '';
      for (const w of para.split(/\s+/)) {
        if (!w) continue;
        if ((line ? line.length + 1 : 0) + w.length > width && line) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w;
      }
      out.push(line);
    }
    return out;
  };
  const pad = (n) => ' '.repeat(n);
  const lines = [];
  if (meta.title) lines.push('', '', '', pad(Math.max(0, Math.floor((W - meta.title.length) / 2))) + meta.title.toUpperCase(), '', pad(Math.floor((W - (meta.credit || 'Written by').length) / 2)) + (meta.credit || 'Written by'), '', pad(Math.max(0, Math.floor((W - String(meta.author || '').length) / 2))) + (meta.author || ''), '', '', ...(meta.contact || meta.draftDate ? ['', '', ...String(meta.contact || '').split('\n').filter(Boolean), ...(meta.draftDate ? [meta.draftDate] : [])] : []), '\f');
  let prev = null;
  for (const e of elements) {
    if (UNPRINTED.has(e.t)) continue;
    if (e.t === 'pagebreak') { lines.push('\f'); prev = null; continue; }
    const t = plain(elementById(e.t).caps ? String(e.text).toUpperCase() : e.text);
    const speech = e.t === 'paren' || e.t === 'dialogue';
    if (prev && !(speech && ['character', 'paren', 'dialogue'].includes(prev))) lines.push('');
    if (e.t === 'character') lines.push(...wrap(t, 38).map((l) => pad(22) + l));
    else if (e.t === 'paren') lines.push(...wrap(`(${t.replace(/^\(|\)$/g, '')})`, 25).map((l) => pad(16) + l));
    else if (e.t === 'dialogue' || e.t === 'lyrics') lines.push(...wrap(t, 35).map((l) => pad(10) + l));
    else if (e.t === 'transition') lines.push(...wrap(t, W).map((l) => pad(W - l.length) + l));
    else if (['centered', 'act', 'endact'].includes(e.t)) lines.push(...wrap(t, W).map((l) => pad(Math.floor((W - l.length) / 2)) + l));
    else lines.push(...wrap(t, W));
    prev = e.t;
  }
  return `${lines.join('\n')}\n`;
}

/* ------------------------------------------------------------------ checks */
/**
 * Screenplay checks for the Audit: [{ id, sev: 'warn'|'info', title, detail, scene? }].
 * Format, consistency and the usual readers' red flags.
 */
export function screenplayChecks(book, contents) {
  const out = [];
  const add = (o) => out.push(o);
  const scenes = (book.sections || []).filter((s) => s.type === 'chapter' && s.enabled !== false && !s.exclude);
  const all = [];
  let n = 0;
  for (const s of scenes) {
    n++;
    const { elements } = parseFountain(contents[s.id] || '');
    const printed = elements.filter((e) => !UNPRINTED.has(e.t));
    all.push(...elements.map((e) => ({ ...e, scene: s.id, n })));
    const where = { kind: 'section', id: s.id };
    const name = `Scene ${n}`;
    if (!printed.length) { add({ id: `empty-${s.id}`, sev: 'warn', title: `${name} is empty`, detail: 'Write it, or remove it from the script.', where }); continue; }
    const head = printed.find((e) => e.t !== 'transition' && e.t !== 'act' && e.t !== 'pagebreak');
    if (head?.t !== 'scene') add({ id: `nohead-${s.id}`, sev: 'warn', title: `${name} has no scene heading`, detail: 'Each scene starts with one, such as INT. KITCHEN - NIGHT.', where });
    for (const e of printed.filter((x) => x.t === 'scene')) {
      const h = e.text.toUpperCase();
      if (!/^(INT\.?\/EXT\.?|EXT\.?\/INT\.?|INT\.|EXT\.|EST\.|I\/E\.?)\s/.test(h)) add({ id: `head-${s.id}-${h}`, sev: 'info', title: `“${clip(h)}”: no INT. or EXT.`, detail: 'Scene headings start with INT. (inside), EXT. (outside) or INT./EXT.', where });
      else if (!/\s-\s+\S/.test(h)) add({ id: `time-${s.id}-${h}`, sev: 'info', title: `“${clip(h)}”: no time of day`, detail: 'End the heading with a time, such as - DAY or - NIGHT (or - CONTINUOUS).', where });
      else { const t = h.split(/\s-\s+/).pop().trim(); if (!TIMES.includes(t) && !/^(DAY|NIGHT)\b/.test(t)) add({ id: `tod-${s.id}-${h}`, sev: 'info', title: `“${clip(h)}”: unusual time of day “${clip(t, 20)}”`, detail: `Readers expect ${TIMES.slice(0, 6).join(', ')} or CONTINUOUS.`, where }); }
    }
    if (printed.filter((e) => e.t === 'scene').length > 1) add({ id: `multi-${s.id}`, sev: 'info', title: `${name} has more than one scene heading`, detail: 'Split it so each scene is its own card (right-click it in the binder › Split into Scenes).', where });
    printed.forEach((e, i) => {
      const prev = printed[i - 1], next = printed[i + 1];
      if (e.t === 'character' && !(next && ['dialogue', 'paren'].includes(next.t))) add({ id: `cue-${s.id}-${i}`, sev: 'warn', title: `${name}: ${clip(e.text, 24)} says nothing`, detail: 'A character name is followed by what they say.', where });
      if ((e.t === 'dialogue' || e.t === 'paren') && !(prev && ['character', 'paren', 'dialogue'].includes(prev.t))) add({ id: `orph-${s.id}-${i}`, sev: 'warn', title: `${name}: ${e.t === 'paren' ? 'a parenthetical' : 'dialogue'} with no one speaking`, detail: 'Put a character name before it.', where });
      if (e.t === 'paren' && (!next || next.t !== 'dialogue')) add({ id: `parend-${s.id}-${i}`, sev: 'info', title: `${name}: a parenthetical ends a speech`, detail: 'A parenthetical goes before the words it describes; a reaction after a speech is better as action.', where });
      if (e.t === 'paren' && e.text.length > 40) add({ id: `parlen-${s.id}-${i}`, sev: 'info', title: `${name}: a long parenthetical`, detail: 'Keep them to a few words; anything longer reads better as action.', where });
      if (e.t === 'action') { const w = e.text.split(/\s+/).filter(Boolean).length; if (w > 70) add({ id: `act-${s.id}-${i}`, sev: 'info', title: `${name}: an action paragraph of ${w} words`, detail: 'Readers skim long blocks. Break it up — four lines or so at a time.', where }); }
      if (e.t === 'dialogue') { const w = e.text.split(/\s+/).filter(Boolean).length; if (w > 120) add({ id: `speech-${s.id}-${i}`, sev: 'info', title: `${name}: a ${w}-word speech`, detail: 'Long speeches stall a scene; consider cutting or breaking it with action.', where }); }
      if (e.t === 'action' && /\b(we see|we hear|camera (pans|moves|follows|pushes)|the camera)\b/i.test(e.text)) add({ id: `cam-${s.id}-${i}`, sev: 'info', title: `${name}: camera direction in the action`, detail: '“We see”, “we hear” and camera moves are usually left to the director.', where });
    });
  }
  // The whole script.
  const printed = all.filter((e) => !UNPRINTED.has(e.t));
  const pages = estimatePages(printed);
  if (scenes.length) {
    if (pages < 85 && pages >= 20) add({ id: 'short', sev: 'info', title: `About ${pages} pages — short for a feature`, detail: 'A page is about a minute on screen; features usually run 90 to 120 pages (TV hours 50–60, half-hours 25–35).' });
    if (pages > 130) add({ id: 'long', sev: 'info', title: `About ${pages} pages — long for a feature`, detail: 'Readers expect 90 to 120 pages for a feature.' });
  }
  if (printed.length && !/^FADE IN:?$/i.test(String(printed[0]?.text || '').trim())) add({ id: 'fadein', sev: 'info', title: 'The script doesn’t open with FADE IN:', detail: 'Most scripts start with FADE IN: as a transition (or over black).' });
  // Names: a speaker under two spellings, and characters who speak only once.
  const cues = new Map();
  for (const e of printed.filter((x) => x.t === 'character')) { const k = cueName(e.text); cues.set(k, (cues.get(k) || 0) + 1); }
  const names = [...cues.keys()];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const a = names[i], b = names[j];
    if (a && b && (a.replace(/[^A-Z]/g, '') === b.replace(/[^A-Z]/g, '') || (a.length > 3 && b.length > 3 && distance(a, b) === 1))) add({ id: `names-${a}-${b}`, sev: 'warn', title: `${a} and ${b} — the same character?`, detail: 'Spell each name the same way every time, or readers count two people.' });
  }
  // A speaking character should be introduced in capitals in the action, the first time we see them.
  for (const k of names) {
    if (!k || k.length < 2) continue;
    const firstCue = printed.findIndex((e) => e.t === 'character' && cueName(e.text) === k);
    const before = printed.slice(0, firstCue).filter((e) => e.t === 'action').map((e) => e.text).join('\n');
    // A voice we only hear (V.O., O.S., O.C.) at first needn't be introduced yet.
    if (/\((V\.?O\.?|O\.?S\.?|O\.?C\.?)\)/i.test(printed[firstCue].text)) continue;
    if (cues.get(k) > 2 && !new RegExp(`\\b${escRe(k)}\\b`).test(before)) add({ id: `intro-${k}`, sev: 'info', title: `${k} speaks before being introduced`, detail: 'Introduce each speaking character in the action the first time we see them, name in CAPITALS, with a word about them.' });
  }
  const tc = printed.filter((e) => e.t === 'transition' && /^CUT TO:?$/i.test(e.text)).length;
  if (tc > 8 && tc > scenes.length / 3) add({ id: 'cutto', sev: 'info', title: `CUT TO: ${tc} times`, detail: 'A new scene heading already means a cut; save transitions for when they matter.' });
  if (!String(book.title || '').trim() || /^Untitled/.test(book.title)) add({ id: 'sp-title', sev: 'warn', title: 'No title', detail: 'The title page needs one.' });
  if (!String(book.author || '').trim()) add({ id: 'sp-author', sev: 'warn', title: 'No writer’s name', detail: 'The title page shows who wrote it.' });
  if (!String(book.screenplay?.contact || '').trim()) add({ id: 'sp-contact', sev: 'info', title: 'No contact details', detail: 'Readers need to reach you: add an email or phone number (Script settings › Title Page).' });
  return out;
}
/** Pages, roughly: 55 lines a page, by each element's printed lines. */
export function estimatePages(elements) {
  let lines = 0;
  const per = { action: 60, scene: 60, general: 60, shot: 60, transition: 60, character: 38, paren: 25, dialogue: 35, lyrics: 35, centered: 60, act: 60, endact: 60 };
  let prev = null;
  for (const e of elements) {
    if (UNPRINTED.has(e.t) || e.t === 'pagebreak') continue;
    const w = per[e.t] || 60;
    const n = String(e.text || '').split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / w)), 0);
    lines += n + (prev && !(['paren', 'dialogue'].includes(e.t) && ['character', 'paren', 'dialogue'].includes(prev)) ? 1 : 0);
    prev = e.t;
  }
  return Math.max(elements.length ? 1 : 0, Math.round(lines / 55));
}
const clip = (s, n = 36) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : String(s));
const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function distance(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
