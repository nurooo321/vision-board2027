// Turns someone's own picture into a die-cut sticker, entirely in the browser.
export type Shape = 'auto' | 'circle' | 'heart' | 'plain';
const S = 340, PAD = 18;
const canvas = (w: number, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** Clears a plain background by flooding in from the edges. Returns null when there is no plain background. */
function clearBackground(c: HTMLCanvasElement) {
  const g = c.getContext('2d', { willReadFrequently: true })!, w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, n = w * h;
  let clear = 0; for (let i = 0; i < n; i++) if (d[i * 4 + 3] < 40) clear++;
  if (clear > n * .04) return c; // already a transparent PNG
  const edge: number[] = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  const med = [0, 1, 2].map(k => edge.map(i => d[i * 4 + k]).sort((a, b) => a - b)[edge.length >> 1]);
  const off = (i: number) => Math.hypot(d[i * 4] - med[0], d[i * 4 + 1] - med[1], d[i * 4 + 2] - med[2]);
  const step = (a: number, b: number) => Math.hypot(d[a * 4] - d[b * 4], d[a * 4 + 1] - d[b * 4 + 1], d[a * 4 + 2] - d[b * 4 + 2]);
  const gone = new Uint8Array(n), q: number[] = []; for (const i of edge) if (!gone[i] && off(i) < 46) { gone[i] = 1; q.push(i); }
  while (q.length) { const i = q.pop()!, x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !gone[j] && off(j) < 74 && step(i, j) < 22) { gone[j] = 1; q.push(j); } }
  let cut = 0; for (let i = 0; i < n; i++) if (gone[i]) { d[i * 4 + 3] = 0; cut++; }
  if (cut < n * .1 || cut > n * .96) return null;
  g.putImageData(im, 0, 0); return c;
}
function heart(g: CanvasRenderingContext2D, s: number) { g.beginPath(); g.moveTo(s * .5, s * .95); g.bezierCurveTo(-s * .16, s * .5, s * .02, s * .02, s * .28, s * .05); g.bezierCurveTo(s * .4, s * .06, s * .47, s * .14, s * .5, s * .24); g.bezierCurveTo(s * .53, s * .14, s * .6, s * .06, s * .72, s * .05); g.bezierCurveTo(s * .98, s * .02, s * 1.16, s * .5, s * .5, s * .95); }

export async function makeSticker(file: Blob, shape: Shape): Promise<string | null> {
  const url = URL.createObjectURL(file), im = new Image(); im.src = url; try { await im.decode(); } finally { URL.revokeObjectURL(url); }
  const iw = im.naturalWidth, ih = im.naturalHeight, inner = S - PAD * 2; let c: HTMLCanvasElement | null;
  if (shape === 'circle' || shape === 'heart') {
    c = canvas(inner); const g = c.getContext('2d')!; if (shape === 'heart') heart(g, inner); else { g.beginPath(); g.arc(inner / 2, inner / 2, inner / 2, 0, 7); } g.clip();
    const k = inner / Math.min(iw, ih); g.drawImage(im, (inner - iw * k) / 2, (inner - ih * k) / 2, iw * k, ih * k);
  } else {
    const k = inner / Math.max(iw, ih); c = canvas(Math.max(8, Math.round(iw * k)), Math.max(8, Math.round(ih * k))); const g = c.getContext('2d', { willReadFrequently: true })!;
    if (shape === 'plain') { g.beginPath(); g.roundRect(0, 0, c.width, c.height, 14); g.clip(); } g.drawImage(im, 0, 0, c.width, c.height);
    if (shape === 'auto') c = clearBackground(c);
  }
  if (!c) return null;
  // trim, then lay it on white paper with a soft shadow
  const a = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (a[(y * c.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 <= x0) return null; const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = inner / Math.max(bw, bh), w = bw * k, h = bh * k, ox = (S - w) / 2, oy = (S - h) / 2;
  const art = canvas(S); art.getContext('2d')!.drawImage(c, x0, y0, bw, bh, ox, oy, w, h);
  const edge = canvas(S), e = edge.getContext('2d')!; for (let i = 0; i < 40; i++) e.drawImage(art, Math.cos(i / 40 * 6.2832) * 8, Math.sin(i / 40 * 6.2832) * 8); e.globalCompositeOperation = 'source-in'; e.fillStyle = '#fffdf9'; e.fillRect(0, 0, S, S);
  const out = canvas(S), o = out.getContext('2d')!; o.shadowColor = 'rgba(70,40,30,.36)'; o.shadowBlur = 5; o.shadowOffsetY = 4; o.shadowOffsetX = 1; o.drawImage(edge, 0, 0); o.shadowColor = 'transparent'; o.drawImage(art, 0, 0);
  return out.toDataURL('image/webp', .86);
}
