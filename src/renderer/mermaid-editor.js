// Mermaid diagrams: write the diagram as text (flowchart, sequence, mind map, timeline, Gantt, pie…)
// and see it drawn as you type. Saved as assets/diagram-N.json ({ kind, source }) beside a PNG of it.
import { h, icon, toast } from './ui.js';
import { svgToPng } from './diagram-util.js';

export const MERMAID_SAMPLES = [
  ['Flowchart', 'flowchart TD\n    A[Start] --> B{Is it working?}\n    B -- Yes --> C[Leave it alone]\n    B -- No --> D[Hit it gently]\n    D --> B'],
  ['Sequence', 'sequenceDiagram\n    participant Me\n    participant Kettle\n    Me->>Kettle: Switch on\n    Kettle-->>Me: Boils (eventually)\n    Me->>Me: Forgets about it'],
  ['Mind map', 'mindmap\n  root((Journal))\n    Today\n      Work\n      Lunch\n    Ideas\n      Stapler\n      Fort'],
  ['Timeline', 'timeline\n    title My week\n    Monday : Biscuits missing\n    Wednesday : Coffee fund audit\n    Friday : Biscuits restored'],
  ['Gantt', 'gantt\n    title Desk fort\n    dateFormat YYYY-MM-DD\n    section Build\n    Borrow cabinets :a1, 2026-10-01, 3d\n    Pot plants      :after a1, 2d'],
  ['Pie chart', 'pie title Where the time goes\n    "Writing" : 40\n    "Making tea" : 35\n    "Looking out of the window" : 25'],
  ['State', 'stateDiagram-v2\n    [*] --> Idea\n    Idea --> Draft\n    Draft --> Idea: rethink\n    Draft --> Done\n    Done --> [*]'],
  ['Class', 'classDiagram\n    class Notebook {\n      +pages\n      +write()\n    }\n    class Journal\n    Notebook <|-- Journal'],
];

let mermaidLib = null;
async function lib() {
  if (mermaidLib) return mermaidLib;
  const m = (await import('mermaid')).default;
  // Black and white, plain SVG text (no HTML inside, so it can become a picture), and nothing that
  // reaches out: strict security, no clicks or scripts.
  m.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'neutral', htmlLabels: false, fontFamily: 'Arial, Helvetica, sans-serif', flowchart: { htmlLabels: false }, deterministicIds: true });
  mermaidLib = m;
  return m;
}
let seq = 0;
/** Draw Mermaid source: { svg } or { error }. */
export async function renderMermaid(source) {
  try {
    const m = await lib();
    await m.parse(source);
    const { svg } = await m.render(`mbe-mermaid-${++seq}`, source);
    return { svg };
  } catch (err) {
    document.querySelectorAll('[id^="dmbe-mermaid-"]').forEach((n) => n.remove()); // Mermaid's leftover error box
    return { error: String(err?.message || err).split('\n').slice(0, 4).join('\n') };
  }
}

/** Open the Mermaid editor. existing: { json, rel, pngRel } to edit, or null. Resolves with { png, json } paths or null. */
export function openMermaidEditor(existing = null) {
  return new Promise((resolve) => {
    let data = { kind: 'mybookeditor-mermaid', version: 1, source: MERMAID_SAMPLES[0][1] };
    try { if (existing?.json) data = { ...data, ...JSON.parse(existing.json) }; } catch { /* keep the sample */ }
    const src = h('textarea', { class: 'mm-src no-i18n', spellcheck: 'false', 'aria-label': 'Mermaid diagram text' });
    src.value = data.source;
    const view = h('div', { class: 'mm-view' });
    const err = h('pre', { class: 'mm-err', hidden: true });
    const sample = h('select', { 'aria-label': 'Start from an example' }, h('option', { value: '' }, 'Start from an example…'), MERMAID_SAMPLES.map(([l], i) => h('option', { value: String(i) }, l)));
    sample.addEventListener('change', () => { if (sample.value !== '') { src.value = MERMAID_SAMPLES[+sample.value][1]; sample.value = ''; draw(); } });
    let last = null, timer = 0, ticket = 0;
    async function draw() {
      const my = ++ticket;
      const r = await renderMermaid(src.value);
      if (my !== ticket) return;
      if (r.svg) { last = r.svg; view.innerHTML = r.svg; err.hidden = true; } // Mermaid's own output, strict mode
      else { err.textContent = r.error; err.hidden = false; }
    }
    src.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 350); });
    src.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') { e.preventDefault(); const { selectionStart: a, selectionEnd: b } = src; src.setRangeText('    ', a, b, 'end'); src.dispatchEvent(new Event('input')); }
    });
    async function save() {
      await draw();
      if (!last || !err.hidden) { toast('Fix the diagram first — the problem is shown under the picture', 'info', 2600); return; }
      const png = await svgToPng(last, 2);
      const res = await window.myBookEditor.writeDrawing({ rel: existing?.rel || null, pngRel: existing?.pngRel || null, json: JSON.stringify({ ...data, source: src.value }), png });
      close(res);
    }
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(null); }
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); save().catch((x) => toast(`Could not save the diagram: ${x.message || x}`, 'error')); }
    };
    const close = (val) => { clearTimeout(timer); overlay.remove(); document.removeEventListener('keydown', onKey, true); resolve(val); };
    const dlg = h('div', { class: 'dlg dr-dlg mm-dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Mermaid diagram' },
      h('div', { class: 'dr-head' }, h('h2', {}, icon('flow', 18), existing ? 'Edit Mermaid Diagram' : 'New Mermaid Diagram'), h('span', { class: 'spacer' }), sample),
      h('div', { class: 'mm-body' }, h('div', { class: 'mm-left' }, src, h('p', { class: 'hint' }, 'Write the diagram in Mermaid’s words — start from an example above. The picture updates as you type.')), h('div', { class: 'mm-right' }, view, err)),
      h('div', { class: 'btn-row' }, h('span', { class: 'hint' }, 'Saved as a picture every e-reader, printer and Word can show; the text is kept so you can change it later.'), h('span', { class: 'spacer' }),
        h('button', { class: 'btn', onclick: () => close(null) }, 'Cancel'),
        h('button', { class: 'btn primary', onclick: () => save().catch((x) => toast(`Could not save the diagram: ${x.message || x}`, 'error')) }, existing ? 'Update Diagram' : 'Insert Diagram')));
    const overlay = h('div', { class: 'overlay' }, dlg);
    document.body.append(overlay);
    requestAnimationFrame(() => { overlay.classList.add('in'); src.focus(); });
    document.addEventListener('keydown', onKey, true);
    draw();
  });
}
