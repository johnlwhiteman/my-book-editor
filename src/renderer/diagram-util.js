// Diagrams (Mermaid and flowcharts) are kept like drawings: their source as JSON in assets/, and a
// picture of them (PNG) that every preview, e-reader, printer and Word can show.

/** An SVG document (text) as PNG bytes, `scale` times its size, on a transparent background. */
export async function svgToPng(svgText, scale = 2) {
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const svg = doc.documentElement;
  if (!svg || svg.nodeName.toLowerCase() !== 'svg') throw new Error('Not an SVG picture');
  // The size: the viewBox, else width and height.
  const vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
  let w = vb.length === 4 && vb[2] > 0 ? vb[2] : parseFloat(svg.getAttribute('width')) || 800;
  let hh = vb.length === 4 && vb[3] > 0 ? vb[3] : parseFloat(svg.getAttribute('height')) || 600;
  const big = Math.max(w, hh);
  if (big > 4000) { w = (w * 4000) / big; hh = (hh * 4000) / big; }
  svg.setAttribute('width', String(w));
  svg.setAttribute('height', String(hh));
  svg.removeAttribute('style');
  if (!svg.getAttribute('xmlns')) svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const text = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'sync';
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('The diagram could not be drawn')); img.src = url; });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(hh * scale));
    const c = canvas.getContext('2d');
    c.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
    if (!blob) throw new Error('The diagram could not be saved as a picture');
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}
