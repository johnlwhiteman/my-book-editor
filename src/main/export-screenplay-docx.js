// A screenplay as a Word document (.docx): Letter pages, Courier Prime 12 pt (Courier New where it
// isn't installed), every element at its industry indent, page numbers at the top right from page 2,
// and a title page.
import { Document, Packer, Paragraph, TextRun, AlignmentType, Header, PageNumber, Table, TableRow, TableCell, WidthType, BorderStyle } from 'docx';
import { runs, UNPRINTED, elementById } from '../shared/screenplay.js';

const IN = 1440; // twips to the inch
const FONT = 'Courier Prime';
const SIZE = 24; // half-points: 12 pt
// Indents from the left margin (1.5 in), and right indents, in inches.
const LAYOUT = {
  scene: [0, 0], action: [0, 0], general: [0, 0], shot: [0, 0],
  character: [2.2, 0], paren: [1.6, 2.4], dialogue: [1.0, 1.5], lyrics: [1.0, 1.5],
  transition: [4.0, 0], centered: [0, 0], act: [0, 0], endact: [0, 0],
};
const text = (s, caps, extra = {}) => runs(caps ? String(s).toUpperCase() : String(s)).flatMap((r) => String(r.text).split('\n').map((line, i) => new TextRun({ text: line, break: i ? 1 : 0, bold: r.b || extra.bold, italics: r.i || extra.italics, underline: r.u || extra.underline ? {} : undefined, font: FONT, size: SIZE })));

function para(e, { gap, pageBreak }) {
  const [l, r] = LAYOUT[e.t] || [0, 0];
  const align = e.t === 'transition' ? AlignmentType.RIGHT : ['centered', 'act', 'endact'].includes(e.t) ? AlignmentType.CENTER : AlignmentType.LEFT;
  const t = e.t === 'paren' ? `(${String(e.text).replace(/^\(|\)$/g, '')})` : e.text;
  return new Paragraph({
    children: text(t, elementById(e.t).caps, { italics: e.t === 'lyrics', underline: e.t === 'act' }),
    alignment: align,
    indent: { left: Math.round(l * IN), right: Math.round(r * IN), ...(e.t === 'paren' ? { hanging: 144 } : {}) },
    spacing: { before: gap ? 240 : 0, after: 0, line: 240 },
    keepNext: ['scene', 'character', 'paren', 'shot', 'act'].includes(e.t),
    keepLines: true,
    pageBreakBefore: !!pageBreak,
  });
}

/** elements: [{ t, text, dual }]; meta: { title, author, credit, contact, draftDate, basedOn }. */
export async function buildScreenplayDocx({ elements, meta = {} }) {
  const body = [];
  let prev = null, pageBreak = false;
  const list = (elements || []).filter((e) => !UNPRINTED.has(e.t));
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.t === 'pagebreak') { pageBreak = true; prev = null; continue; }
    // Dual dialogue: two speeches side by side, in a borderless table.
    if (e.t === 'character' && list.slice(i + 1).some((x, k) => x.t === 'character' && x.dual && list.slice(i + 1, i + 1 + k).every((y) => ['paren', 'dialogue'].includes(y.t)))) {
      const left = [e];
      while (list[i + 1] && ['paren', 'dialogue'].includes(list[i + 1].t)) left.push(list[++i]);
      const right = [list[++i]];
      while (list[i + 1] && ['paren', 'dialogue'].includes(list[i + 1].t)) right.push(list[++i]);
      const cell = (sp) => new TableCell({ width: { size: 3 * IN, type: WidthType.DXA }, borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
        children: sp.map((x) => new Paragraph({ children: text(x.t === 'paren' ? `(${x.text})` : x.text, x.t === 'character'), alignment: x.t === 'character' ? AlignmentType.CENTER : AlignmentType.LEFT, spacing: { before: 0, after: 0 } })) });
      if (prev) body.push(new Paragraph({ children: [], spacing: { before: 0, after: 0 } }));
      body.push(new Table({ rows: [new TableRow({ children: [cell(left), cell(right)] })], width: { size: 6 * IN, type: WidthType.DXA }, borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } } }));
      prev = 'dialogue';
      continue;
    }
    const speech = ['paren', 'dialogue'].includes(e.t) && ['character', 'paren', 'dialogue'].includes(prev);
    body.push(para(e, { gap: !!prev && !speech, pageBreak }));
    pageBreak = false;
    prev = e.t;
  }
  const center = (s, extra = {}) => new Paragraph({ children: text(s, false, extra), alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 } });
  const blank = () => new Paragraph({ children: [], spacing: { before: 0, after: 0 } });
  const title = [...Array.from({ length: 18 }, blank), center(String(meta.title || 'Untitled').toUpperCase()), blank(), center(meta.credit || 'Written by'), blank(), center(meta.author || ''),
    ...(meta.basedOn ? [blank(), center(meta.basedOn)] : []), ...Array.from({ length: 16 }, blank),
    ...String(meta.contact || '').split('\n').filter(Boolean).map((l) => new Paragraph({ children: text(l), spacing: { before: 0, after: 0 } })),
    ...(meta.draftDate ? [new Paragraph({ children: text(meta.draftDate), alignment: AlignmentType.RIGHT, spacing: { before: 0, after: 0 } })] : [])];
  const page = { size: { width: 8.5 * IN, height: 11 * IN }, margin: { top: IN, bottom: IN, left: 1.5 * IN, right: IN, header: 0.5 * IN } };
  const doc = new Document({
    creator: meta.author || '', title: meta.title || '',
    styles: { default: { document: { run: { font: FONT, size: SIZE } } } },
    sections: [
      { properties: { page }, children: title },
      { properties: { page, titlePage: true, pageNumbers: { start: 1 } },
        headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT, '.'], font: FONT, size: SIZE })] })] }), first: new Header({ children: [blank()] }) },
        children: body.length ? body : [blank()] },
    ],
  });
  return Packer.toBuffer(doc);
}
