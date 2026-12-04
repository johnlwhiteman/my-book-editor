// Change the case of selected text. Every function keeps the text's length, one
// character for one, so formatting (bold, links, comments…) stays exactly in place.

const isWordChar = (c) => /[\p{L}\p{N}'’]/u.test(c);
const up = (c) => { const u = c.toUpperCase(); return u.length === 1 ? u : c; };
const low = (c) => { const l = c.toLowerCase(); return l.length === 1 ? l : c; };

export const CASES = [
  { id: 'upper', label: 'UPPERCASE' },
  { id: 'lower', label: 'lowercase' },
  { id: 'capitalize', label: 'Capitalize Each Word' },
  { id: 'sentence', label: 'Sentence case' },
];

/** Change the case of a string: 'upper', 'lower', 'capitalize' or 'sentence'. */
export function changeCase(text, mode) {
  const chars = [...String(text)];
  if (mode === 'upper') return chars.map(up).join('');
  if (mode === 'lower') return chars.map(low).join('');
  if (mode === 'capitalize') {
    let prevWord = false;
    return chars.map((c) => {
      const w = isWordChar(c);
      // An apostrophe inside a word (don’t) doesn't start a new one.
      const out = w && !prevWord && !/['’]/.test(c) ? up(c) : w ? low(c) : c;
      prevWord = w;
      return out;
    }).join('');
  }
  if (mode === 'sentence') {
    let start = true;
    return chars.map((c) => {
      if (/[.!?]/.test(c)) { start = true; return c; }
      if (/\p{L}/u.test(c)) { const out = start ? up(c) : low(c); start = false; return out; }
      if (/\p{N}/u.test(c)) start = false;
      return c;
    }).join('');
  }
  return text;
}

/** Words that end in a full stop without ending the sentence ("e.g. this", "Dr. Ames"). */
const ABBREV = new Set(['e.g', 'i.e', 'etc', 'vs', 'cf', 'mr', 'mrs', 'ms', 'dr', 'st', 'jr', 'sr', 'prof', 'no', 'vol', 'p', 'pp', 'a.m', 'p.m', 'approx', 'fig', 'ch', 'ed', 'eds', 'inc', 'ltd', 'co', 'mt', 'ft', 'lt', 'col', 'gen', 'rev']);

/**
 * Capitalize the first letter of each sentence in one paragraph, if it's lowercase. Nothing else
 * changes. A sentence starts the paragraph, or follows . ! or ? and a space (with any closing
 * brackets between, and opening ones after). Not after an ellipsis, a known abbreviation or an initial,
 * and not after a closing quote (“Why?” she asked).
 */
export function capitalizeSentences(text) {
  const chars = [...String(text)];
  let start = true; // looking for the first letter of a sentence
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (start) {
      if (/\p{L}/u.test(c)) { chars[i] = up(c); start = false; continue; }
      if (/[\p{N}]/u.test(c)) { start = false; continue; } // "3 apples" — leave it
      continue; // spaces, opening quotes and brackets come before the first letter
    }
    if (c === '.' || c === '!' || c === '?') {
      // An ellipsis ("...") or a decimal point isn't the end of a sentence.
      if (c === '.' && (chars[i - 1] === '.' || chars[i + 1] === '.')) continue;
      let j = i + 1;
      // Dialogue: “Why?” she asked — a closing quote after the stop may be followed by the rest of
      // the sentence, so it's left alone.
      if (/[\p{Pf}"'’”]/u.test(chars[j] || '')) continue;
      while (j < chars.length && /[\p{Pe})\]]/u.test(chars[j])) j++;
      if (j < chars.length && !/\s/u.test(chars[j])) continue; // "3.5", "e.g.x", "www.site"
      if (c === '.') {
        let k = i - 1;
        while (k >= 0 && /[\p{L}.]/u.test(chars[k])) k--;
        const word = chars.slice(k + 1, i).join('').toLowerCase();
        if (ABBREV.has(word) || /^\p{L}$/u.test(word)) continue; // "Dr.", "e.g.", an initial like "J."
      }
      start = true;
    } else if (c === '…') continue;
  }
  return chars.join('');
}
