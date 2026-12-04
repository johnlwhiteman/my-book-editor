// Flowcharts and diagrams drawn by hand, in the spirit of draw.io: a library of shapes (general,
// flowchart, arrows and people), colors and line styles, straight, elbow or curved connectors with
// arrowheads and labels. Saved as assets/flowchart-N.json ({ kind, nodes, edges }) beside a PNG of it.
import { h, icon, toast } from './ui.js';
import { svgToPng } from './diagram-util.js';

const GRID = 10;
const snap = (v) => Math.round(v / GRID) * GRID;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f1 = (n) => (+n).toFixed(1);

/* ------------------------------------------------------------------ shapes */
// Each shape draws itself in a box (x, y, w, h). `edge` says how arrows meet it.
const P = (pts) => `M${pts.map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L')}Z`;
const SHAPES = {
  rect: { label: 'Rectangle', w: 140, h: 70, d: (x, y, w, hh) => P([[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]]) },
  rounded: { label: 'Rounded rectangle', w: 140, h: 70, d: (x, y, w, hh) => { const r = Math.min(12, hh / 3, w / 3); return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + hh - r}Q${x + w} ${y + hh} ${x + w - r} ${y + hh}H${x + r}Q${x} ${y + hh} ${x} ${y + hh - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`; } },
  ellipse: { label: 'Ellipse', w: 140, h: 80, edge: 'ellipse', d: (x, y, w, hh) => `M${x} ${y + hh / 2}A${w / 2} ${hh / 2} 0 1 0 ${x + w} ${y + hh / 2}A${w / 2} ${hh / 2} 0 1 0 ${x} ${y + hh / 2}Z` },
  circle: { label: 'Circle', w: 90, h: 90, edge: 'ellipse', d: (x, y, w, hh) => SHAPES.ellipse.d(x, y, w, hh) },
  diamond: { label: 'Diamond', w: 130, h: 90, edge: 'diamond', d: (x, y, w, hh) => P([[x + w / 2, y], [x + w, y + hh / 2], [x + w / 2, y + hh], [x, y + hh / 2]]) },
  triangle: { label: 'Triangle', w: 110, h: 90, d: (x, y, w, hh) => P([[x + w / 2, y], [x + w, y + hh], [x, y + hh]]) },
  hexagon: { label: 'Hexagon', w: 140, h: 76, d: (x, y, w, hh) => { const k = Math.min(w / 4, 24); return P([[x + k, y], [x + w - k, y], [x + w, y + hh / 2], [x + w - k, y + hh], [x + k, y + hh], [x, y + hh / 2]]); } },
  parallelogram: { label: 'Parallelogram', w: 150, h: 70, d: (x, y, w, hh) => { const k = Math.min(w / 5, 24); return P([[x + k, y], [x + w, y], [x + w - k, y + hh], [x, y + hh]]); } },
  trapezoid: { label: 'Trapezoid', w: 150, h: 70, d: (x, y, w, hh) => { const k = Math.min(w / 5, 24); return P([[x + k, y], [x + w - k, y], [x + w, y + hh], [x, y + hh]]); } },
  star: { label: 'Star', w: 100, h: 96, edge: 'ellipse', d: (x, y, w, hh) => P(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.42 : 1; return [x + w / 2 + (Math.cos(a) * r * w) / 2, y + hh / 2 + (Math.sin(a) * r * hh) / 2 + hh * 0.04]; })) },
  cloud: { label: 'Cloud', w: 150, h: 90, edge: 'ellipse', d: (x, y, w, hh) => `M${f1(x + w * 0.25)} ${f1(y + hh * 0.85)}C${f1(x - w * 0.05)} ${f1(y + hh * 0.85)} ${f1(x - w * 0.02)} ${f1(y + hh * 0.42)} ${f1(x + w * 0.2)} ${f1(y + hh * 0.42)}C${f1(x + w * 0.18)} ${f1(y + hh * 0.05)} ${f1(x + w * 0.55)} ${f1(y - hh * 0.02)} ${f1(x + w * 0.6)} ${f1(y + hh * 0.25)}C${f1(x + w * 0.72)} ${f1(y + hh * 0.08)} ${f1(x + w * 0.95)} ${f1(y + hh * 0.2)} ${f1(x + w * 0.85)} ${f1(y + hh * 0.45)}C${f1(x + w * 1.05)} ${f1(y + hh * 0.5)} ${f1(x + w * 1.02)} ${f1(y + hh * 0.88)} ${f1(x + w * 0.78)} ${f1(y + hh * 0.85)}Z` },
  cylinder: { label: 'Cylinder', w: 110, h: 100, d: (x, y, w, hh) => { const e = Math.min(14, hh / 5); return `M${x} ${y + e}A${w / 2} ${e} 0 0 1 ${x + w} ${y + e}V${y + hh - e}A${w / 2} ${e} 0 0 1 ${x} ${y + hh - e}Z M${x} ${y + e}A${w / 2} ${e} 0 0 0 ${x + w} ${y + e}`; } },
  document: { label: 'Document', w: 140, h: 80, d: (x, y, w, hh) => `M${x} ${y}H${x + w}V${f1(y + hh * 0.82)}Q${f1(x + w * 0.75)} ${f1(y + hh * 0.66)} ${f1(x + w / 2)} ${f1(y + hh * 0.82)}T${x} ${f1(y + hh * 0.82)}Z` },
  note: { label: 'Note', w: 140, h: 80, d: (x, y, w, hh) => `M${x} ${y}H${x + w - 16}L${x + w} ${y + 16}V${y + hh}H${x}Z M${x + w - 16} ${y}V${y + 16}H${x + w}` },
  callout: { label: 'Speech bubble', w: 150, h: 90, d: (x, y, w, hh) => { const b = hh * 0.75; return `M${x} ${y}H${x + w}V${f1(y + b)}H${f1(x + w * 0.45)}L${f1(x + w * 0.25)} ${y + hh}L${f1(x + w * 0.3)} ${f1(y + b)}H${x}Z`; } },
  text: { label: 'Text', w: 120, h: 40, noBorder: true, d: (x, y, w, hh) => P([[x, y], [x + w, y], [x + w, y + hh], [x, y + hh]]) },
  container: { label: 'Group box', w: 300, h: 200, container: true, d: (x, y, w, hh) => `M${x} ${y}H${x + w}V${y + hh}H${x}Z M${x} ${y + 30}H${x + w}` },
  heart: { label: 'Heart', w: 90, h: 80, edge: 'ellipse', d: (x, y, w, hh) => `M${f1(x + w / 2)} ${f1(y + hh)}C${f1(x - w * 0.2)} ${f1(y + hh * 0.45)} ${f1(x + w * 0.12)} ${f1(y - hh * 0.15)} ${f1(x + w / 2)} ${f1(y + hh * 0.25)}C${f1(x + w * 0.88)} ${f1(y - hh * 0.15)} ${f1(x + w * 1.2)} ${f1(y + hh * 0.45)} ${f1(x + w / 2)} ${f1(y + hh)}Z` },
  // Flowchart
  terminator: { label: 'Start / End', w: 140, h: 56, d: (x, y, w, hh) => { const r = hh / 2; return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + hh}H${x + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`; } },
  process: { label: 'Process', w: 140, h: 70, d: (x, y, w, hh) => SHAPES.rect.d(x, y, w, hh) },
  decision: { label: 'Decision', w: 140, h: 96, edge: 'diamond', d: (x, y, w, hh) => SHAPES.diamond.d(x, y, w, hh) },
  data: { label: 'Data (input/output)', w: 150, h: 70, d: (x, y, w, hh) => SHAPES.parallelogram.d(x, y, w, hh) },
  predefined: { label: 'Predefined process', w: 150, h: 70, d: (x, y, w, hh) => `${SHAPES.rect.d(x, y, w, hh)} M${x + 12} ${y}V${y + hh} M${x + w - 12} ${y}V${y + hh}` },
  manualInput: { label: 'Manual input', w: 140, h: 70, d: (x, y, w, hh) => P([[x, y + hh * 0.3], [x + w, y], [x + w, y + hh], [x, y + hh]]) },
  preparation: { label: 'Preparation', w: 150, h: 70, d: (x, y, w, hh) => SHAPES.hexagon.d(x, y, w, hh) },
  multiDoc: { label: 'Several documents', w: 150, h: 90, d: (x, y, w, hh) => `${SHAPES.document.d(x, y + 12, w - 12, hh - 12)} M${x + 6} ${y + 12}V${y + 6}H${x + w - 6}V${f1(y + hh * 0.7)}H${x + w - 12} M${x + 12} ${y + 6}V${y}H${x + w}V${f1(y + hh * 0.64)}H${x + w - 6}` },
  database: { label: 'Database', w: 110, h: 100, d: (x, y, w, hh) => SHAPES.cylinder.d(x, y, w, hh) },
  delay: { label: 'Delay', w: 130, h: 70, d: (x, y, w, hh) => `M${x} ${y}H${x + w - hh / 2}A${hh / 2} ${hh / 2} 0 0 1 ${x + w - hh / 2} ${y + hh}H${x}Z` },
  manualOp: { label: 'Manual operation', w: 150, h: 70, d: (x, y, w, hh) => { const k = Math.min(w / 5, 24); return P([[x, y], [x + w, y], [x + w - k, y + hh], [x + k, y + hh]]); } },
  display: { label: 'Display', w: 150, h: 70, d: (x, y, w, hh) => `M${x} ${y + hh / 2}L${x + 22} ${y}H${x + w - hh / 2}A${hh / 2} ${hh / 2} 0 0 1 ${x + w - hh / 2} ${y + hh}H${x + 22}Z` },
  offPage: { label: 'Off-page link', w: 80, h: 80, d: (x, y, w, hh) => P([[x, y], [x + w, y], [x + w, y + hh * 0.65], [x + w / 2, y + hh], [x, y + hh * 0.65]]) },
  connector: { label: 'Connector', w: 40, h: 40, edge: 'ellipse', d: (x, y, w, hh) => SHAPES.ellipse.d(x, y, w, hh) },
  // Arrows and people
  arrowRight: { label: 'Block arrow', w: 140, h: 70, d: (x, y, w, hh) => P([[x, y + hh * 0.28], [x + w * 0.62, y + hh * 0.28], [x + w * 0.62, y], [x + w, y + hh / 2], [x + w * 0.62, y + hh], [x + w * 0.62, y + hh * 0.72], [x, y + hh * 0.72]]) },
  arrowDouble: { label: 'Double arrow', w: 150, h: 60, d: (x, y, w, hh) => P([[x, y + hh / 2], [x + w * 0.25, y], [x + w * 0.25, y + hh * 0.28], [x + w * 0.75, y + hh * 0.28], [x + w * 0.75, y], [x + w, y + hh / 2], [x + w * 0.75, y + hh], [x + w * 0.75, y + hh * 0.72], [x + w * 0.25, y + hh * 0.72], [x + w * 0.25, y + hh]]) },
  chevron: { label: 'Chevron (step)', w: 140, h: 60, d: (x, y, w, hh) => P([[x, y], [x + w - 24, y], [x + w, y + hh / 2], [x + w - 24, y + hh], [x, y + hh], [x + 24, y + hh / 2]]) },
  actor: { label: 'Person', w: 50, h: 90, textBelow: true, d: (x, y, w, hh) => { const r = Math.min(w, hh) * 0.2; const cx = x + w / 2; return `M${f1(cx + r)} ${f1(y + r)}A${f1(r)} ${f1(r)} 0 1 0 ${f1(cx - r)} ${f1(y + r)}A${f1(r)} ${f1(r)} 0 1 0 ${f1(cx + r)} ${f1(y + r)}Z M${f1(cx)} ${f1(y + 2 * r)}V${f1(y + hh * 0.62)} M${x} ${f1(y + hh * 0.38)}H${x + w} M${f1(cx)} ${f1(y + hh * 0.62)}L${x} ${y + hh} M${f1(cx)} ${f1(y + hh * 0.62)}L${x + w} ${y + hh}`; } },
};
const LIBRARY = [
  ['General', ['rect', 'rounded', 'ellipse', 'circle', 'diamond', 'triangle', 'hexagon', 'parallelogram', 'trapezoid', 'cylinder', 'cloud', 'star', 'document', 'note', 'callout', 'text', 'container', 'heart']],
  ['Flowchart', ['terminator', 'process', 'decision', 'data', 'predefined', 'manualInput', 'preparation', 'multiDoc', 'database', 'delay', 'manualOp', 'display', 'offPage', 'connector']],
  ['Arrows and people', ['arrowRight', 'arrowDouble', 'chevron', 'actor']],
];
// Fill and line together, as draw.io's quick styles; then any color.
const STYLES = [
  ['#ffffff', '#1d1d1f'], ['#dae8fc', '#6c8ebf'], ['#d5e8d4', '#82b366'], ['#ffe6cc', '#d79b00'], ['#fff2cc', '#d6b656'],
  ['#f8cecc', '#b85450'], ['#e1d5e7', '#9673a6'], ['#f5f5f5', '#666666'], ['#1d1d1f', '#1d1d1f'], ['none', '#1d1d1f'],
];
const OLD = { box: 'process', round: 'terminator', diamond: 'decision', ellipse: 'ellipse', note: 'note' };
const DEFAULT_NODE = { fill: '#ffffff', stroke: '#1d1d1f', color: '#1d1d1f', size: 14, bold: false, italic: false, dashed: false, sw: 1.6, shadow: false };
const DEFAULT_EDGE = { stroke: '#1d1d1f', color: '#1d1d1f', sw: 1.6, dashed: false, start: 'none', end: 'arrow', route: 'straight', size: 13 };
const ENDS = [['none', 'None'], ['arrow', 'Arrow'], ['open', 'Open arrow'], ['diamond', 'Diamond'], ['circle', 'Dot']];
const ROUTES = [['straight', 'Straight'], ['elbow', 'Elbow'], ['curved', 'Curved']];

/** Where a line from a node's center toward (tx, ty) meets its outline. */
function edgePoint(n, tx, ty) {
  const cx = n.x + n.w / 2, cy = n.y + n.h / 2;
  const dx = tx - cx, dy = ty - cy;
  if (!dx && !dy) return [cx, cy];
  const hw = n.w / 2, hh = n.h / 2;
  const kind = SHAPES[n.shape]?.edge;
  let t;
  if (kind === 'ellipse') t = 1 / Math.sqrt((dx * dx) / (hw * hw) + (dy * dy) / (hh * hh));
  else if (kind === 'diamond') t = 1 / (Math.abs(dx) / hw + Math.abs(dy) / hh);
  else t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
  return [cx + dx * t, cy + dy * t];
}
function textLines(text, x, y, st) {
  const lines = String(text || '').split('\n');
  const lh = st.size * 1.25;
  const top = y - ((lines.length - 1) * lh) / 2;
  return lines.map((l, i) => `<text x="${f1(x)}" y="${f1(top + i * lh)}" font-size="${st.size}" font-weight="${st.bold ? 700 : 400}" font-style="${st.italic ? 'italic' : 'normal'}" text-anchor="middle" dominant-baseline="central" font-family="Arial, Helvetica, sans-serif" fill="${esc(st.color)}">${esc(l)}</text>`).join('');
}
const nodeStyle = (n) => ({ ...DEFAULT_NODE, ...n.style });
const edgeStyle = (e) => ({ ...DEFAULT_EDGE, ...e.style });
function shapeSvg(n, sel) {
  const sh = SHAPES[n.shape] || SHAPES.rect;
  const st = nodeStyle(n);
  const stroke = sh.noBorder ? 'none' : st.stroke;
  const fill = sh.noBorder ? 'none' : st.fill;
  let out = `<path d="${sh.d(n.x, n.y, n.w, n.h)}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="${st.sw}"${st.dashed ? ' stroke-dasharray="6 4"' : ''} stroke-linejoin="round"${st.shadow ? ' filter="url(#fc-shadow)"' : ''}/>`;
  if (sel) out += `<rect x="${n.x - 4}" y="${n.y - 4}" width="${n.w + 8}" height="${n.h + 8}" fill="none" stroke="#2f6fde" stroke-width="1.2" stroke-dasharray="4 3"/>`;
  const ty = sh.textBelow ? n.y + n.h + st.size : sh.container ? n.y + 15 : n.y + n.h / 2;
  return out + textLines(n.text, n.x + n.w / 2, ty, st);
}
/** An arrow's path, by its route; bowed apart when another arrow runs back the other way. */
function edgeGeom(e, nodes, all) {
  const a = nodes.find((n) => n.id === e.from), b = nodes.find((n) => n.id === e.to);
  if (!a || !b) return null;
  const st = edgeStyle(e);
  const ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2;
  if (st.route === 'elbow') {
    if (Math.abs(bx - ax) >= Math.abs(by - ay)) {
      const s = [ax + (Math.sign(bx - ax) * a.w) / 2, ay], t = [bx - (Math.sign(bx - ax) * b.w) / 2, by], mx = (s[0] + t[0]) / 2;
      return { d: `M${f1(s[0])} ${f1(s[1])}H${f1(mx)}V${f1(t[1])}H${f1(t[0])}`, mx, my: (s[1] + t[1]) / 2 };
    }
    const s = [ax, ay + (Math.sign(by - ay) * a.h) / 2], t = [bx, by - (Math.sign(by - ay) * b.h) / 2], my = (s[1] + t[1]) / 2;
    return { d: `M${f1(s[0])} ${f1(s[1])}V${f1(my)}H${f1(t[0])}V${f1(t[1])}`, mx: (s[0] + t[0]) / 2, my };
  }
  const back = all.some((o) => o !== e && o.from === e.to && o.to === e.from);
  if (st.route === 'straight' && !back) {
    const [x1, y1] = edgePoint(a, bx, by), [x2, y2] = edgePoint(b, ax, ay);
    return { d: `M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
  }
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const off = back ? Math.min(90, 30 + len * 0.15) : Math.min(70, len * 0.25);
  const cx = (ax + bx) / 2 + ((by - ay) / len) * off, cy = (ay + by) / 2 - ((bx - ax) / len) * off;
  const [x1, y1] = edgePoint(a, cx, cy), [x2, y2] = edgePoint(b, cx, cy);
  return { d: `M${f1(x1)} ${f1(y1)}Q${f1(cx)} ${f1(cy)} ${f1(x2)} ${f1(y2)}`, mx: 0.25 * x1 + 0.5 * cx + 0.25 * x2, my: 0.25 * y1 + 0.5 * cy + 0.25 * y2 };
}
const mkey = (c) => String(c).replace(/[^a-z0-9]/gi, '');
// Arrowheads in each line color.
function markers(colors) {
  return colors.map((c) => {
    const k = mkey(c);
    return `<marker id="m-arrow-${k}" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${esc(c)}"/></marker>`
      + `<marker id="m-open-${k}" viewBox="0 0 10 10" refX="9.5" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 0L10 5L0 10" fill="none" stroke="${esc(c)}" stroke-width="1.6"/></marker>`
      + `<marker id="m-diamond-${k}" viewBox="0 0 12 10" refX="11.5" refY="5" markerWidth="11" markerHeight="9" orient="auto-start-reverse"><path d="M0 5L6 0L12 5L6 10z" fill="${esc(c)}"/></marker>`
      + `<marker id="m-circle-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><circle cx="5" cy="5" r="4" fill="${esc(c)}"/></marker>`;
  }).join('');
}
function edgeSvg(e, nodes, sel, all) {
  const g = edgeGeom(e, nodes, all);
  if (!g) return '';
  const st = edgeStyle(e);
  const col = sel ? '#2f6fde' : st.stroke;
  const mk = (which) => (which && which !== 'none' ? `url(#m-${which}-${mkey(col)})` : 'none');
  let out = `<path d="${g.d}" fill="none" stroke="${esc(col)}" stroke-width="${sel ? Math.max(2.4, st.sw) : st.sw}"${st.dashed ? ' stroke-dasharray="6 4"' : ''} marker-start="${mk(st.start)}" marker-end="${mk(st.end)}" stroke-linejoin="round"/>`;
  if (e.text) {
    const lines = String(e.text).split('\n');
    const wd = Math.max(...lines.map((l) => l.length)) * st.size * 0.56 + 12;
    const ht = lines.length * st.size * 1.25 + 6;
    out += `<rect x="${f1(g.mx - wd / 2)}" y="${f1(g.my - ht / 2)}" width="${f1(wd)}" height="${f1(ht)}" fill="#ffffff" rx="3"/>${textLines(e.text, g.mx, g.my, { ...st, bold: false, italic: false })}`;
  }
  return out;
}
const defs = (data) => `<defs><filter id="fc-shadow" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="2" dy="3" stdDeviation="2.5" flood-opacity=".25"/></filter>${markers([...new Set([...data.edges.map((e) => edgeStyle(e).stroke), '#2f6fde'])])}</defs>`;
const isBox = (n) => !!SHAPES[n.shape]?.container;
/** The finished chart as an SVG document, cropped to what's drawn. Group boxes go behind everything. */
export function flowchartSvg(data) {
  const ns = data.nodes;
  if (!ns.length) return '';
  const pad = 24;
  const x0 = Math.min(...ns.map((n) => n.x)) - pad, y0 = Math.min(...ns.map((n) => n.y)) - pad;
  const x1 = Math.max(...ns.map((n) => n.x + n.w)) + pad, y1 = Math.max(...ns.map((n) => n.y + n.h + (SHAPES[n.shape]?.textBelow ? 30 : 0))) + pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" width="${x1 - x0}" height="${y1 - y0}">${defs(data)}${ns.filter(isBox).map((n) => shapeSvg(n, false)).join('')}${data.edges.map((e) => edgeSvg(e, ns, false, data.edges)).join('')}${ns.filter((n) => !isBox(n)).map((n) => shapeSvg(n, false)).join('')}</svg>`;
}
/** A flowchart saved by the first version: its shape names and colors, in today's terms. */
function upgrade(data) {
  if ((data.version || 1) < 2) for (const n of data.nodes) { const was = n.shape; n.shape = OLD[was] || n.shape; if (was === 'note' && !n.style) n.style = { fill: '#fff7c2', stroke: '#1d1d1f' }; }
  data.version = 2;
  return data;
}

/* ------------------------------------------------------------------ editor */
/** Open the flowchart editor. existing: { json, rel, pngRel } to edit, or null. Resolves with { png, json } paths or null. */
export function openFlowchartEditor(existing = null) {
  return new Promise((resolve) => {
    let data = { kind: 'mybookeditor-flowchart', version: 2, nodes: [], edges: [] };
    try { if (existing?.json) { const j = JSON.parse(existing.json); data = upgrade({ ...data, ...j, version: j.version || 1 }); } } catch { /* start empty */ }
    if (!data.nodes.length) {
      const blue = { fill: '#dae8fc', stroke: '#6c8ebf' }, green = { fill: '#d5e8d4', stroke: '#82b366' }, yellow = { fill: '#fff2cc', stroke: '#d6b656' };
      data.nodes = [
        { id: 'n1', shape: 'terminator', x: 260, y: 40, w: 140, h: 56, text: 'Start', style: green },
        { id: 'n2', shape: 'process', x: 260, y: 150, w: 140, h: 70, text: 'Do something', style: blue },
        { id: 'n3', shape: 'decision', x: 260, y: 270, w: 140, h: 96, text: 'Did it work?', style: yellow },
        { id: 'n4', shape: 'terminator', x: 260, y: 430, w: 140, h: 56, text: 'Done', style: green },
      ];
      data.edges = [{ id: 'e1', from: 'n1', to: 'n2', text: '' }, { id: 'e2', from: 'n2', to: 'n3', text: '' }, { id: 'e3', from: 'n3', to: 'n4', text: 'Yes' }, { id: 'e4', from: 'n3', to: 'n2', text: 'No' }];
    }
    let sel = []; // [{ kind: 'node'|'edge', id }]
    let connectFrom = null, connecting = false;
    let zoom = 1;
    let clip = null;
    let drag = null;
    const undo = [], redo = [];
    const snapshot = () => { undo.push(JSON.stringify({ nodes: data.nodes, edges: data.edges })); if (undo.length > 150) undo.shift(); redo.length = 0; };
    const restore = (s) => { const o = JSON.parse(s); data.nodes = o.nodes; data.edges = o.edges; sel = []; paint(); };
    const newId = (p) => `${p}${Date.now().toString(36)}${Math.floor(Math.random() * 1e5).toString(36)}`;
    const isSel = (k, id) => sel.some((s) => s.kind === k && s.id === id);
    const selNodes = () => data.nodes.filter((n) => isSel('node', n.id));
    const selEdges = () => data.edges.filter((e) => isSel('edge', e.id));

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'fc-canvas');
    const stage = h('div', { class: 'fc-stage' }, svg);
    const status = h('span', { class: 'hint fc-status' });
    const props = h('aside', { class: 'fc-props' });

    function paint() {
      const W = Math.max(1400, ...data.nodes.map((n) => n.x + n.w + 300));
      const H = Math.max(900, ...data.nodes.map((n) => n.y + n.h + 300));
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.setAttribute('width', String(W * zoom)); svg.setAttribute('height', String(H * zoom));
      const one = selNodes().length === 1 ? selNodes()[0] : null;
      const handles = !one || connecting ? '' : [[one.x + one.w / 2, one.y - 12], [one.x + one.w + 12, one.y + one.h / 2], [one.x + one.w / 2, one.y + one.h + 12], [one.x - 12, one.y + one.h / 2]].map(([x, y]) => `<circle data-link="${esc(one.id)}" class="fc-link" cx="${x}" cy="${y}" r="6"/>`).join('')
        + `<rect data-resize="${esc(one.id)}" class="fc-resize" x="${one.x + one.w - 5}" y="${one.y + one.h - 5}" width="10" height="10"/>`;
      const nodeG = (n) => `<g data-node="${esc(n.id)}" class="fc-node">${shapeSvg(n, isSel('node', n.id) || connectFrom === n.id)}</g>`;
      svg.innerHTML = defs(data) // our own markup, every text escaped
        + data.nodes.filter(isBox).map(nodeG).join('')
        + data.edges.map((e) => `<g data-edge="${esc(e.id)}" class="fc-edge">${edgeSvg(e, data.nodes, isSel('edge', e.id), data.edges)}<path class="fc-hit" fill="none" stroke="transparent" stroke-width="14" d="${edgeGeom(e, data.nodes, data.edges)?.d || ''}"/></g>`).join('')
        + data.nodes.filter((n) => !isBox(n)).map(nodeG).join('')
        + handles
        + (drag?.kind === 'link' ? `<line x1="${drag.sx}" y1="${drag.sy}" x2="${drag.x}" y2="${drag.y}" stroke="#2f6fde" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#m-arrow-2f6fde)"/>` : '')
        + (drag?.kind === 'marquee' ? `<rect x="${Math.min(drag.sx, drag.x)}" y="${Math.min(drag.sy, drag.y)}" width="${Math.abs(drag.x - drag.sx)}" height="${Math.abs(drag.y - drag.sy)}" fill="rgba(47,111,222,.08)" stroke="#2f6fde" stroke-dasharray="4 3"/>` : '');
      status.textContent = connecting ? (connectFrom ? 'Now click the shape the arrow goes to (Esc to stop)' : 'Click the shape the arrow starts from (Esc to stop)')
        : 'Drag a blue dot onto a shape to join them, or onto empty space for a new one · double-click to type · drag across empty space to select several';
      connectBtn.classList.toggle('on', connecting);
      undoBtn.disabled = !undo.length; redoBtn.disabled = !redo.length;
      zoomLbl.textContent = `${Math.round(zoom * 100)}%`;
      if (!drag) drawProps();
    }
    const pt = (e) => { const r = svg.getBoundingClientRect(); const vb = svg.viewBox.baseVal; return [((e.clientX - r.left) / r.width) * vb.width, ((e.clientY - r.top) / r.height) * vb.height]; };

    /* -- the properties panel: the selected shapes' or arrows' colors and style */
    function drawProps() {
      const nsel = selNodes(), esel = selEdges();
      const parts = [];
      const setN = (patch) => { snapshot(); for (const n of selNodes()) n.style = { ...n.style, ...patch }; paint(); };
      const setE = (patch) => { snapshot(); for (const e of selEdges()) e.style = { ...e.style, ...patch }; paint(); };
      const colorRow = (label, val, onPick) => {
        const inp = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(val) ? val : '#ffffff', 'aria-label': label });
        inp.addEventListener('change', () => onPick(inp.value));
        return h('label', { class: 'fc-prow' }, h('span', {}, label), inp);
      };
      const check = (label, on, fn) => { const c = h('input', { type: 'checkbox' }); c.checked = !!on; c.addEventListener('change', () => fn(c.checked)); return h('label', { class: 'fc-check' }, c, label); };
      const select = (label, list, val, fn) => { const s = h('select', {}, list.map(([v, l]) => h('option', { value: v }, l))); s.value = val; s.addEventListener('change', () => fn(s.value)); return h('label', { class: 'fc-prow' }, h('span', {}, label), s); };
      const num = (label, val, min, max, fn) => { const i = h('input', { type: 'number', min, max, step: 'any', value: String(val) }); i.addEventListener('change', () => fn(Math.min(max, Math.max(min, +i.value || min)))); return h('label', { class: 'fc-prow' }, h('span', {}, label), i); };
      if (nsel.length) {
        const st = nodeStyle(nsel[0]);
        parts.push(h('h4', {}, nsel.length > 1 ? `${nsel.length} shapes` : SHAPES[nsel[0].shape]?.label || 'Shape'),
          h('div', { class: 'fc-styles' }, STYLES.map(([fill, stroke]) => h('button', { type: 'button', class: 'fc-style', title: fill === 'none' ? 'No fill' : 'Fill and line', style: { background: fill === 'none' ? 'repeating-linear-gradient(45deg,#fff 0 4px,#e6e6e6 4px 8px)' : fill, borderColor: stroke }, onclick: () => setN({ fill, stroke, color: fill === '#1d1d1f' ? '#ffffff' : '#1d1d1f' }) }))),
          colorRow('Fill', st.fill, (v) => setN({ fill: v })), colorRow('Line', st.stroke, (v) => setN({ stroke: v })), colorRow('Text', st.color, (v) => setN({ color: v })),
          num('Text size', st.size, 8, 48, (v) => setN({ size: v })), num('Line width', st.sw, 0.5, 8, (v) => setN({ sw: v })),
          h('div', { class: 'fc-checks' }, check('Bold', st.bold, (v) => setN({ bold: v })), check('Italic', st.italic, (v) => setN({ italic: v })), check('Dashed', st.dashed, (v) => setN({ dashed: v })), check('Shadow', st.shadow, (v) => setN({ shadow: v }))),
          select('Shape', LIBRARY.flatMap(([, ids]) => ids).map((id) => [id, SHAPES[id].label]), nsel[0].shape, (v) => { snapshot(); for (const n of selNodes()) n.shape = v; paint(); }),
          h('div', { class: 'fc-btns' },
            h('button', { type: 'button', class: 'btn small', onclick: () => arrange(true) }, 'To Front'), h('button', { type: 'button', class: 'btn small', onclick: () => arrange(false) }, 'To Back'),
            h('button', { type: 'button', class: 'btn small', onclick: duplicate }, 'Duplicate')),
          nsel.length > 1 ? h('div', { class: 'fc-btns' }, [['left', 'Left'], ['center', 'Center'], ['right', 'Right'], ['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']].map(([a, l]) => h('button', { type: 'button', class: 'btn small', title: `Line them up: ${l.toLowerCase()}`, onclick: () => align(a) }, l))) : null);
      }
      if (esel.length) {
        const st = edgeStyle(esel[0]);
        parts.push(h('h4', {}, esel.length > 1 ? `${esel.length} arrows` : 'Arrow'),
          colorRow('Line', st.stroke, (v) => setE({ stroke: v })), colorRow('Text', st.color, (v) => setE({ color: v })),
          num('Line width', st.sw, 0.5, 8, (v) => setE({ sw: v })),
          select('Route', ROUTES, st.route, (v) => setE({ route: v })),
          select('Start', ENDS, st.start, (v) => setE({ start: v })), select('End', ENDS, st.end, (v) => setE({ end: v })),
          h('div', { class: 'fc-checks' }, check('Dashed', st.dashed, (v) => setE({ dashed: v }))),
          h('div', { class: 'fc-btns' }, h('button', { type: 'button', class: 'btn small', onclick: () => { snapshot(); for (const e of selEdges()) [e.from, e.to] = [e.to, e.from]; paint(); } }, 'Reverse')));
      }
      if (!parts.length) parts.push(h('h4', {}, 'Diagram'), h('p', { class: 'hint' }, 'Click a shape on the left to add it (joined to the selected shape). Select a shape or an arrow to color and style it.'));
      props.replaceChildren(...parts);
    }

    function addShape(shape) {
      snapshot();
      const s = SHAPES[shape];
      const base = selNodes()[0] || null;
      const vis = stage.getBoundingClientRect();
      const n = { id: newId('n'), shape, w: s.w, h: s.h,
        x: snap(base ? base.x + (base.w - s.w) / 2 : (stage.scrollLeft + vis.width / 2) / zoom - s.w / 2),
        y: snap(base ? base.y + base.h + 60 : (stage.scrollTop + 60) / zoom), text: s.container ? 'Group' : shape === 'text' ? 'Text' : '' };
      if (base && !s.container) n.style = { ...base.style };
      data.nodes.push(n);
      if (base && !s.container && shape !== 'text') data.edges.push({ id: newId('e'), from: base.id, to: n.id, text: '' });
      sel = [{ kind: 'node', id: n.id }];
      paint();
      if (!s.container) editText(n);
    }
    function remove() {
      if (!sel.length) return;
      snapshot();
      const ids = new Set(selNodes().map((n) => n.id));
      data.nodes = data.nodes.filter((n) => !ids.has(n.id));
      data.edges = data.edges.filter((e) => !ids.has(e.from) && !ids.has(e.to) && !isSel('edge', e.id));
      sel = []; paint();
    }
    function duplicate() {
      const ns = selNodes();
      if (!ns.length) return;
      snapshot();
      const map = new Map();
      const copies = ns.map((n) => { const c = { ...JSON.parse(JSON.stringify(n)), id: newId('n'), x: n.x + 30, y: n.y + 30 }; map.set(n.id, c.id); return c; });
      data.nodes.push(...copies);
      for (const e of data.edges.filter((x) => map.has(x.from) && map.has(x.to))) data.edges.push({ ...JSON.parse(JSON.stringify(e)), id: newId('e'), from: map.get(e.from), to: map.get(e.to) });
      sel = copies.map((c) => ({ kind: 'node', id: c.id }));
      paint();
    }
    function arrange(front) {
      snapshot();
      const ids = new Set(selNodes().map((n) => n.id));
      const mine = data.nodes.filter((n) => ids.has(n.id)), rest = data.nodes.filter((n) => !ids.has(n.id));
      data.nodes = front ? [...rest, ...mine] : [...mine, ...rest];
      paint();
    }
    function align(how) {
      const ns = selNodes();
      snapshot();
      const L = Math.min(...ns.map((n) => n.x)), R = Math.max(...ns.map((n) => n.x + n.w)), T = Math.min(...ns.map((n) => n.y)), B = Math.max(...ns.map((n) => n.y + n.h));
      for (const n of ns) {
        if (how === 'left') n.x = L;
        if (how === 'right') n.x = R - n.w;
        if (how === 'center') n.x = snap((L + R) / 2 - n.w / 2);
        if (how === 'top') n.y = T;
        if (how === 'bottom') n.y = B - n.h;
        if (how === 'middle') n.y = snap((T + B) / 2 - n.h / 2);
      }
      paint();
    }
    // Type in a shape or on an arrow: Enter finishes, Shift+Enter starts a new line.
    let editor = null;
    function editText(item, isEdge = false) {
      editor?.remove();
      const vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect(), k = r.width / vb.width;
      let cx, cy, w;
      if (isEdge) { const g = edgeGeom(item, data.nodes, data.edges); cx = g.mx; cy = g.my; w = 150; } else { cx = item.x + item.w / 2; cy = SHAPES[item.shape]?.textBelow ? item.y + item.h + 14 : item.y + item.h / 2; w = Math.max(110, item.w - 12); }
      const sr = stage.getBoundingClientRect();
      const ta = h('textarea', { class: 'fc-text', rows: 2, 'aria-label': 'Text' });
      ta.value = item.text || '';
      ta.style.left = `${r.left - sr.left + stage.scrollLeft + (cx - w / 2) * k}px`;
      ta.style.top = `${r.top - sr.top + stage.scrollTop + (cy - 22) * k}px`;
      ta.style.width = `${w * k}px`;
      const done = (keep) => { if (!editor) return; editor = null; if (keep && ta.value !== (item.text || '')) { snapshot(); item.text = ta.value.slice(0, 300); } ta.remove(); paint(); };
      ta.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); done(true); }
        if (e.key === 'Escape') { e.preventDefault(); done(false); }
      });
      ta.addEventListener('blur', () => done(true));
      stage.append(ta);
      editor = ta;
      ta.focus(); ta.select();
    }

    const nodeAt = (x, y) => [...data.nodes.filter(isBox), ...data.nodes.filter((n) => !isBox(n))].reverse().find((n) => x >= n.x && x <= n.x + n.w && y >= n.y && y <= n.y + n.h);
    svg.addEventListener('pointerdown', (e) => {
      const [x, y] = pt(e);
      const t = e.target;
      const lk = t.closest('[data-link]'), rz = t.closest('[data-resize]'), g = t.closest('[data-node]'), ge = t.closest('[data-edge]');
      try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
      if (lk) { const n = data.nodes.find((m) => m.id === lk.dataset.link); drag = { kind: 'link', from: n, sx: +lk.getAttribute('cx'), sy: +lk.getAttribute('cy'), x, y }; return; }
      if (rz) { const n = data.nodes.find((m) => m.id === rz.dataset.resize); snapshot(); drag = { kind: 'resize', n, x, y, w: n.w, h: n.h }; return; }
      if (g) {
        const n = data.nodes.find((m) => m.id === g.dataset.node);
        if (connecting) {
          if (!connectFrom) connectFrom = n.id;
          else if (connectFrom !== n.id) { snapshot(); data.edges.push({ id: newId('e'), from: connectFrom, to: n.id, text: '' }); connectFrom = null; connecting = false; }
          paint(); return;
        }
        if (e.shiftKey) sel = isSel('node', n.id) ? sel.filter((s) => !(s.kind === 'node' && s.id === n.id)) : [...sel, { kind: 'node', id: n.id }];
        else if (!isSel('node', n.id)) sel = [{ kind: 'node', id: n.id }];
        // Moving a group box moves what's inside it too.
        const moving = new Set(selNodes());
        for (const c of [...moving]) if (isBox(c)) for (const m of data.nodes) if (m.x >= c.x && m.y >= c.y && m.x + m.w <= c.x + c.w && m.y + m.h <= c.y + c.h) moving.add(m);
        drag = { kind: 'move', x, y, items: [...moving].map((m) => ({ n: m, x: m.x, y: m.y })), moved: false };
      } else if (ge) {
        const id = ge.dataset.edge;
        sel = e.shiftKey ? [...sel, { kind: 'edge', id }] : [{ kind: 'edge', id }];
      } else { if (!e.shiftKey) sel = []; drag = { kind: 'marquee', sx: x, sy: y, x, y }; }
      paint();
    });
    svg.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const [x, y] = pt(e);
      if (drag.kind === 'move') {
        if (!drag.moved) { if (Math.hypot(x - drag.x, y - drag.y) < 3) return; snapshot(); drag.moved = true; }
        for (const it of drag.items) { it.n.x = Math.max(0, snap(it.x + x - drag.x)); it.n.y = Math.max(0, snap(it.y + y - drag.y)); }
      } else if (drag.kind === 'resize') { drag.n.w = Math.max(30, snap(drag.w + x - drag.x)); drag.n.h = Math.max(24, snap(drag.h + y - drag.y)); }
      else { drag.x = x; drag.y = y; }
      paint();
    });
    const endDrag = () => {
      if (drag?.kind === 'link') {
        const to = nodeAt(drag.x, drag.y);
        if (to && to !== drag.from) { snapshot(); data.edges.push({ id: newId('e'), from: drag.from.id, to: to.id, text: '' }); }
        else if (!to && Math.hypot(drag.x - drag.sx, drag.y - drag.sy) > 40) {
          // Dropped on empty space: a new shape like this one, joined to it (as draw.io does).
          snapshot();
          const s = drag.from;
          const n = { id: newId('n'), shape: s.shape, w: s.w, h: s.h, x: snap(drag.x - s.w / 2), y: snap(drag.y - s.h / 2), text: '', style: { ...s.style } };
          data.nodes.push(n); data.edges.push({ id: newId('e'), from: s.id, to: n.id, text: '' });
          sel = [{ kind: 'node', id: n.id }];
          drag = null; paint(); editText(n); return;
        }
      } else if (drag?.kind === 'marquee') {
        const x0 = Math.min(drag.sx, drag.x), x1 = Math.max(drag.sx, drag.x), y0 = Math.min(drag.sy, drag.y), y1 = Math.max(drag.sy, drag.y);
        if (x1 - x0 > 4 || y1 - y0 > 4) for (const n of data.nodes) if (n.x >= x0 && n.y >= y0 && n.x + n.w <= x1 && n.y + n.h <= y1 && !isSel('node', n.id)) sel.push({ kind: 'node', id: n.id });
      }
      drag = null; paint();
    };
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);
    svg.addEventListener('dblclick', (e) => {
      const g = e.target.closest('[data-node]'), ge = e.target.closest('[data-edge]');
      if (g) editText(data.nodes.find((n) => n.id === g.dataset.node));
      else if (ge) editText(data.edges.find((x) => x.id === ge.dataset.edge), true);
      else { const [x, y] = pt(e); snapshot(); const n = { id: newId('n'), shape: 'rounded', w: 140, h: 70, x: snap(x - 70), y: snap(y - 35), text: '' }; data.nodes.push(n); sel = [{ kind: 'node', id: n.id }]; paint(); editText(n); }
    });

    // The shape library, by group, with a search.
    const find = h('input', { type: 'search', class: 'fc-find', placeholder: 'Search shapes…', 'aria-label': 'Search shapes' });
    const lib = h('div', { class: 'fc-lib' });
    const thumb = (id) => {
      const s = SHAPES[id];
      const k = 28 / Math.max(s.w, s.h);
      const w = s.w * k, hh = s.h * k;
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      el.setAttribute('viewBox', `-2 -2 ${f1(w + 4)} ${f1(hh + 4)}`); el.setAttribute('width', '34'); el.setAttribute('height', '30');
      el.innerHTML = s.noBorder ? '<text x="50%" y="62%" text-anchor="middle" font-size="12" font-family="Arial" fill="#555">Aa</text>' : `<path d="${s.d(0, 0, w, hh)}" fill="#fff" stroke="#555" stroke-width="1.1" stroke-linejoin="round"/>`;
      return el;
    };
    function drawLib() {
      const q = find.value.trim().toLowerCase();
      lib.replaceChildren(...LIBRARY.map(([group, ids]) => {
        const list = ids.filter((id) => !q || SHAPES[id].label.toLowerCase().includes(q));
        if (!list.length) return null;
        return h('div', { class: 'fc-group' }, h('h4', {}, group), h('div', { class: 'fc-grid' }, list.map((id) => h('button', { type: 'button', class: 'fc-shape', title: SHAPES[id].label, 'aria-label': SHAPES[id].label, onclick: () => addShape(id) }, thumb(id)))));
      }).filter(Boolean));
    }
    find.addEventListener('input', drawLib);
    drawLib();

    const connectBtn = h('button', { type: 'button', class: 'tb-btn fc-connect', title: 'Draw an arrow: click a shape, then another (C)', onclick: () => { connecting = !connecting; connectFrom = connecting ? selNodes()[0]?.id || null : null; paint(); } }, icon('next', 16));
    const delBtn = h('button', { type: 'button', class: 'tb-btn', title: 'Delete the selection (Delete)', onclick: remove }, icon('trash', 16));
    const undoBtn = h('button', { type: 'button', class: 'tb-btn', title: 'Undo (⌘Z)', onclick: () => { if (undo.length) { redo.push(JSON.stringify({ nodes: data.nodes, edges: data.edges })); restore(undo.pop()); } } }, icon('undo', 16));
    const redoBtn = h('button', { type: 'button', class: 'tb-btn', title: 'Redo (⇧⌘Z)', onclick: () => { if (redo.length) { undo.push(JSON.stringify({ nodes: data.nodes, edges: data.edges })); restore(redo.pop()); } } }, icon('redo', 16));
    const zoomLbl = h('span', { class: 'fc-zoom' });
    const zoomBy = (k) => { zoom = Math.min(2.5, Math.max(0.3, Math.round(zoom * k * 10) / 10)); paint(); };
    const zoomOut = h('button', { type: 'button', class: 'tb-btn', title: 'Zoom out (⌘−)', onclick: () => zoomBy(1 / 1.2) }, icon('minus', 16));
    const zoomIn = h('button', { type: 'button', class: 'tb-btn', title: 'Zoom in (⌘+)', onclick: () => zoomBy(1.2) }, icon('plus', 16));

    async function save() {
      if (!data.nodes.length) { toast('Add a shape first', 'info'); return; }
      const png = await svgToPng(flowchartSvg(data), 2);
      const res = await window.myBookEditor.writeDrawing({ rel: existing?.rel || null, pngRel: existing?.pngRel || null, json: JSON.stringify(data), png });
      close(res);
    }
    const onKey = (e) => {
      if (editor) return;
      const mod = e.metaKey || e.ctrlKey;
      if (e.key === 'Escape') { e.preventDefault(); if (connecting) { connecting = false; connectFrom = null; paint(); } else if (sel.length) { sel = []; paint(); } else close(null); return; }
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (mod && k === 'z') { e.preventDefault(); (e.shiftKey ? redoBtn : undoBtn).click(); return; }
      if (mod && k === 'a') { e.preventDefault(); sel = data.nodes.map((n) => ({ kind: 'node', id: n.id })); paint(); return; }
      if (mod && k === 'd') { e.preventDefault(); duplicate(); return; }
      if (mod && k === 'c') { const ns = selNodes(); if (ns.length) { e.preventDefault(); clip = JSON.stringify(ns); } return; }
      if (mod && k === 'v' && clip) { e.preventDefault(); snapshot(); const copies = JSON.parse(clip).map((n) => ({ ...n, id: newId('n'), x: n.x + 30, y: n.y + 30 })); data.nodes.push(...copies); sel = copies.map((c) => ({ kind: 'node', id: c.id })); clip = JSON.stringify(copies); paint(); return; }
      if (mod && (e.key === '=' || e.key === '+')) { e.preventDefault(); zoomBy(1.2); return; }
      if (mod && e.key === '-') { e.preventDefault(); zoomBy(1 / 1.2); return; }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(); return; }
      if (e.key === 'Enter' && sel.length === 1) { e.preventDefault(); const s = sel[0]; const it = s.kind === 'node' ? data.nodes.find((n) => n.id === s.id) : data.edges.find((x) => x.id === s.id); if (it) editText(it, s.kind === 'edge'); return; }
      if (e.key.startsWith('Arrow') && selNodes().length) {
        e.preventDefault(); snapshot();
        const d = e.shiftKey ? GRID * 5 : GRID;
        for (const n of selNodes()) {
          if (e.key === 'ArrowLeft') n.x = Math.max(0, n.x - d);
          if (e.key === 'ArrowRight') n.x += d;
          if (e.key === 'ArrowUp') n.y = Math.max(0, n.y - d);
          if (e.key === 'ArrowDown') n.y += d;
        }
        paint(); return;
      }
      if (k === 'c' && !mod) connectBtn.click();
    };
    const close = (val) => { overlay.remove(); document.removeEventListener('keydown', onKey, true); resolve(val); };
    const dlg = h('div', { class: 'dlg dr-dlg fc-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Flowchart' },
      h('div', { class: 'dr-head' }, h('h2', {}, icon('flow', 18), existing ? 'Edit Flowchart' : 'New Flowchart'), h('span', { class: 'spacer' }),
        undoBtn, redoBtn, h('span', { class: 'fc-sep' }), connectBtn, delBtn, h('span', { class: 'fc-sep' }), zoomOut, zoomLbl, zoomIn),
      h('div', { class: 'fc-body' }, h('aside', { class: 'fc-side' }, find, lib), stage, props),
      h('div', { class: 'btn-row' }, status, h('span', { class: 'spacer' }),
        h('button', { class: 'btn', onclick: () => close(null) }, 'Cancel'),
        h('button', { class: 'btn primary', onclick: () => save().catch((x) => toast(`Could not save the flowchart: ${x.message || x}`, 'error')) }, existing ? 'Update Flowchart' : 'Insert Flowchart')));
    const overlay = h('div', { class: 'overlay' }, dlg);
    document.body.append(overlay);
    requestAnimationFrame(() => overlay.classList.add('in'));
    document.addEventListener('keydown', onKey, true);
    paint();
  });
}
