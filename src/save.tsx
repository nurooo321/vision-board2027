import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import type { ReactNode } from 'react';
import { Still } from './pages';

// The raw text: serialised rules lose shorthand fonts that use variables
const css = () => [...document.querySelectorAll('style')].map(s => s.textContent).join('\n');

/** Draws the same React pages, without any controls, into a real PNG. */
export async function toPng(node: ReactNode, w: number, h: number, scale = 2): Promise<Blob> {
  const box = document.createElement('div'); const root = createRoot(box);
  flushSync(() => root.render(<Still.Provider value={true}><div className="shot" style={{ width: w, height: h }}>{node}</div></Still.Provider>));
  box.querySelectorAll('button,input,textarea').forEach(b => { const d = document.createElement('div'); d.className = b.className; d.setAttribute('style', b.getAttribute('style') || ''); d.append(...b.childNodes); b.replaceWith(d); });
  const xml = new XMLSerializer().serializeToString(box.firstElementChild!); root.unmount();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}"><foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml"><style>${css().replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${xml}</div></foreignObject></svg>`;
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode();
  const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const g = c.getContext('2d')!;
  // Safari needs a moment before embedded fonts and photos appear in the second paint
  for (let i = 0; i < 2; i++) { g.clearRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); await new Promise(r => setTimeout(r, 160)); }
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('empty')), 'image/png'));
}

let dl: any; const claude = (window as any).claude;
if (claude?.use) claude.use('downloads').then((d: any) => { dl = d; }).catch(() => {});
export async function download(data: Blob, filename: string) {
  if (claude?.use) { dl ??= await claude.use('downloads'); if (!dl) throw new Error('unavailable'); await dl.save({ filename, data }); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
