// Creates a silly test journal, "I Was Promised Biscuits", an office diary that uses nearly every
// journal feature: dated entries with subtitles ("Today at work") and titled sub-entries ("Lunch",
// "After work"), on ruled, graph, plain and engineering paper (4, 5 and 10 squares to the inch),
// editable engineering drawings, equations (a system of three equations, a matrix, an integral),
// tables, checklists, a quotation, code and footnotes.
//
// Usage: node scripts/make-test-journal.mjs [targetDir]
// Default target: local/books/I Was Promised Biscuits (local/ is never committed).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { journalBook } from '../src/shared/journal.js';
import { joinScenes } from '../src/shared/scenes.js';
import { serializeBook } from '../src/main/bookstore.js';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dir = process.argv[2] || join(root, 'local', 'books', 'I Was Promised Biscuits');

/* ---------------------------------------------------------------- drawings */
// Drawings are saved the way the app's drawing editor saves them: the strokes as JSON (so
// Edit Drawing opens them) and a transparent PNG of the same strokes for the page.
function pngRGBA(w, h, buf) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; buf.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** The strokes as line segments (and fill shapes), as the drawing editor draws them. */
function strokeParts(s) {
  const p = s.points;
  const segs = [];
  const poly = (pts, closed = false) => { for (let i = 1; i < pts.length; i++) segs.push([...pts[i - 1], ...pts[i]]); if (closed) segs.push([...pts.at(-1), ...pts[0]]); };
  let fill = null;
  if (s.tool === 'rect') {
    const [a, b] = [p[0], p.at(-1)];
    const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
    poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true);
    if (s.fill) fill = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  } else if (s.tool === 'ellipse') {
    const [a, b] = [p[0], p.at(-1)];
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, rx = Math.abs(b[0] - a[0]) / 2, ry = Math.abs(b[1] - a[1]) / 2;
    poly(Array.from({ length: 72 }, (_, i) => [cx + rx * Math.cos((i / 72) * Math.PI * 2), cy + ry * Math.sin((i / 72) * Math.PI * 2)]), true);
    if (s.fill) fill = (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  } else if (s.tool === 'line' || s.tool === 'arrow') {
    const [a, b] = [p[0], p.at(-1)];
    segs.push([...a, ...b]);
    if (s.tool === 'arrow') {
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const L = Math.max(12, s.width * 4);
      for (const d of [-0.45, 0.45]) segs.push([...b, b[0] - L * Math.cos(ang + d), b[1] - L * Math.sin(ang + d)]);
    }
  } else poly(p);
  return { segs, fill };
}
function rasterize(data) {
  const { width: W, height: H } = data;
  const buf = Buffer.alloc(W * H * 4);
  for (const s of data.strokes) {
    const { segs, fill } = strokeParts(s);
    const r = s.width / 2;
    const cov = new Float32Array(W * H);
    let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
    for (const [x1, y1, x2, y2] of segs) {
      const minX = Math.max(0, Math.floor(Math.min(x1, x2) - r - 1)), maxX = Math.min(W - 1, Math.ceil(Math.max(x1, x2) + r + 1));
      const minY = Math.max(0, Math.floor(Math.min(y1, y2) - r - 1)), maxY = Math.min(H - 1, Math.ceil(Math.max(y1, y2) + r + 1));
      bx0 = Math.min(bx0, minX); by0 = Math.min(by0, minY); bx1 = Math.max(bx1, maxX); by1 = Math.max(by1, maxY);
      const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const t = Math.max(0, Math.min(1, ((x + 0.5 - x1) * dx + (y + 0.5 - y1) * dy) / len2));
          const d = Math.hypot(x + 0.5 - (x1 + t * dx), y + 0.5 - (y1 + t * dy));
          const c = Math.max(0, Math.min(1, r + 0.5 - d));
          if (c > cov[y * W + x]) cov[y * W + x] = c;
        }
      }
    }
    if (fill) for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) if (fill(x + 0.5, y + 0.5)) cov[y * W + x] = Math.max(cov[y * W + x], 0.25);
    const [cr, cg, cb] = hex(s.color);
    const op = s.opacity ?? 1;
    for (let y = by0; y <= by1; y++) {
      for (let x = bx0; x <= bx1; x++) {
        const a = cov[y * W + x] * op;
        if (!a) continue;
        const o = (y * W + x) * 4;
        const da = buf[o + 3] / 255, oa = a + da * (1 - a);
        for (const [k, v] of [[0, cr], [1, cg], [2, cb]]) buf[o + k] = Math.round((v * a + buf[o + k] * da * (1 - a)) / oa);
        buf[o + 3] = Math.round(oa * 255);
      }
    }
  }
  return pngRGBA(W, H, buf);
}
const drawings = {};
const INK = '#1f2a44', RED = '#c0392b', BLUE = '#2e6fd8', BROWN = '#8a5a2b';
const st = (tool, points, { color = INK, width = 5, fill = false } = {}) => ({ tool, color, width, opacity: 1, fill, points });
const curve = (f, a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));
/** Saves a drawing; returns the Markdown for it. */
function drawing(name, alt, strokes, width = 80) {
  const data = { kind: 'mybookeditor-drawing', version: 1, width: 1200, height: 800, background: 'transparent', strokes };
  drawings[`assets/${name}.json`] = JSON.stringify(data);
  drawings[`assets/${name}.png`] = rasterize(data);
  return `![${alt}](assets/${name}.png){width=${width}% drawing=assets/${name}.json}`;
}

// Desk Fort, Mark III: plan view.
const fort = drawing('drawing-desk-fort', 'Desk Fort Mark III, plan view', [
  st('ellipse', [[70, 60], [1130, 740]], { color: BLUE, width: 4 }), // the "moat" (pot plants)
  st('line', [[180, 160], [1020, 160]], { color: BROWN, width: 14 }), // filing cabinets, north
  st('line', [[180, 160], [180, 640]], { color: BROWN, width: 14 }), // west
  st('line', [[1020, 160], [1020, 640]], { color: BROWN, width: 14 }), // east
  st('line', [[180, 640], [520, 640]], { color: BROWN, width: 14 }), // south, with the door gap
  st('line', [[700, 640], [1020, 640]], { color: BROWN, width: 14 }),
  st('arrow', [[610, 780], [610, 600]], { color: RED, width: 5 }), // the way in
  st('rect', [[420, 220], [780, 300]], { width: 6, fill: true }), // desk
  st('rect', [[540, 230], [660, 260]], { color: BLUE, width: 5, fill: true }), // monitor
  st('ellipse', [[545, 360], [655, 470]], { width: 6, fill: true }), // chair
  st('ellipse', [[860, 200], [960, 300]], { color: RED, width: 6, fill: true }), // biscuit tin
  st('ellipse', [[720, 330], [760, 370]], { color: BROWN, width: 5 }), // mug
  st('arrow', [[1180, 420], [1040, 420]], { color: RED, width: 4 }), // Derek's line of sight, blocked
  st('line', [[1150, 380], [1190, 460]], { color: RED, width: 4 }), st('line', [[1190, 380], [1150, 460]], { color: RED, width: 4 }),
]);

// A Better Stapler: side elevation.
const zig = (x0, x1, y0, y1, n) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, i % 2 ? y0 : y1]);
const stapler = drawing('drawing-better-stapler', 'A better stapler, side elevation', [
  st('rect', [[200, 560], [960, 610]], { width: 7, fill: true }), // base
  st('ellipse', [[205, 520], [255, 570]], { width: 6, fill: true }), // hinge
  st('pen', [[230, 520], [600, 470], [950, 440], [965, 470]], { width: 12 }), // top arm
  st('rect', [[270, 500], [900, 530]], { color: BLUE, width: 5, fill: true }), // magazine
  st('rect', [[880, 545], [950, 560]], { width: 5, fill: true }), // anvil
  st('pen', zig(300, 420, 535, 560, 8), { color: '#555555', width: 4 }), // spring
  st('arrow', [[925, 300], [925, 420]], { color: RED, width: 5 }), // press here
  st('pen', curve((t) => [700 + 140 * Math.cos(t), 690 + 50 * Math.sin(t)], Math.PI, Math.PI * 2.7), { color: RED, width: 4 }), // where jams go to think
  st('arrow', [[150, 720], [200, 720]], { color: BLUE, width: 3 }), st('arrow', [[1010, 720], [960, 720]], { color: BLUE, width: 3 }),
  st('line', [[200, 690], [200, 750]], { color: BLUE, width: 3 }), st('line', [[960, 690], [960, 750]], { color: BLUE, width: 3 }),
]);

// The Biscuit Tin Alarm.
const alarm = drawing('drawing-biscuit-alarm', 'The biscuit tin alarm, front view', [
  st('ellipse', [[380, 540], [780, 620]], { color: RED, width: 6 }), // tin, bottom
  st('line', [[380, 380], [380, 580]], { color: RED, width: 6 }), st('line', [[780, 380], [780, 580]], { color: RED, width: 6 }),
  st('ellipse', [[380, 340], [780, 420]], { color: RED, width: 6, fill: true }), // tin, rim
  st('ellipse', [[410, 170], [810, 250]], { color: RED, width: 6, fill: true }), // lid, lifted
  st('arrow', [[600, 330], [600, 260]], { width: 4 }),
  st('pen', [[810, 210], [960, 130], [1030, 260]], { width: 3 }), // string
  st('pen', [[980, 260], [990, 330], [960, 390], [1100, 390], [1070, 330], [1080, 260], [1030, 250], [980, 260]], { color: BROWN, width: 6 }), // bell
  st('ellipse', [[1015, 395], [1045, 425]], { color: BROWN, width: 5, fill: true }), // clapper
  st('line', [[1120, 300], [1170, 270]], { color: RED, width: 4 }), st('line', [[1125, 340], [1185, 340]], { color: RED, width: 4 }), st('line', [[1120, 380], [1170, 410]], { color: RED, width: 4 }),
  st('ellipse', [[500, 450], [560, 510]], { color: BROWN, width: 4, fill: true }), st('ellipse', [[600, 460], [660, 520]], { color: BROWN, width: 4, fill: true }), // biscuits (two)
], 70);

/* ----------------------------------------------------------------- journal */
const book = journalBook({ title: 'I Was Promised Biscuits', subtitle: 'An Office Diary', author: 'Gordon Pike' });
book.uuid = '9e4b1c27-6a3d-4f58-b0c2-5d8e7a1f3b64';
book.notebook = { binding: 'spiral', theme: 'blue', orientation: 'portrait', paper: 'ruled', fontPt: 13, font: 'patrick-hand' };
book.journalPaper = { paper: 'ruled' };
book.description = 'One office, one empty biscuit tin, and a man with a stapler and a great deal of mathematics.';
const contents = {};
book.sections = book.sections.filter((s) => s.type !== 'chapter');
for (const s of book.sections) s.id = `${s.type.replace(/[^a-z]/g, '').slice(0, 4)}-gp${s.type.replace(/[^a-z]/g, '').slice(0, 12)}`;

const entry = (id, title, subtitle, paper, text, subs) => {
  const s = { id: `cha-${id}`, type: 'chapter', enabled: true, title, paper, ...(subtitle ? { subtitle } : {}) };
  if (subs) {
    s.scenes = [{ id: `sce-${id}0`, title: '' }, ...subs.map(([t], i) => ({ id: `sce-${id}${i + 1}`, title: t }))];
    contents[s.scenes[0].id] = text;
    subs.forEach(([, body], i) => { contents[s.scenes[i + 1].id] = body; });
    contents[s.id] = joinScenes(s.scenes, contents, { headings: true });
  } else contents[s.id] = text;
  book.sections.push(s);
};

entry('oct05', '2026/10/05', 'Today at work', 'ruled',
  'Dr. Okafor says I should keep a journal “to process my feelings about the biscuits.” I said I don’t have feelings about the biscuits. I have *evidence* about the biscuits. She said that was exactly the kind of thing to write down.\n\nSo. The tin in the kitchen was full on Friday at 4:55 pm. It was empty on Monday at 8:58 am. Nobody works weekends except Derek, and Derek says he “doesn’t really eat biscuits,” which is the sort of thing a man says with crumbs in his beard.\n\nTo do today:\n\n☑ Restock the A4 (white, 80 gsm, not the cheap stuff)\n\n☑ Count the biscuits (0)\n\n☐ Find out who took the biscuits\n\n☐ Process my feelings about the biscuits',
  [['Lunch', 'Queued nineteen minutes for the microwave. Linda heated fish. Again. The kitchen will smell of it until Thursday, which is also when it smelled of it last week.'],
   ['After work', 'Told my cat, Kevin, about the biscuits. He looked at me the way Derek does. I am starting to see a pattern.']]);

entry('oct06', 'The Microwave Problem', 'Queueing theory, applied to soup', 'graph',
  'One microwave, a lot of soup. People arrive at about $\\lambda = 0.4$ a minute, and the microwave serves $\\mu = 0.5$ a minute (Linda’s fish counts double). The average time in the queue is\n\n$$W = \\frac{1}{\\mu - \\lambda} = \\frac{1}{0.5 - 0.4} = 10\\ \\text{minutes}$$\n\nwhich does not explain the nineteen minutes, until you add Derek, who stands in front of it “just checking something on his phone.” With Derek:\n\n$$W_{\\text{Derek}} = W + \\int_{0}^{\\infty} \\text{Derek}(t)\\, dt$$\n\nThe integral does not converge. Neither does Derek.',
  [['1', 'Proposal for facilities: a second microwave. Cost £60. Saving: $9 \\times 40$ people $\\times\\ 220$ days of waiting, which comes to about **fifty-five days of human life** a year. Facilities said they’d “look into it.”']]);

entry('oct08', '2026/10/08', 'The coffee fund, an investigation', 'graph',
  'Somebody is under-paying into the coffee fund. From three weeks of receipts, with coffee $c$, tea $t$ and biscuits $b$ in pounds a week:\n\n$$\\begin{cases} 2c + t + b = 21.40 \\\\ c + 2t + b = 18.90 \\\\ c + t + 3b = 18.80 \\end{cases}$$\n\nSo $c = 7.20$, $t = 4.70$ and $b = 2.30$. The tin should hold £14.20 a week. It holds £11.90.\n\n| Who | Pays for | Should pay | Actually pays |\n| --- | --- | ---: | ---: |\n| Me | Tea | £4.70 | £4.70 |\n| Linda | Coffee | £7.20 | £7.20 |\n| Derek | Biscuits | £2.30 | £0.00 (“I don’t really eat biscuits”) |\n| *Missing* | | | **£2.30** |',
  [['Showing my working', 'The same three equations as a matrix, because Facilities only reads things that look official:\n\n$$\\begin{pmatrix} 2 & 1 & 1 \\\\ 1 & 2 & 1 \\\\ 1 & 1 & 3 \\end{pmatrix} \\begin{pmatrix} c \\\\ t \\\\ b \\end{pmatrix} = \\begin{pmatrix} 21.40 \\\\ 18.90 \\\\ 18.80 \\end{pmatrix}$$'],
   ['What Derek said', '“That’s not even real maths, it has brackets.”']]);

entry('oct10', 'Desk Fort, Mark III', 'Engineering drawing, plan view', 'eng5',
  `Five squares to the inch, one square to a foot. The filing cabinets on three sides keep the draught out and Derek’s line of sight off my biscuits (the new, private ones).\n\n${fort}\n\n- Cabinets: four, two-drawer, borrowed from Accounts “for a week”\n- Door: 3 ft, south side, facing the window, which is the only thing in this office I trust\n- Moat: six pot plants, two of them real\n- Biscuit tin: north-east corner, behind the monitor[^tin]\n\n[^tin]: The tin is a decoy. The real biscuits are in a box labelled “2019 Expense Reports.” Nobody has opened that box since 2019.`);

entry('oct14', '2026/10/14', 'Today at work', 'ruled',
  'Fire drill. Here is the memo that came round afterwards, in full, so that future historians understand what I was dealing with:\n\n> Thank you all for taking part in this morning’s fire drill. A reminder that the assembly point is the car park, not the café across the road, and that “bringing your biscuits” is not part of the evacuation procedure.\n\nI would like it noted that I was the only person who brought the fire safety leaflet.',
  [['Morning', 'Stapler jammed four times before ten. I have started a design for a better one. Engineering is the only revenge available to me.'],
   ['The fire drill', 'Stood in the car park for twenty minutes. Derek ate a biscuit. I SAW him. He said it was a “cracker.” It had chocolate on it.'],
   ['Evening', 'Kevin knocked my mug off the table and looked at me as if I should have seen that coming. In fairness, I should have.']]);

entry('oct17', 'A Better Stapler', 'Patent pending (not really)', 'eng10',
  `Ten squares to the inch, drawn full size. The jam happens because the spring pushes the staples forward faster than the anvil can fold them, so they go to the little loop in red, where jams go to think.\n\n${stapler}\n\n| Version | Change | Jams per 100 staples |\n| --- | --- | ---: |\n| Office stapler | None (bought in 1997) | 11 |\n| Mark I | Spring loosened | 6 |\n| Mark II | Spring loosened, magazine polished | 2 |\n| Mark III | Not lent to Derek | **0** |`);

entry('oct24', 'The Biscuit Tin Alarm', 'Drawing four, and the program for it', 'eng4',
  `Four squares to the inch. Lift the lid and the string pulls the bell. Simple, elegant, and audible from Accounts.\n\n${alarm}\n\nThe second version has a small computer in it, which runs this:\n\n\`\`\`python\ndef lid_opened(person):\n    if person == "Gordon":\n        return "carry on"\n    if person == "Derek":\n        ring_bell(times=50)\n        email_everyone(subject="BISCUIT INCIDENT")\n    else:\n        ring_bell(times=1)  # a warning\n\`\`\`\n\nIt worked first time. It rang fifty times at 8:47 this morning.[^ring]\n\n[^ring]: Derek says he was “checking the tin was still there.” The whole office now knows that it is.`);

entry('oct31', '2026/10/31', 'Annual review', 'plain',
  'Annual review with my manager, Mrs. Hargreaves. Things I learned this month:\n\n1. The mathematics was right every time.\n2. A stapler, properly loved, does not jam.\n3. A fort is only as strong as its pot plants.\n4. Everyone, eventually, is Derek.',
  [['What she said', '“Gordon, the biscuit situation is not part of your job description.”'],
   ['What I heard', '“Gordon, you have been promoted to Head of Biscuits.”'],
   ['What I wrote down', 'Biscuits restored. Fund balanced. Derek pays £2.30 a week, plus three weeks of arrears (£6.90), plus a packet of chocolate digestives “as a gesture.” Dr. Okafor says this counts as processing my feelings.']]);

/* -------------------------------------------------------------------- write */
mkdirSync(join(dir, 'chapters'), { recursive: true });
mkdirSync(join(dir, 'assets'), { recursive: true });
writeFileSync(join(dir, 'book.yaml'), serializeBook(book));
for (const [id, text] of Object.entries(contents)) writeFileSync(join(dir, 'chapters', `${id}.md`), text);
for (const s of book.sections) if (!(s.id in contents)) writeFileSync(join(dir, 'chapters', `${s.id}.md`), '');
for (const [rel, data] of Object.entries(drawings)) writeFileSync(join(dir, rel), data);
console.log('Test journal written to', dir);
