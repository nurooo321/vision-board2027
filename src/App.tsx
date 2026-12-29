import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PageFlip } from 'page-flip';
import { ALL_STICKERS, Sticker } from './art';
import { makeSticker, type Shape } from './cutout';
import { MONTHS } from './content';
import { CAPS, photo as builtIn } from './photos';
import { Board, BOARD_STICKERS, Content, LAST, Page, PH, PW, SLOTS, Still, Wallpaper, useT } from './pages';
import { actions } from './actions';
import { addSticker, change, editSticker, loadPhotos, reset, saved, savePhoto, setText, shrink, toast, ui, undo, useSaved, useUi } from './store';
import { piano, rustle, wake } from './audio';
import { download, toPng } from './save';
import { UI } from './content';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const T = () => UI[saved.get().lang];
const even = (n: number) => n === 0 || n === LAST ? n : n - (n % 2 ? 0 : 1); // left page of the spread
const FILM = 40;

/** Our layer over page-flip: absolute timings, easing, grabbing a page mid-turn and reversing it. */
function tune(pf: any) {
  const render = pf.getRender(), fl = pf.getFlipController(); let dur = 1000; let waiters: (() => void)[] = [];
  const start = render.startAnimation.bind(render);
  render.startAnimation = (frames: (() => void)[], _d: number, end: () => void) => {
    const n = frames.length, full = pf.getState() === 'flipping'; const ease = (t: number) => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    const m = Math.max(2, Math.round(n)); const out = Array.from({ length: m }, (_, i) => frames[Math.min(n - 1, Math.round(ease(i / (m - 1)) * (n - 1)))]);
    start(out, full ? dur : Math.max(160, Math.min(700, n / (2 * render.getRect().pageWidth) * 1000)), end);
  };
  // On one page the drag direction decides which way the sheet goes, and a fifth of a page is enough to turn it
  let dx = 0, held: number | null = null; const one = () => render.getOrientation() === 'portrait';
  const byPoint = fl.getDirectionByPoint.bind(fl); fl.getDirectionByPoint = (q: any) => held ?? byPoint(q);
  const fold = fl.fold.bind(fl); fl.fold = (p: any) => { render.animation = null; dx = p.x - pf.mousePosition.x; held = one() ? (dx < 0 ? 0 : 1) : null; fold(p); held = null; };
  const stopMove = fl.stopMove.bind(fl); fl.stopMove = () => {
    const c = fl.getCalculation(); if (!c || !one() || pf.getState() !== 'user_fold') return stopMove();
    const r = render.getRect(), done = (c.getDirection() === 0 ? -dx : dx) > r.pageWidth * .2; fl.animateFlippingTo(c.getPosition(), { x: done ? -r.pageWidth : r.pageWidth, y: c.getCorner() === 'bottom' ? r.height : 0 }, done);
  };
  pf.getUI().swipeTimeout = 90;
  // corners: a small zone, so photos near the edge stay tappable
  fl.isPointOnCorners = (g: any) => { const r = render.getRect(), b = render.convertToBook(g), k = Math.min(64, r.pageWidth * .14), x0 = render.getOrientation() === 'portrait' ? r.pageWidth : 0; return b.x > x0 - 14 && b.x < r.width + 14 && b.y > 0 && b.y < r.height && (b.x < x0 + k || b.x > r.width - k) && (b.y < k || b.y > r.height - k); };
  const shadow = render.setShadowData.bind(render); const host = pf.getUI().getDistElement() as HTMLElement;
  render.setShadowData = (a: any, b: any, p: number, d: any) => { host.style.setProperty('--turn', String(p / 100)); shadow(a, b, p, d); };
  pf.on('changeState', (e: any) => { host.classList.toggle('turning', e.data !== 'read'); ui.set({ settled: e.data === 'read' || e.data === 'fold_corner' }); if (e.data === 'read') { const w = waiters; waiters = []; w.forEach(f => f()); } });
  const turn = (dir: 1 | -1, ms: number) => new Promise<void>(ok => {
    const cur = pf.getCurrentPageIndex(); if (dir > 0 ? cur >= LAST : cur <= 0) return ok();
    if (calm()) { pf[dir > 0 ? 'turnToNextPage' : 'turnToPrevPage'](); return ok(); }
    dur = ms; if (ui.get().sound) rustle(ms); dir > 0 ? pf.flipNext('bottom') : pf.flipPrev('bottom'); waiters.push(ok);
  });
  const reverse = (dir: 1 | -1) => { // the opposite arrow during a turn sends the sheet back
    const c = fl.getCalculation(); if (pf.getState() !== 'flipping' || !c || (c.getDirection() === 0 ? 1 : -1) === dir) return false;
    const pos = c.getPosition(), r = render.getRect(); render.animation = null; fl.animateFlippingTo(pos, { x: r.pageWidth, y: c.getCorner() === 'bottom' ? r.height : 0 }, false); return true;
  };
  const cover = (d: number) => { dur = d; };
  return { turn, reverse, cover };
}

export default function App() {
  const t = useT(), lang = useSaved(s => s.lang);
  const page = useUi(s => s.page), film = useUi(s => s.film), vertical = useUi(s => s.vertical), arrange = useUi(s => s.arrange), menu = useUi(s => s.menu), note = useUi(s => s.toast), photo = useUi(s => s.photo), picker = useUi(s => s.picker), settled = useUi(s => s.settled);
  const root = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), pf = useRef<any>(null), ctl = useRef<ReturnType<typeof tune>>(null as any);
  const [vp, setVp] = useState({ w: innerWidth, h: innerHeight }); const [cam, setCam] = useState<'fit' | 'left' | 'right'>('fit'); const [count, setCount] = useState(0); const [tools, setTools] = useState(false);
  const busy = useRef(0), clock = useRef(0), down = useRef({ x: 0, y: 0 });

  // ---- size ----
  const filming = film !== 'off', tall = filming && (vertical || vp.w < vp.h * .8);
  let fw = vp.w, fh = vp.h; if (tall && vp.w > vp.h * .5625) fw = Math.round(vp.h * .5625);
  const portrait = !filming && (vp.w < 860 || vp.w / vp.h < 1.05); const small = vp.w < 520;
  const side = portrait ? (small ? 12 : 44) : 46, topGap = portrait && small ? 44 : 14;
  const pw = Math.floor(tall ? Math.min(fw * .9, fh * .92 * PW / PH) : portrait ? Math.min(vp.w * .97 - side * 1.4, (vp.h * .94 - topGap - 14) * PW / PH) : Math.min((fw * .95 - side * 2) / 2, (fh * .92 - 24) * PW / PH)), ph = Math.round(pw * PH / PW), s = pw / PW;
  const closed = page === 0 && settled, back = page === LAST;

  useLayoutEffect(() => { const f = () => setVp({ w: root.current?.clientWidth || innerWidth, h: root.current?.clientHeight || innerHeight }); f(); const ro = new ResizeObserver(f); ro.observe(root.current!); return () => ro.disconnect(); }, []);

  useLayoutEffect(() => {
    const p = new (PageFlip as any)(host.current!, { width: pw, height: ph, size: 'fixed', showCover: true, usePortrait: true, autoSize: false, maxShadowOpacity: .28, mobileScrollSupport: true, disableFlipByClick: true, flippingTime: 1000, swipeDistance: 28, startZIndex: 10 });
    p.loadFromHTML(host.current!.parentElement!.querySelectorAll('.leaf')); pf.current = p; ctl.current = tune(p); host.current!.style.minWidth = host.current!.style.minHeight = '0';
    p.on('flip', (e: any) => ui.set(e.data === ui.get().page ? {} : { page: e.data, pick: null }));
    // Let taps on buttons and typing win over page turning
    const el = p.getUI().getDistElement() as HTMLElement; let onTap = false;
    const cap = (e: Event) => { const c = (e as TouchEvent).changedTouches?.[0] ?? (e as MouseEvent); down.current = { x: c.clientX, y: c.clientY }; const g = e.target as HTMLElement; onTap = !!g.closest('button,[data-tap]'); if (g.closest('[data-hold]') || ui.get().film !== 'off') e.stopPropagation(); };
    el.addEventListener('mousedown', cap, true); el.addEventListener('touchstart', cap, { capture: true, passive: true });
    // Claim real drags, or the browser stops sending cancelable moves halfway through
    el.addEventListener('touchmove', e => { const c = e.changedTouches[0]; if (e.cancelable && !(e.target as HTMLElement).closest('[data-hold]') && Math.hypot(c.clientX - down.current.x, c.clientY - down.current.y) > 6) e.preventDefault(); }, { passive: false });
    const stop = p.userStop.bind(p); p.userStop = (pos: any, sw: boolean) => { if (p.isUserTouch && !p.isUserMove && onTap) { p.isUserTouch = false; return; } if (p.isUserTouch && p.isUserMove && ui.get().sound) rustle(420); ctl.current.cover(900); stop(pos, sw); };
    (window as any).__book = p; loadPhotos(SLOTS);
  }, []); // the book mounts once and is resized in place

  useLayoutEffect(() => { const p = pf.current; if (!p) return; const g = p.getSettings(); g.width = pw; g.height = ph; if (p.getState() !== 'read') p.getRender().finishAnimation(); p.update(); ui.set({ portrait }); }, [pw, ph, portrait, filming]);

  // ---- a page lands: draw its heading, drop stickers, press tape ----
  useEffect(() => { if (!settled) return; const k = setTimeout(() => { const seen = { ...ui.get().seen, [page]: true as const }; if (!portrait && page > 0 && page < LAST) seen[page + 1] = true; ui.set({ seen }); }, 60); return () => clearTimeout(k); }, [page, settled, portrait]);

  // ---- moving about ----
  const go = async (target: number) => {
    const p = pf.current, mine = ++busy.current, two = p.getOrientation() === 'landscape'; if (two) target = even(target);
    for (;;) {
      const cur = p.getCurrentPageIndex(); if (mine !== busy.current || cur === target) return;
      const left = Math.abs(target - cur) / (two ? 2 : 1), dir = target > cur ? 1 : -1; const edge = cur === 0 || (dir > 0 && target === LAST && cur >= LAST - 2) || (target === 0 && cur <= 2);
      await ctl.current.turn(dir, left > 1.5 ? Math.max(150, Math.min(420, 2600 / left)) : edge ? 1500 : 1000);
      if (calm()) await wait(0);
    }
  };
  const step = (d: 1 | -1) => { if (ctl.current.reverse(d)) return; busy.current++; const c = pf.current.getCurrentPageIndex(); ctl.current.turn(d, (d > 0 && (c === 0 || c >= LAST - 1)) || (d < 0 && (c <= 1 || c === LAST)) ? 1500 : 1000); };
  const openLetter = () => { if (ui.get().letter) return; ui.set({ letter: true }); if (pf.current.getOrientation() === 'portrait' && pf.current.getCurrentPageIndex() === 31) setTimeout(() => go(32), calm() ? 300 : 1900); };

  // ---- PNG ----
  const save = async (what: 'spread' | 'board' | 'wall') => {
    ui.set({ menu: false }); toast(T().saving, 20000);
    try {
      await wait(60); const n = even(pf.current.getCurrentPageIndex()); let b: Blob, name: string;
      if (what === 'wall') { b = await toPng(<Wallpaper />, 540, 960); name = '2027-duvar-kagidi.png'; }
      else if (what === 'board') { b = await toPng(<Spread n={3} />, 1280, 820); name = '2027-pano.png'; }
      else if (n === 0 || n === LAST) { b = await toPng(<Page n={n} />, PW, PH); name = '2027-kapak.png'; }
      else { b = await toPng(<Spread n={n} />, 1280, 820); name = `2027-sayfa-${n}-${n + 1}.png`; }
      (window as any).__png = b; await download(b, name); toast(T().saved);
    } catch (e: any) { if (e?.code === 'declined') toast('', 1); else toast(T().failed, 5000); }
  };

  // ---- the 40-second film ----
  const run = useRef(0);
  const startFilm = async () => {
    const id = ++run.current; busy.current++; ui.set({ film: 'count', menu: false, photo: null, arrange: false, pick: null, picker: null, seen: {}, letter: false }); setTools(false); setCam('right'); clock.current = 0; wake();
    pf.current.getRender().finishAnimation(); await wait(30); pf.current.turnToPage(0);
    for (const n of [3, 2, 1]) { setCount(n); await wait(1000); if (id !== run.current) return; }
    setCount(0); ui.set({ film: 'play', seen: {} });
    const c = ctl.current, cue: [number, () => void][] = [[3, () => { setCam('left'); c.turn(1, 1500); }], [4.9, () => { setCam('fit'); c.turn(1, 1000); }]];
    for (let m = 0; m < 12; m++) cue.push([8.7 + m * 2, () => { setCam('left'); c.turn(1, 850); }], [10 + m * 2, () => setCam('right')]);
    cue.push([32.6, () => { setCam('left'); c.turn(1, 900); }], [33.8, () => setCam('right')], [35.1, () => { setCam('left'); c.turn(1, 850); }], [35.9, () => ui.set({ letter: true })], [36.5, () => setCam('right')], [37.8, () => { setCam('left'); c.turn(1, 1000); }]);
    let last = performance.now(), i = 0;
    const tick = (now: number) => {
      if (id !== run.current) return; if (ui.get().film === 'play') clock.current += Math.min(.25, (now - last) / 1000); last = now;
      while (i < cue.length && cue[i][0] <= clock.current) cue[i++][1]();
      if (clock.current >= FILM) { ui.set({ film: 'end' }); setTools(true); return; } requestAnimationFrame(tick);
    }; requestAnimationFrame(tick);
  };
  const exitFilm = () => { run.current++; setCount(0); setCam('fit'); ui.set({ film: 'off' }); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const pause = () => { const f = ui.get().film; if (f === 'play') { ui.set({ film: 'pause' }); setTools(true); } else if (f === 'pause') { ui.set({ film: 'play' }); setTools(false); } };
  const full = () => { document.fullscreenElement ? document.exitFullscreen().catch(() => {}) : document.documentElement.requestFullscreen?.().catch(() => {}); };

  Object.assign(actions, { open: () => go(1), go, film: startFilm, letter: openLetter, save, moved: (e: any) => e.detail > 0 && Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 8 });

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const f = ui.get().film; if (/INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      if (f !== 'off') { if (e.key === 'Escape') exitFilm(); if (e.key === ' ') { e.preventDefault(); pause(); } return; }
      if (e.key === 'Escape') { if (ui.get().picker) ui.set({ picker: null }); else ui.set({ menu: false, photo: null, arrange: false, pick: null }); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
      if (ui.get().photo || ui.get().picker) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); step(1); } if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); step(-1); }
      if (e.key === 'Home') go(0); if (e.key === 'End') go(LAST);
    }; addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });

  // ---- where the book sits ----
  const two = !portrait; let x = 0, zoom = 1;
  if (two) { if (tall && cam === 'fit') zoom = fw * .94 / (pw * 2 + 30); else if (tall) x = cam === 'left' ? pw / 2 : -pw / 2; if (!tall || cam !== 'fit') { if (page === 0 && settled) x = -pw / 2; if (page === LAST) x = pw / 2; } }
  const opening = page === 0 && !settled; if (opening && !tall) x = 0;
  const frac = page / LAST, stack = Math.max(5, 13 * Math.max(s, .6)); const month = page >= 5 && page <= 28 ? Math.floor((page - 5) / 2) : -1;
  const lw = two ? stack * frac : 0, rw = stack * (1 - frac);
  const showL = two && !(closed || opening), showR = !(two && back);
  return <div ref={root} className={'app' + (filming ? ' filming' : '') + (tall ? ' tall' : '') + (portrait ? ' single' : '') + (page > 0 && !back ? ' opened' : '') + (arrange ? ' arranging' : '')} onClick={e => { if (arrange && !(e.target as HTMLElement).closest('.stick,.arr,.veil')) ui.set({ pick: null }); if (film === 'play') { setTools(true); setTimeout(() => ui.get().film === 'play' && setTools(false), 2600); } }}>
    <div className="frame" style={{ width: fw, height: fh, ['--s' as any]: s }}>
      <div className="desk" aria-hidden="true"><i className="light" /><span className="d-tulips"><Sticker name="peony" /></span><span className="d-bow"><Sticker name="bow" /></span><span className="d-cup"><CupTop /></span></div>
      <div className="book" style={{ width: two ? pw * 2 : pw, height: ph, marginTop: portrait && small ? 26 : 0, transform: `translateX(${x}px) scale(${zoom})`, transitionDuration: opening || closed || back ? '1.5s' : filming ? '.8s' : '.9s' }}>
        <div className={'board-l' + (showL ? '' : ' off')} /><div className={'board-r' + (showR ? '' : ' off')} style={{ left: two ? '50%' : 0 }} />
        {two && <div className={'edges l' + (showL ? '' : ' off')} style={{ width: lw }} />}<div className={'edges r' + (showR && !back ? '' : ' off')} style={{ width: rw }} />
        {!filming && page > 0 && !back && <nav className="tabs" aria-label="12">{MONTHS.map((m, i) => { const past = two && 5 + i * 2 < page; return <button key={m.key} type="button" className={(past ? 'past' : '') + (i === month ? ' now' : '')} aria-label={m.name[lang]} aria-current={i === month ? 'page' : undefined}
          style={portrait && small ? { left: `${i * 100 / 12}%`, width: `${100 / 12}%`, ['--c' as any]: m.color } : { top: `${3 + i * 7.8}%`, ['--c' as any]: m.color }} onClick={() => go(5 + i * 2)}><span>{m.abbr[lang]}</span></button>; })}</nav>}
        <div className="flip" ref={host} /><div className="pool">{Array.from({ length: LAST + 1 }, (_, n) => <div key={n} className="leaf" data-density={n === 0 || n === LAST ? 'hard' : 'soft'}><Page n={n} /></div>)}</div>
        <div className={'sun' + (showL && !back || portrait && page > 0 && !back ? '' : ' off')} aria-hidden="true"><i /></div>
        {!filming && !back && page > 0 && <><button type="button" className="ribbon" aria-label={t.menu} aria-expanded={menu} onClick={() => ui.set({ menu: !menu })}><span>{t.mark}</span></button>
          {page > 1 && <button type="button" className="turn prev" aria-label={t.prev} onClick={() => step(-1)} />}<button type="button" className="turn next" aria-label={t.next} onClick={() => step(1)} /></>}
        {closed && <div className="ribbon tail" aria-hidden="true" />}
        {menu && <Menu go={go} />}
      </div>
      {arrange && !filming && <StickerBar />}{picker && <Picker page={page} two={two} />}
      {photo && <Polaroid key={photo} />}
      {count > 0 && <div className="count" key={count}>{count}</div>}
      {filming && tools && !count && <div className="reel" onClick={e => e.stopPropagation()}>{film !== 'end' && <button type="button" onClick={pause}>{film === 'pause' ? t.resume : t.pause}</button>}<button type="button" onClick={startFilm}>{t.replay}</button><button type="button" onClick={() => ui.set({ vertical: !vertical })}>{vertical ? t.wide : t.frame}</button><button type="button" onClick={full}>{t.full}</button><button type="button" onClick={exitFilm}>{t.exit}</button></div>}
      {note && <div className="toast" role="status">{note}</div>}
      <p className="sr" aria-live="polite">{page > 0 && page < LAST && !filming ? `${t.page} ${page}${month >= 0 ? ', ' + MONTHS[month].name[lang] : ''}` : ''}</p>
    </div>
  </div>;
}

const Spread = ({ n }: { n: number }) => <div className="pair"><Page n={n} /><Page n={n + 1} /></div>;
const CupTop = () => <svg viewBox="0 0 200 200"><ellipse cx="108" cy="112" rx="88" ry="86" fill="#7f5538" opacity=".14" /><circle cx="98" cy="98" r="86" fill="#fff" /><circle cx="98" cy="98" r="80" fill="#fbeae6" /><circle cx="98" cy="98" r="62" fill="#ecd2cb" /><path d="M146 116C176 108 198 128 186 148C176 162 154 152 140 134Z" fill="none" stroke="#f3c8cf" strokeWidth="13" /><circle cx="98" cy="98" r="55" fill="#f3c8cf" /><circle cx="98" cy="98" r="47" fill="#7c4e36" /><circle cx="98" cy="98" r="41" fill="#a9724d" /><path d="M98 126C72 108 70 88 82 82C92 78 97 86 98 92C99 86 104 78 114 82C126 88 124 108 98 126Z" fill="#f6e3cb" /><path d="M98 116C84 105 82 95 88 91C94 89 97 95 98 99C99 95 102 89 108 91C114 95 112 105 98 116Z" fill="#c99569" /><path d="M58 80C62 68 72 60 82 57" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".7" /></svg>;

const icon = (d: string) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
/** The strip under the book while stickers are being edited. */
function StickerBar() {
  const t = useT(), id = useUi(s => s.pick), e = useSaved(s => id ? s.stk[id] : undefined), n = useUi(s => s.undo);
  const size = (k: number) => { const s0 = e?.s ?? 1, s = Math.max(.45, Math.min(2.6, s0 * k)), el = document.querySelector<HTMLElement>(`.stick[data-id="${id}"]`); if (!id || !el) return; const w = el.offsetWidth, g = (w * s / s0 - w) / 2; change({ stk: { ...saved.get().stk, [id]: { ...e, s } }, pos: { ...saved.get().pos, [id]: { x: Math.round(el.offsetLeft - g), y: Math.round(el.offsetTop - g) } } }); };
  const turn = (d: number) => id && editSticker(id, { r: (e?.r ?? 0) + d });
  return <div className="arr">
    {id ? <><button type="button" className="main" onClick={() => ui.set({ picker: 'swap' })}>{t.swapS}</button>
      <button type="button" className="ic" aria-label={t.smaller} title={t.smaller} onClick={() => size(1 / 1.18)}>{icon('M5 12H19')}</button><button type="button" className="ic" aria-label={t.bigger} title={t.bigger} onClick={() => size(1.18)}>{icon('M5 12H19M12 5V19')}</button>
      <button type="button" className="ic" aria-label={t.turnL} title={t.turnL} onClick={() => turn(-12)}>{icon('M5 4V10H11M5.500 10A8 8 0 1 1 5 15')}</button><button type="button" className="ic" aria-label={t.turnR} title={t.turnR} onClick={() => turn(12)}>{icon('M19 4V10H13M18.500 10A8 8 0 1 0 19 15')}</button>
      <button type="button" className="ic" aria-label={t.del} title={t.del} onClick={() => { editSticker(id, { del: true }); ui.set({ pick: null }); }}>{icon('M4 7H20M9 7V4H15V7M6.500 7L7.500 20H16.500L17.500 7M10 11V16M14 11V16')}</button></>
      : <><span role="status">{t.dragHint}</span><button type="button" className="main" onClick={() => ui.set({ picker: 'add' })}>{t.addS}</button></>}
    {n > 0 && <button type="button" className="ic" aria-label={t.undo} title={t.undo} onClick={undo}>{icon('M9 5L4 10L9 15M4 10H14A5 5 0 0 1 14 20H10')}</button>}
    <button type="button" className="ok" onClick={() => ui.set({ arrange: false, pick: null })}>{t.arrangeOn}</button></div>;
}

function Picker({ page, two }: { page: number; two: boolean }) {
  const t = useT(), mode = useUi(s => s.picker), photos = useUi(s => s.photos); const [right, setRight] = useState(false), [cuts, setCuts] = useState<Partial<Record<Shape, string | null>> | null>(null); const ref = useRef<HTMLDivElement>(null);
  const mine = Object.keys(photos).filter(k => k.startsWith('stk.')).reverse(), close = () => ui.set({ picker: null });
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  const use = (n: string) => { const id = ui.get().pick; close(); if (mode === 'swap' && id) editSticker(id, { n }); else addSticker(two && right ? page + 1 : page, n); };
  const load = async (f?: File) => { if (!f) return; try { const out: Partial<Record<Shape, string | null>> = {}; for (const s of ['auto', 'circle', 'heart', 'plain'] as Shape[]) out[s] = await makeSticker(f, s); setCuts(out); ref.current?.scrollTo(0, 0); } catch { toast(t.failed); } };
  const keep = async (url: string) => { const n = 'stk.' + Date.now().toString(36); await savePhoto(n, url); use(n); };
  const trap = (e: React.KeyboardEvent) => { if (e.key !== 'Tab') return; const f = [...ref.current!.querySelectorAll<HTMLElement>('button,input')], i = f.indexOf(document.activeElement as HTMLElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } };
  const cell = (n: string) => <button type="button" key={n} aria-label={n.startsWith('stk.') ? t.mineT : n} onClick={() => use(n)}><Sticker name={n} /></button>;
  return <div className="veil" onClick={e => { if (e.target === e.currentTarget) close(); }}><div className="picker" ref={ref} role="dialog" aria-modal="true" aria-label={t.pickT} tabIndex={-1} onKeyDown={trap}>
    <header><h2>{cuts ? t.shapeT : t.pickT}</h2><button type="button" className="x" aria-label={t.close} onClick={close}>{icon('M5 5L19 19M19 5L5 19')}</button></header>
    {cuts ? <><div className="shapes">{(['auto', 'circle', 'heart', 'plain'] as Shape[]).map(s => cuts[s] && <button type="button" key={s} onClick={() => keep(cuts[s]!)}><img src={cuts[s]!} alt="" /><span>{t.shapes[s]}</span></button>)}</div>{!cuts.auto && <p>{t.noBg}</p>}<button type="button" className="btn" onClick={() => setCuts(null)}>{t.cancel}</button></>
      : <><label className="btn"><input id="ownsticker" type="file" accept="image/*" onChange={e => { load(e.target.files?.[0]); e.target.value = ''; }} />{t.upS}</label>
        {mode === 'add' && two && <div className="side">{[false, true].map(r => <button type="button" key={String(r)} aria-pressed={right === r} onClick={() => setRight(r)}>{r ? t.rightP : t.leftP}</button>)}</div>}
        {mine.length > 0 && <><h3>{t.mineT}</h3><div className="grid">{mine.map(cell)}</div></>}<h3>{t.readyT}</h3><div className="grid">{ALL_STICKERS.map(cell)}</div></>}
  </div></div>;
}

function Menu({ go }: { go: (n: number) => void }) {
  const t = useT(), arrange = useUi(s => s.arrange), n = useUi(s => s.undo), sound = useUi(s => s.sound), pno = useUi(s => s.piano); const [sure, setSure] = useState(false); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelector('button')?.focus({ preventScroll: true }); const f = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest('.menu,.ribbon')) ui.set({ menu: false }); }; addEventListener('pointerdown', f); return () => removeEventListener('pointerdown', f); }, []);
  const close = () => ui.set({ menu: false });
  return <div className="menu" ref={ref} role="group" aria-label={t.menu}>
    <button type="button" className="hot" onClick={() => actions.film()}>{t.play}</button>
    <button type="button" onClick={() => { close(); ui.set({ arrange: !arrange, pick: null }); }}>{arrange ? t.arrangeOn : t.arrange}</button>
    <button type="button" disabled={!n} onClick={undo}>{t.undo}</button>
    <button type="button" onClick={() => { if (!sure) return setSure(true); reset(); setSure(false); close(); toast(T().wasReset, 5000); }}>{sure ? t.resetSure : t.reset}</button>
    <button type="button" onClick={() => actions.save('spread')}>{t.saveSpread}</button><button type="button" onClick={() => actions.save('board')}>{t.saveBoard}</button>
    <button type="button" aria-pressed={sound} onClick={() => { ui.set({ sound: !sound }); if (!sound) rustle(600); }}>{t.sound}: {sound ? t.on : t.off}</button>
    <button type="button" aria-pressed={pno} onClick={() => { ui.set({ piano: !pno }); piano(!pno); }}>{t.piano}: {pno ? t.on : t.off}</button>
    <button type="button" onClick={() => change({ lang: saved.get().lang === 'tr' ? 'en' : 'tr' }, false)}>{t.lang}</button><button type="button" onClick={() => { close(); go(0); }}>{t.toCover}</button>
  </div>;
}

function Polaroid() {
  const t = useT(), lang = useSaved(s => s.lang), p = useUi(s => s.photo)!, own = useUi(s => s.photos[p]), cap = useSaved(s => s.texts['cap.' + p]) ?? CAPS[p][lang]; const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const was = document.activeElement as HTMLElement; ref.current?.focus({ preventScroll: true }); return () => was?.focus?.({ preventScroll: true }); }, []);
  const close = () => ui.set({ photo: null });
  const trap = (e: React.KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } if (e.key !== 'Tab') return; const f = [...ref.current!.querySelectorAll<HTMLElement>('button,input')]; const i = f.indexOf(document.activeElement as HTMLElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } };
  return <div className="veil" onClick={e => { if (e.target === e.currentTarget) close(); }}><div className="polaroid" ref={ref} role="dialog" aria-modal="true" aria-label={cap} tabIndex={-1} onKeyDown={trap}>
    <div className="pic"><img src={own ?? builtIn(p)} alt={cap} /></div>
    <input id="caption" className="capt" defaultValue={cap} maxLength={34} aria-label={t.edit} onBlur={e => { if (e.target.value.trim() !== cap) setText('cap.' + p, e.target.value); }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
    <div className="acts"><label className="btn"><input id="ownphoto" type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) try { await savePhoto(p, await shrink(f)); } catch { toast(t.failed); } }} />{t.own}</label>{own && <button type="button" onClick={() => savePhoto(p, null)}>{t.restore}</button>}<button type="button" onClick={close}>{t.close}</button></div>
  </div></div>;
}
