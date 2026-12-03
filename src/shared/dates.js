// Today's date, written the way you like it: Insert › Today's Date (⇧⌘D) in the editor,
// and the calendar button beside a chapter's title. The pattern is set in Settings › Date.
//
// Pattern tokens (the same letters most apps use):
//   dddd Wednesday   ddd Wed     MMMM December   MMM Dec   MM 12   M 12
//   DD 02            D 2         Do 2nd          YYYY 2026 YY 26
//   HH 14 (24-hour)  H 14        hh 02 (12-hour) h 2       mm 05   ss 09   A PM
// Anything else is kept as typed. Put words in [square brackets] so their letters
// aren't read as tokens: "dddd [at] h:mm A" → "Wednesday at 2:05 PM".

export const DEFAULT_DATE_FORMAT = 'YYYY/MM/DD';

/** Ready-made patterns for Settings (the last choice there is Custom). */
export const DATE_FORMATS = [
  'YYYY/MM/DD',
  'dddd, MMMM D, YYYY',
  'MMMM D, YYYY',
  'ddd, MMM D, YYYY',
  'dddd, D MMMM YYYY',
  'D MMMM YYYY',
  'YYYY-MM-DD',
  'MM/DD/YYYY',
  'DD/MM/YYYY',
  'dddd, MMMM D, YYYY [at] h:mm A',
  'YYYY-MM-DD HH:mm',
];

const TOKENS = /\[([^\]]*)\]|dddd|ddd|MMMM|MMM|MM|M|Do|DD|D|YYYY|YY|HH|H|hh|h|mm|ss|A/g;
const pad = (n) => String(n).padStart(2, '0');
const ordinal = (n) => {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;
};

/** A safe pattern: one line, not too long; anything else gives the default. */
export function cleanDateFormat(p) {
  if (typeof p !== 'string') return DEFAULT_DATE_FORMAT;
  const s = p.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 80);
  return s || DEFAULT_DATE_FORMAT;
}

/**
 * Format a date with a pattern. Day and month names are in `locale` (the book's language),
 * falling back to English if that language isn't known.
 */
export function formatDate(date = new Date(), pattern = DEFAULT_DATE_FORMAT, locale = 'en-US') {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  let loc = 'en-US';
  try { if (locale && Intl.DateTimeFormat.supportedLocalesOf([locale]).length) loc = locale; } catch { /* keep English */ }
  const name = (opts) => new Intl.DateTimeFormat(loc, opts).format(d);
  const h24 = d.getHours();
  const h12 = h24 % 12 || 12;
  return cleanDateFormat(pattern).replace(TOKENS, (tok, literal) => {
    if (literal !== undefined) return literal;
    switch (tok) {
      case 'dddd': return name({ weekday: 'long' });
      case 'ddd': return name({ weekday: 'short' });
      case 'MMMM': return name({ month: 'long' });
      case 'MMM': return name({ month: 'short' });
      case 'MM': return pad(d.getMonth() + 1);
      case 'M': return String(d.getMonth() + 1);
      case 'Do': return ordinal(d.getDate());
      case 'DD': return pad(d.getDate());
      case 'D': return String(d.getDate());
      case 'YYYY': return String(d.getFullYear());
      case 'YY': return pad(d.getFullYear() % 100);
      case 'HH': return pad(h24);
      case 'H': return String(h24);
      case 'hh': return pad(h12);
      case 'h': return String(h12);
      case 'mm': return pad(d.getMinutes());
      case 'ss': return pad(d.getSeconds());
      case 'A': return h24 < 12 ? 'AM' : 'PM';
      default: return tok;
    }
  });
}
