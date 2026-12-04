// Wear and tear on a Journal-view page: a coffee ring, a cigarette burn, worn holes, a torn edge, a rip
// and curled corners. Each is drawn as SVG over the page, roughened with a little noise so no two look
// alike. Where (and, for wear chosen for the whole journal, whether) each appears is decided by the
// page's own seed, so a page looks the same every time it's drawn.

/** A steady random sequence from a text key (mulberry32). */
export function rng(key) {
  let h = 1779033703 ^ String(key).length;
  for (const c of String(key)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// How often each kind turns up on a page when it's chosen for every page (always, when chosen for that page).
const CHANCE = { coffee: 0.35, burn: 0.18, holes: 0.22, torn: 0.3, rip: 0.18, curl: 0.45 };
const DESK = 'var(--surface-2, #ececef)';
// What shows through a hole in the middle of a page: the page underneath, in its shadow.
const UNDER = 'color-mix(in srgb, var(--nb-paper, #fff) 70%, #6f6a62)';
const PAPER = 'var(--nb-paper, #ffffff)';
let uid = 0;
const f2 = (n) => n.toFixed(1);

/** A filter that roughens an edge: fractal noise pushing the shape about by `scale` pixels. */
const rough = (id, seed, freq, scale, blur = 0) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>${blur ? `<feGaussianBlur stdDeviation="${blur}"/>` : ''}</filter>`;

function coffee(r) {
  const id = `wc${++uid}`, seed = Math.floor(r() * 999);
  const S = 150 + r() * 70, c = S / 2, rad = S * 0.36;
  const dx = (r() - 0.5) * rad * 0.35, dy = (r() - 0.5) * rad * 0.35;
  const from = r() * 360;
  const drops = Array.from({ length: 2 + Math.floor(r() * 4) }, () => {
    const a = r() * Math.PI * 2, d = rad * (1.05 + r() * 0.35);
    return `<circle cx="${f2(c + Math.cos(a) * d)}" cy="${f2(c + Math.sin(a) * d)}" r="${f2(1 + r() * 3)}" fill="rgba(112,64,22,${(0.2 + r() * 0.25).toFixed(2)})"/>`;
  }).join('');
  return { w: S, h: S, x: 8 + r() * 62, y: 4 + r() * 70, svg: `<defs>${rough(`${id}f`, seed, 0.03, S * 0.07, 0.5)}
<radialGradient id="${id}g"><stop offset="0" stop-color="rgb(160,104,48)" stop-opacity=".10"/><stop offset=".78" stop-color="rgb(160,104,48)" stop-opacity=".15"/><stop offset=".92" stop-color="rgb(128,74,28)" stop-opacity=".2"/><stop offset=".975" stop-color="rgb(100,55,18)" stop-opacity=".55"/><stop offset="1" stop-color="rgb(100,55,18)" stop-opacity="0"/></radialGradient></defs>
<g filter="url(#${id}f)" transform="rotate(${f2(from)} ${f2(c)} ${f2(c)})"><circle cx="${f2(c)}" cy="${f2(c)}" r="${f2(rad)}" fill="url(#${id}g)"/>
<circle cx="${f2(c + dx)}" cy="${f2(c + dy)}" r="${f2(rad * 0.97)}" fill="none" stroke="rgb(110,62,22)" stroke-opacity=".28" stroke-width="1.6" stroke-dasharray="${f2(rad * 2.4)} ${f2(rad * 4)}"/>${drops}</g>` };
}

function burn(r) {
  const id = `wb${++uid}`, seed = Math.floor(r() * 999);
  const S = 70 + r() * 30, c = S / 2;
  const flecks = Array.from({ length: 4 + Math.floor(r() * 4) }, () => {
    const a = r() * Math.PI * 2, d = S * (0.16 + r() * 0.16);
    return `<circle cx="${f2(c + Math.cos(a) * d)}" cy="${f2(c + Math.sin(a) * d)}" r="${f2(0.6 + r() * 1.3)}" fill="rgba(70,66,62,.55)"/>`;
  }).join('');
  return { w: S, h: S, x: 10 + r() * 70, y: 8 + r() * 76, svg: `<defs>${rough(`${id}a`, seed, 0.09, S * 0.16, 1.2)}${rough(`${id}b`, seed + 7, 0.12, S * 0.12)}
<radialGradient id="${id}h"><stop offset="0" stop-color="rgb(45,22,8)" stop-opacity=".85"/><stop offset=".4" stop-color="rgb(92,48,16)" stop-opacity=".6"/><stop offset=".7" stop-color="rgb(150,92,38)" stop-opacity=".28"/><stop offset="1" stop-color="rgb(170,120,60)" stop-opacity="0"/></radialGradient></defs>
<circle cx="${f2(c)}" cy="${f2(c)}" r="${f2(S * 0.44)}" fill="url(#${id}h)" filter="url(#${id}a)"/>
<g filter="url(#${id}b)"><circle cx="${f2(c)}" cy="${f2(c)}" r="${f2(S * 0.15)}" fill="#1a110b"/><circle cx="${f2(c)}" cy="${f2(c)}" r="${f2(S * 0.1)}" style="fill:${UNDER}"/></g>${flecks}` };
}

function holes(r) {
  const id = `wh${++uid}`, seed = Math.floor(r() * 999);
  const W = 200, H = 150;
  const list = Array.from({ length: 1 + Math.floor(r() * 3) }, () => ({ x: 20 + r() * (W - 40), y: 20 + r() * (H - 40), rr: 6 + r() * 7 }));
  // Each: a worn, ragged hole — a lighter fuzz of torn fibers round it, the page below in shadow inside.
  return { w: W, h: H, x: 12 + r() * 66, y: 6 + r() * 78, svg: `<defs>${rough(`${id}f`, seed, 0.22, 5)}${rough(`${id}g`, seed + 3, 0.6, 3, 0.4)}
<radialGradient id="${id}s"><stop offset=".55" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>${list.map((o) => `<g><circle cx="${f2(o.x)}" cy="${f2(o.y)}" r="${f2(o.rr * 1.9)}" fill="rgba(120,100,70,.10)" filter="url(#${id}g)"/>
<circle cx="${f2(o.x)}" cy="${f2(o.y)}" r="${f2(o.rr + 1.4)}" style="fill:${PAPER}" stroke="rgba(0,0,0,.12)" stroke-width=".8" filter="url(#${id}g)"/>
<g filter="url(#${id}f)"><circle cx="${f2(o.x)}" cy="${f2(o.y)}" r="${f2(o.rr)}" style="fill:${UNDER}"/><circle cx="${f2(o.x + o.rr * 0.25)}" cy="${f2(o.y + o.rr * 0.3)}" r="${f2(o.rr * 0.8)}" fill="url(#${id}s)"/></g></g>`).join('')}` };
}

/** A jagged line from (0, y0) across `len`, wandering ±amp. */
function jag(r, len, y0, amp, step = 9) {
  const pts = [];
  for (let x = 0; x <= len; x += step * (0.5 + r())) pts.push([x, y0 + (r() - 0.5) * amp * 2]);
  pts.push([len, y0 + (r() - 0.5) * amp * 2]);
  return pts;
}

function torn(r) {
  const id = `wt${++uid}`, seed = Math.floor(r() * 999);
  const L = 1000, D = 40;
  const pts = jag(r, L, 16 + r() * 6, 8 + r() * 6, 6);
  // A missing bite out of the edge, here and there.
  const bite = r() < 0.6 ? Math.floor(r() * pts.length) : -1;
  if (bite > 0) for (let i = Math.max(0, bite - 3); i < Math.min(pts.length, bite + 3); i++) pts[i][1] -= 6 + r() * 6;
  const line = pts.map(([x, y]) => `${f2(x)},${f2(y)}`).join(' ');
  return { edge: r() < 0.7 ? 'bottom' : 'right', svg: `<defs>${rough(`${id}f`, seed, 0.18, 3.5)}</defs><g filter="url(#${id}f)">
<polyline points="${line}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="3" transform="translate(0,-1.5)"/>
<polyline points="${line}" fill="none" stroke="rgba(120,100,70,.25)" stroke-width="5" transform="translate(0,-3.5)"/>
<polygon points="0,${D} ${line} ${L},${D}" style="fill:${DESK}"/>
<polyline points="${line}" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="1.1" stroke-dasharray="3 2 6 2"/></g>`, viewBox: `0 0 ${L} ${D}` };
}

function rip(r) {
  const id = `wr${++uid}`, seed = Math.floor(r() * 999);
  const L = 400, H = 60, mid = H / 2;
  const path = jag(r, L, mid, 6 + r() * 6, 14);
  const gap = (x) => Math.max(0, 11 * (1 - x / L) ** 1.3); // widest at the page's edge
  const side = r() < 0.5 ? 'right' : 'left';
  const fx = (x) => (side === 'right' ? L - x : x); // from the right edge: drawn the other way round
  const top = path.map(([x, y]) => [fx(x), y - gap(x)]), bot = path.map(([x, y]) => [fx(x), y + gap(x) * (0.5 + r() * 0.5)]);
  const poly = [...top, ...bot.reverse()].map(([x, y]) => `${f2(x)},${f2(y)}`).join(' ');
  const shade = top.map(([x, y]) => `${f2(x)},${f2(y)}`).join(' ');
  return { side, y: 12 + r() * 70, tilt: (r() - 0.5) * 30, len: 28 + r() * 22, svg: `<defs>${rough(`${id}f`, seed, 0.2, 3)}</defs><g filter="url(#${id}f)">
<polyline points="${shade}" fill="none" stroke="rgba(0,0,0,.22)" stroke-width="2.5" transform="translate(0,-1.5)"/>
<polygon points="${poly}" style="fill:${UNDER}"/>
<polyline points="${shade}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.6" transform="translate(0,1.2)"/>
<polyline points="${shade}" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="1.2" transform="translate(0,-0.6)"/></g>`, viewBox: `0 0 ${L} ${H}` };
}

function curl(r, corner) {
  const id = `wl${++uid}`;
  const S = 70 + r() * 50, a = S * (0.72 + r() * 0.2);
  const bend = a * (0.18 + r() * 0.12);
  // Drawn for the bottom-right corner, then turned to its own corner. The flap is the page's back,
  // folded over along a curve; the corner it came from shows the desk.
  const flap = `M${f2(S)} ${f2(S - a)} Q${f2(S - a * 0.45 - bend)} ${f2(S - a * 0.45 - bend)} ${f2(S - a)} ${f2(S)} Q${f2(S - a * 0.55)} ${f2(S - a * 0.55)} ${f2(S)} ${f2(S - a)}Z`;
  const flip = { br: '', bl: `translate(${f2(S)},0) scale(-1,1)`, tr: `translate(0,${f2(S)}) scale(1,-1)`, tl: `translate(${f2(S)},${f2(S)}) scale(-1,-1)` }[corner];
  return { w: S, h: S, corner, svg: `<defs><linearGradient id="${id}g" x1="1" y1="1" x2="0" y2="0"><stop offset="0" style="stop-color:color-mix(in srgb, ${PAPER} 80%, #3d372d)"/><stop offset=".35" style="stop-color:color-mix(in srgb, ${PAPER} 94%, #000)"/><stop offset=".75" style="stop-color:color-mix(in srgb, ${PAPER} 78%, #5c5446)"/><stop offset="1" style="stop-color:color-mix(in srgb, ${PAPER} 60%, #3d372d)"/></linearGradient>
<filter id="${id}s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="-3" dy="-3" stdDeviation="3.5" flood-opacity=".38"/></filter></defs>
<g transform="${flip}"><path d="M${f2(S)} ${f2(S - a)}L${f2(S)} ${f2(S)}L${f2(S - a)} ${f2(S)}Z" style="fill:${DESK}"/><path d="${flap}" fill="url(#${id}g)" filter="url(#${id}s)"/></g>` };
}

/**
 * The wear for one page, as markup for the page's overlay. `wear`: the kinds chosen; `always`: true
 * when they were chosen for this page itself (else each turns up only now and then).
 */
export function wearMarkup(wear, key, always = false) {
  if (!wear?.length) return '';
  const r = rng(`wear:${key}`);
  const show = (k) => wear.includes(k) && (always || r() < CHANCE[k]);
  const out = [];
  const box = (o, cls) => `<svg class="jw ${cls}" style="left:${f2(o.x)}%;top:${f2(o.y)}%;width:${f2(o.w)}px;height:${f2(o.h)}px;margin:${f2(-o.h / 2)}px 0 0 ${f2(-o.w / 2)}px" viewBox="0 0 ${f2(o.w)} ${f2(o.h)}" aria-hidden="true">${o.svg}</svg>`;
  if (show('coffee')) { out.push(box(coffee(r), 'jw-coffee')); if (r() < 0.25) out.push(box(coffee(r), 'jw-coffee')); }
  if (show('burn')) out.push(box(burn(r), 'jw-burn'));
  if (show('holes')) out.push(box(holes(r), 'jw-holes'));
  if (show('torn')) {
    const t = torn(r);
    out.push(t.edge === 'bottom'
      ? `<svg class="jw jw-torn" style="left:0;right:0;bottom:-1px;width:100%;height:34px" viewBox="${t.viewBox}" preserveAspectRatio="none" aria-hidden="true">${t.svg}</svg>`
      : `<svg class="jw jw-torn" style="top:0;right:-1px;width:34px;height:100%" viewBox="0 0 40 1000" preserveAspectRatio="none" aria-hidden="true"><g transform="matrix(0 1 1 0 0 0)">${t.svg}</g></svg>`);
  }
  if (show('rip')) {
    const o = rip(r);
    out.push(`<svg class="jw jw-rip" style="${o.side}:-2px;top:${f2(o.y)}%;width:${f2(o.len)}%;height:60px;transform:rotate(${f2(o.tilt)}deg);transform-origin:${o.side === 'right' ? '100%' : '0'} 50%" viewBox="${o.viewBox}" preserveAspectRatio="none" aria-hidden="true">${o.svg}</svg>`);
  }
  if (show('curl')) {
    // One corner, sometimes two; mostly the outside corners, away from the binding.
    const corners = ['br', 'tr', 'br', 'bl', 'tr'];
    const first = corners[Math.floor(r() * corners.length)];
    const list = [first, ...(r() < 0.3 ? [first === 'br' ? 'tr' : 'br'] : [])];
    for (const c of list) {
      const o = curl(r, c);
      const pos = { br: 'right:0;bottom:0', bl: 'left:0;bottom:0', tr: 'right:0;top:0', tl: 'left:0;top:0' }[c];
      out.push(`<svg class="jw jw-curl" style="${pos};width:${f2(o.w)}px;height:${f2(o.h)}px" viewBox="0 0 ${f2(o.w)} ${f2(o.h)}" aria-hidden="true">${o.svg}</svg>`);
    }
  }
  return out.join('');
}
