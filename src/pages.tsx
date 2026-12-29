import { createContext, memo, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Sticker } from './art';
import { MONTHS, UI, type Month } from './content';
import { CAPS, photo } from './photos';
import { change, editSticker, saved, setText, toggle, ui, useSaved, useUi } from './store';
import { actions } from './actions';

export const PW = 640, PH = 820, LAST = 33;
export const Still = createContext(false); // true while drawing a PNG: no controls, everything visible
export const useT = () => UI[useSaved(s => s.lang)];

// ---------- small pieces ----------
/** Text you can tap to rewrite. Empty text goes back to the original. */
function Ed({ id, def, max = 60, multi, cls = '', ph, label }: { id: string; def: string; max?: number; multi?: boolean; cls?: string; ph?: string; label?: string }) {
  const t = useT(), still = useContext(Still), v = useSaved(s => s.texts[id]) ?? def;
  const [on, setOn] = useState(false); const ref = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  useEffect(() => { if (on) { ref.current?.focus(); ref.current?.select(); } }, [on]);
  if (still) return <span className={'ed ' + cls}>{v || '\u00a0'}</span>;
  if (!on) return <span className={'ed ' + cls + (v ? '' : ' empty')} role="button" tabIndex={0} data-tap aria-label={`${t.edit}: ${v || label || ph || ''}`}
    onClick={e => { if (!actions.moved(e)) setOn(true); }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setOn(true); } }}>{v || ph}</span>;
  const done = (keep: boolean) => { const n = ref.current?.value ?? ''; setOn(false); if (keep && n.trim() !== v) setText(id, n.trim() === def ? '' : n); };
  const props = { ref, id: 'ed-' + id.replace(/\W/g, '-'), className: 'ed on ' + cls, defaultValue: v, maxLength: max, 'data-hold': true, 'aria-label': label || v || ph, onBlur: () => done(true),
    onKeyDown: (e: React.KeyboardEvent) => { e.stopPropagation(); if (e.key === 'Escape') done(false); if (e.key === 'Enter' && (!multi || e.metaKey || e.ctrlKey)) { e.preventDefault(); done(true); } } };
  return multi ? <textarea {...props} /> : <input {...props} placeholder={ph} />;
}

type Box = [number, number, number, number, number]; // x y w h angle
const at = ([x, y, w, h, r]: Box): CSSProperties => ({ left: x, top: y, width: w, height: h, ['--r' as any]: `${r}deg` });

function Photo({ id, box, tape, over }: { id: string; box: Box; tape?: string; over?: ReactNode }) {
  const lang = useSaved(s => s.lang), own = useUi(s => s.photos[id]), text = useSaved(s => s.texts['cap.' + id]);
  const c = text ?? CAPS[id][lang];
  return <button type="button" className="photo" style={at(box)} data-tap aria-label={c} onClick={e => { if (!actions.moved(e) && !ui.get().arrange) ui.set({ photo: id }); }}>
    <span className="pic"><img src={own ?? photo(id)} alt="" draggable={false} />{!own && over}</span>{tape && <b className={'tape ' + tape} />}
  </button>;
}

function Stick({ id, name, box, d = 0 }: { id: string; name: string; box: [number, number, number, number]; d?: number }) {
  const pos = useSaved(s => s.pos[id]), mine = useSaved(s => s.stk[id]), arrange = useUi(s => s.arrange), picked = useUi(s => s.pick === id), still = useContext(Still); const ref = useRef<HTMLDivElement>(null);
  const [x0, y0, base, r0] = box, size = Math.round(base * (mine?.s ?? 1)), r = r0 + (mine?.r ?? 0), grow = (size - base) / 2, x = pos?.x ?? x0 - grow, y = pos?.y ?? y0 - grow;
  const put = (nx: number, ny: number) => change({ pos: { ...saved.get().pos, [id]: { x: Math.round(Math.max(-20, Math.min(PW - size + 20, nx))), y: Math.round(Math.max(-20, Math.min(PH - size + 20, ny))) } } });
  const live = arrange && !still;
  if (mine?.del) return null;
  return <div ref={ref} className={'stick' + (live ? ' live' : '') + (live && picked ? ' picked' : '')} data-id={id} data-hold={live || undefined} data-tap tabIndex={live ? 0 : undefined} role={live ? 'button' : undefined} aria-label={live ? name : undefined} aria-pressed={live ? picked : undefined}
    onFocus={live ? () => ui.set({ pick: id }) : undefined}
    onClick={still ? undefined : e => { if (actions.moved(e) && !arrange) return; e.stopPropagation(); ui.set({ arrange: true, pick: id, menu: false }); }}
    style={{ left: x, top: y, width: size, height: size, ['--r' as any]: `${r}deg`, ['--d' as any]: `${d * 70}ms` }}
    onKeyDown={live ? e => { const m: Record<string, [number, number]> = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }; if (m[e.key]) { e.preventDefault(); e.stopPropagation(); put(x + m[e.key][0], y + m[e.key][1]); } if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); editSticker(id, { del: true }); ui.set({ pick: null }); } } : undefined}
    onPointerDown={live ? e => {
      const el = ref.current!, k = el.offsetParent!.getBoundingClientRect().width / PW, sx = e.clientX, sy = e.clientY; el.setPointerCapture(e.pointerId); el.classList.add('held'); let nx = x, ny = y;
      const mv = (m: PointerEvent) => { nx = x + (m.clientX - sx) / k; ny = y + (m.clientY - sy) / k; el.style.left = nx + 'px'; el.style.top = ny + 'px'; };
      const up = () => { el.classList.remove('held'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if (nx !== x || ny !== y) put(nx, ny); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    } : undefined}><Sticker name={mine?.n ?? name} /></div>;
}
/** Stickers someone added to this page themselves. */
function Added({ n }: { n: number }) { const ids = useSaved(s => s.add[n]); return <>{ids?.map(id => <Stick key={id} id={id} name="heart" box={[240, 320, 150, 0]} />)}</>; }
const Scrap = ({ box, kind, c }: { box: Box; kind: string; c: string }) => <div className={'scrap ' + kind} style={{ ...at(box), ['--c' as any]: c }} />;
const Torn = ({ box, children, cls = '' }: { box: Box; children: ReactNode; cls?: string }) => <div className={'torn ' + cls} style={at(box)}><div>{children}</div></div>;

// ---------- collages ----------
interface Lay { f: Box; b: Box; c: Box; n: Box; s: [number, number, number, number][]; bg: [Box, Box] }
const LAYS: Lay[] = [
  { f: [36, 56, 370, 446, -3], b: [396, 92, 212, 262, 6], c: [350, 502, 252, 268, -5], n: [34, 560, 330, 156, 4], s: [[424, 352, 142, 8], [8, 452, 128, -9], [306, 14, 106, 7], [540, 24, 88, -6], [262, 694, 112, 6], [26, 704, 100, -8]], bg: [[300, 20, 320, 480, 4], [20, 470, 420, 320, -3]] },
  { f: [220, 300, 380, 440, 4], b: [34, 44, 256, 304, -6], c: [322, 40, 276, 238, 5], n: [22, 384, 232, 176, -4], s: [[252, 236, 122, -7], [36, 578, 160, 6], [524, 252, 98, 9], [176, 690, 112, -5], [512, 696, 114, 8], [10, 330, 82, -8]], bg: [[20, 330, 340, 460, -4], [270, 20, 350, 300, 3]] },
  { f: [104, 34, 430, 390, 3], b: [34, 452, 270, 300, -5], c: [334, 484, 268, 282, 6], n: [152, 390, 336, 116, -3], s: [[14, 24, 134, -8], [506, 48, 116, 7], [16, 334, 116, 6], [512, 360, 116, -9], [258, 690, 120, 5], [548, 706, 84, -6]], bg: [[20, 40, 300, 420, -5], [270, 420, 350, 370, 4]] },
  { f: [34, 296, 360, 464, -4], b: [330, 44, 272, 310, 5], c: [44, 40, 268, 232, -7], n: [372, 382, 244, 170, 4], s: [[402, 572, 186, -5], [268, 226, 108, 8], [540, 324, 88, -7], [10, 236, 92, 6], [330, 704, 98, 9], [556, 16, 74, -8]], bg: [[300, 330, 320, 460, 3], [20, 20, 330, 300, 5]] },
  { f: [150, 184, 374, 440, -3], b: [30, 36, 244, 256, 7], c: [382, 560, 222, 220, 6], n: [312, 48, 300, 140, -4], s: [[20, 304, 138, -8], [508, 208, 116, 7], [36, 604, 188, -5], [250, 668, 116, 9], [516, 432, 108, -6], [246, 18, 86, 8]], bg: [[270, 30, 350, 360, 4], [20, 420, 400, 360, -4]] },
  { f: [42, 38, 340, 424, 5], b: [378, 258, 230, 300, -6], c: [54, 510, 330, 254, -3], n: [362, 64, 254, 164, 4], s: [[326, 432, 124, -8], [410, 576, 200, 5], [10, 420, 108, 7], [544, 208, 86, -9], [312, 18, 84, 6], [16, 706, 104, -6]], bg: [[280, 30, 340, 520, -3], [20, 440, 440, 350, 3]] },
];
const flip = (b: number[]) => { const c = [...b]; c[0] = PW - b[0] - b[2]; c[c.length - 1] = -b[b.length - 1]; return c as any; };
const TAPES = ['gingham', 'plain', 'dots', 'stripe'];

const Collage = memo(function Collage({ m, i }: { m: Month; i: number }) {
  const lang = useSaved(s => s.lang); const L = LAYS[i % 6], z = i >= 6 ? flip : (b: any) => b;
  return <div className="sheet" style={{ background: m.tint }}>
    <Scrap box={z(L.bg[0])} kind={m.pattern} c={m.color} /><Scrap box={z(L.bg[1])} kind="lines" c={m.color} />
    <Photo id={m.key + '.b'} box={z(L.b)} tape={TAPES[(i + 1) % 4]} />
    <Photo id={m.key + '.c'} box={z(L.c)} tape={TAPES[(i + 2) % 4]} />
    <Photo id={m.key + '.a'} box={z(L.f)} tape={TAPES[i % 4]} />
    <Torn box={z(L.n)}><Ed id={m.key + '.say'} def={m.say[lang]} max={46} cls="say" /></Torn>
    {m.stickers.map((s, k) => <Stick key={k} id={`${m.key}.s${k}`} name={s} box={z(L.s[k])} d={k} />)}
  </div>;
});

// ---------- lists ----------
export const Heart = ({ on }: { on: boolean }) => <svg className={'hrt' + (on ? ' on' : '')} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C4 15 1.500 11 2.500 7C3.700 2.700 9.500 2.500 12 7.500C14.500 2.500 20.300 2.700 21.500 7C22.500 11 20 15 12 21Z" /></svg>;
function Task({ id, def, ph }: { id: string; def: string; ph?: string }) {
  const on = useSaved(s => !!s.checks[id]), v = useSaved(s => s.texts[id]) ?? def, still = useContext(Still);
  return <li className={on ? 'on' : ''}>
    <button type="button" className="box" role="checkbox" aria-checked={on} aria-label={v || ph} data-tap onClick={e => { if (!actions.moved(e)) toggle(id); }}><svg viewBox="0 0 40 40" aria-hidden="true"><path className="sq" d="M7 8C15 6 26 6 33 7C34 15 34 25 33 33C24 34 15 34 7 33C6 25 6 16 7 8Z" /><path className="tick" pathLength="1" d="M10 20C13 23 15 27 18 31C22 20 29 11 38 4" /></svg></button>
    <span className="txt"><Ed id={id} def={def} max={40} ph={ph} /></span>{still && !v && <span className="line" />}
  </li>;
}
const TodoList = memo(function TodoList({ m, n }: { m: Month; n: number }) {
  const t = useT(), lang = useSaved(s => s.lang); const ids = m.tasks.tr.map((_, k) => `${m.key}.t${k}`);
  const done = useSaved(s => ids.filter(i => s.checks[i]).length);
  return <div className="sheet list" style={{ ['--c' as any]: m.color, ['--deep' as any]: m.deep }}>
    <header><h2 className="month">{m.name[lang]}</h2><p className="theme">{m.theme[lang]}</p></header>
    <p className="aim"><Ed id={m.key + '.aim'} def={m.aim[lang]} max={58} /></p>
    <h3>{t.promises}</h3>
    <ul className="tasks">{m.tasks[lang].map((x, k) => <Task key={k} id={ids[k]} def={x} />)}</ul>
    <h3 className="sm">{t.habits}</h3>
    <div className="habits">{m.habits[lang].map((x, k) => <Habit key={k} id={`${m.key}.h${k}`} def={x} />)}</div>
    <div className="foot"><Torn box={[0, 0, 316, 116, -3]} cls="remind"><Ed id={m.key + '.note'} def={m.note[lang]} max={70} multi cls="note" /></Torn>
      <div className="hearts" role="img" aria-label={`${done} / 8 ${t.progress}`}><div>{ids.map((_, k) => <Heart key={k} on={k < done} />)}</div><small>{done} / 8 {t.progress}</small></div></div>
    <b className="num">{n}</b>
  </div>;
});
function Habit({ id, def }: { id: string; def: string }) {
  const checks = useSaved(s => s.checks);
  return <div><Ed id={id} def={def} max={16} /><span>{[0, 1, 2, 3].map(w => <button type="button" key={w} role="checkbox" aria-checked={!!checks[id + w]} aria-label={`${def} ${w + 1}`} data-tap className={'dot' + (checks[id + w] ? ' on' : '')} onClick={e => { if (!actions.moved(e)) toggle(id + w); }} />)}</span></div>;
}

// ---------- opening pages ----------
function Intro() {
  const t = useT();
  return <div className="sheet" style={{ background: '#fbe9ea' }}>
    <Scrap box={[330, 30, 290, 420, 4]} kind="gingham" c="#e8a3b1" /><Scrap box={[20, 440, 420, 350, -3]} kind="lines" c="#c9a66b" />
    <Photo id="in.b" box={[380, 70, 222, 260, 6]} tape="dots" /><Photo id="in.c" box={[354, 520, 246, 250, 5]} tape="stripe" />
    <Photo id="in.a" box={[44, 56, 340, 420, -4]} tape="gingham" />
    <Torn box={[300, 366, 312, 142, -3]}><small>{t.hello}</small><Ed id="name" def="" max={22} ph={t.namePh} cls="name" label={t.namePh} /></Torn>
    <Torn box={[30, 530, 326, 212, 3]} cls="left"><b className="lov">{t.loves}</b>{t.about.map((x, i) => <Ed key={i} id={'about' + i} def={x} max={26} cls="row" />)}</Torn>
    <Stick id="in.s0" name="bow" box={[300, 14, 116, 8]} d={0} /><Stick id="in.s1" name="peony" box={[6, 380, 180, -8]} d={1} /><Stick id="in.s2" name="nazar" box={[500, 254, 132, 6]} d={2} /><Stick id="in.s3" name="cup" box={[262, 716, 92, -6]} d={3} /><Stick id="in.s4" name="star" box={[548, 724, 82, 7]} d={4} />
  </div>;
}
function Letter1() {
  const t = useT();
  return <div className="sheet letter"><h2>{t.letterT}</h2><Ed id="letter1" def={t.letter} max={620} multi cls="body" /><p className="sig">{t.letterEnd}</p>
    <button type="button" className="ink" data-tap onClick={() => actions.film()}>{t.play}</button>
    <Stick id="l1.s0" name="carnation" box={[420, 600, 200, 4]} /><Stick id="l1.s1" name="cosmos" box={[496, 24, 120, -6]} d={1} /><b className="num">2</b></div>;
}

// ---------- the board: one 1280-wide picture shared by two pages ----------
export function Board({ x = 0 }: { x?: number }) {
  const t = useT(); const lab = (l: number, tp: number, s: string, r: number, k: string) => <div className="lab" style={{ left: l, top: tp, ['--r' as any]: `${r}deg` }}><Ed id={'lab.' + k} def={s} max={16} /></div>;
  return <div className="board" style={{ left: -x }}>
    <Scrap box={[30, 60, 420, 330, -4]} kind="gingham" c="#e8a3b1" /><Scrap box={[850, 40, 400, 360, 4]} kind="stripe" c="#93c1dc" /><Scrap box={[40, 430, 460, 350, 3]} kind="dots" c="#9db18d" /><Scrap box={[800, 440, 440, 340, -4]} kind="gingham" c="#c9a66b" /><Scrap box={[380, 170, 520, 560, 0]} kind="lines" c="#a42c3a" />
    {(['2', '0', '2', '7'] as const).map((d, i) => <b key={i} className={'dig d' + i} style={{ left: [394, 506, 664, 776][i], ['--r' as any]: `${[-5, 4, -3, 6][i]}deg` }}>{d}</b>)}
    <Photo id="bd.car" box={[40, 70, 330, 260, -4]} tape="stripe" /><Photo id="bd.car2" box={[262, 250, 164, 206, 5]} />
    <Photo id="bd.tr" box={[1016, 54, 218, 288, 5]} tape="gingham" /><Photo id="bd.tr2" box={[846, 112, 200, 232, -5]} tape="plain" />
    <Photo id="bd.well" box={[36, 470, 236, 300, 4]} tape="dots" /><Photo id="bd.well2" box={[244, 540, 210, 226, -5]} tape="gingham" />
    <Photo id="bd.cr" box={[1010, 470, 232, 296, -4]} tape="stripe" /><Photo id="bd.cr2" box={[850, 412, 186, 208, 4]} />
    <Photo id="bd.mid" box={[432, 194, 416, 366, 0]} tape="gingham" />
    <Photo id="bd.love" box={[660, 578, 262, 204, 4]} tape="plain" /><Photo id="bd.love2" box={[446, 584, 180, 196, -4]} tape="dots" />
    <Torn box={[652, 474, 216, 92, -4]} cls="mini"><Ed id="mantra" def={t.mantra} max={34} cls="say" /></Torn>
    {lab(52, 326, t.career, -5, 'car')}{lab(1090, 344, t.travel, 4, 'tr')}{lab(54, 762, t.well, -3, 'well')}{lab(1070, 762, t.create, -3, 'cr')}{lab(676, 770, t.love, 2, 'love')}
  </div>;
}
export const BOARD_STICKERS: [string, [number, number, number, number]][][] = [
  [['croissant', [4, 372, 116, -8]], ['peony', [392, 456, 168, 6]], ['key', [356, 40, 84, 8]], ['bow', [190, 388, 96, -6]], ['cosmos', [204, 700, 108, 7]], ['star', [540, 142, 84, -7]], ['cup', [392, 726, 84, 6]]],
  [['suitcase', [364, 326, 104, -7]], ['boat', [540, 232, 124, 6]], ['nazar', [236, 524, 124, 8]], ['butterfly', [14, 142, 92, -8]], ['pencil', [280, 706, 96, -6]], ['camera', [336, 612, 92, 7]], ['heart', [196, 722, 76, 5]]],
];
const BoardPage = ({ side }: { side: 0 | 1 }) => <div className="sheet" style={{ background: '#fdf0ea' }}><Board x={side * PW} />{BOARD_STICKERS[side].map(([n, b], i) => <Stick key={n} id={`bd${side}.${i}`} name={n} box={b} d={i} />)}</div>;

// ---------- closing pages ----------
function Lucky() {
  const lang = useSaved(s => s.lang); const star = (x: number, y: number, r: number) => <path d={`M${x} ${y - r}Q${x + r * .1} ${y - r * .1} ${x + r} ${y}Q${x + r * .1} ${y + r * .1} ${x} ${y + r}Q${x - r * .1} ${y + r * .1} ${x - r} ${y}Q${x - r * .1} ${y - r * .1} ${x} ${y - r}Z`} />;
  return <span className="lucky">{lang === 'tr' ? <>şanslı<br />yılım</> : <>lucky<br />year</>}<svg viewBox="0 0 250 278" aria-hidden="true">{star(200, 50, 30)}{star(160, 72, 9)}{star(42, 212, 26)}{star(76, 180, 10)}</svg></span>;
}
function Dream() {
  const t = useT();
  return <div className="sheet" style={{ background: '#f7eadb' }}><Scrap box={[24, 24, 420, 380, -3]} kind="dots" c="#c9a66b" /><Scrap box={[230, 380, 390, 410, 4]} kind="gingham" c="#e8a3b1" />
    <Photo id="dr.b" box={[354, 48, 250, 278, 6]} tape="stripe" over={<Lucky />} /><Photo id="dr.c" box={[36, 480, 262, 296, -5]} tape="dots" />
    <Photo id="dr.d" box={[366, 516, 236, 256, 4]} tape="plain" /><Photo id="dr.a" box={[42, 50, 364, 420, -3]} tape="gingham" />
    <Torn box={[270, 392, 344, 146, 3]}><b className="lov">{t.dream}</b><Ed id="dream" def={t.dreamSay} max={44} cls="say" /></Torn>
    {(['nazar', 'key', 'butterfly', 'croissant', 'dahlia', 'heart'] as const).map((s, i) => <Stick key={s} id={'dr.s' + i} name={s} box={([[292, 8, 130, 6], [14, 400, 108, -8], [534, 296, 96, 8], [264, 704, 108, -6], [282, 566, 106, 7], [552, 726, 76, -7]] as any)[i]} d={i} />)}</div>;
}
function Bucket() {
  const t = useT();
  return <div className="sheet list bucket" style={{ ['--c' as any]: '#e8a3b1', ['--deep' as any]: '#a42c3a' }}><header><h2 className="month">{t.bucket}</h2></header><p className="aim"><Ed id="bucket.aim" def={t.bucketAim} max={56} /></p>
    <ul className="tasks">{t.bucketItems.map((x, i) => <Task key={i} id={'bucket.' + i} def={x} ph={t.blank} />)}</ul><Stick id="bk.s0" name="peony" box={[474, 0, 160, 6]} /><Stick id="bk.s1" name="moon" box={[530, 690, 92, -7]} d={1} /><b className="num">30</b></div>;
}
function Envelope() {
  const t = useT(), still = useContext(Still), open = useUi(s => s.letter) || still;
  return <div className="sheet env" style={{ background: '#f4d9d8' }}><Scrap box={[26, 30, 590, 760, -2]} kind="gingham" c="#d98a99" /><Scrap box={[70, 110, 500, 600, 2]} kind="lines" c="#c9a66b" />
    <h2>{t.forDec}</h2>
    <button type="button" className={'envelope' + (open ? ' open' : '')} aria-label={t.seal} aria-expanded={open} data-tap onClick={e => { if (!actions.moved(e)) actions.letter(); }}>
      <span className="inner" /><span className="peek"><i /><i /><i /></span><span className="flap"><svg viewBox="0 0 460 210" preserveAspectRatio="none"><path d="M0 4C0 0 4 0 8 0L452 0C456 0 460 0 460 4L254 196C238 210 222 210 206 196Z" fill="#fbe6df" stroke="#dcae9f" strokeWidth="2" /></svg></span>
      <span className="front"><svg viewBox="0 0 460 300" preserveAspectRatio="none"><path d="M0 0L200 164C218 178 242 178 260 164L460 0L460 300L0 300Z" fill="#f3cfc6" /><path d="M0 300L196 140M460 300L264 140" stroke="#dcae9f" strokeWidth="2" fill="none" /></svg></span>
      <span className="wax"><svg viewBox="0 0 100 100"><path d="M50 4C64 2 72 12 82 18C94 26 98 38 95 52C97 66 88 78 78 86C66 95 54 97 40 95C26 93 14 84 8 70C2 56 4 40 12 28C20 14 34 6 50 4Z" fill="#a42c3a" /><circle cx="50" cy="50" r="31" fill="#8f2130" /><circle cx="50" cy="50" r="31" fill="none" stroke="#c4505c" strokeWidth="2.500" /><path d="M50 68C34 56 31 46 36 40C42 35 48 39 50 46C52 39 58 35 64 40C69 46 66 56 50 68Z" fill="#c4505c" /></svg></span>
    </button>
    {!open && <p className="hint">{t.sealed}</p>}
    <Stick id="ev.s0" name="peony" box={[14, 548, 236, -8]} /><Stick id="ev.s1" name="hibiscus" box={[446, 590, 160, 6]} d={1} /><Stick id="ev.s2" name="cosmos" box={[222, 664, 120, 5]} d={2} /><Stick id="ev.s3" name="butterfly" box={[490, 60, 118, 8]} d={3} /><Stick id="ev.s4" name="candle" box={[340, 640, 128, -5]} d={4} /></div>;
}
function DecLetter() {
  const t = useT(), still = useContext(Still), open = useUi(s => s.letter) || still;
  return <div className="sheet env" style={{ background: '#f8e4e0' }}><Scrap box={[30, 30, 580, 760, 2]} kind="dots" c="#e8a3b1" />
    <div className={'unfold' + (open ? ' open' : '')}><div className="floral top"><span><Sticker name="peony" /></span><span><Sticker name="cosmos" /></span></div>
      <div className="paper"><h2>{t.decT}</h2><Ed id="letter2" def={t.dec} max={560} multi cls="body" /><p className="sig">{t.decEnd}</p></div></div>
    {!open && <button type="button" className="ink mid" data-tap onClick={() => actions.letter()}>{t.seal}</button>}</div>;
}

// ---------- covers ----------
const Corners = () => <>{[0, 1, 2, 3].map(i => <svg key={i} className={'corner c' + i} viewBox="0 0 60 60" aria-hidden="true"><path d="M0 0L58 0C44 8 40 20 40 26C34 22 24 34 26 40C20 40 8 44 0 58Z" fill="#c9a66b" /><path d="M4 4L46 4C38 10 34 16 34 22C26 22 22 28 22 34C16 34 10 38 4 46Z" fill="#e5cb97" /><circle cx="13" cy="13" r="4" fill="#a98445" /></svg>)}</>;
function Front() {
  const t = useT(), name = useSaved(s => s.texts.name);
  return <div className="cover"><div className="stitch" /><Corners /><div className="title"><b>2027</b><h1>{t.journal}</h1><i /><span>{name || t.you}</span></div>
    <button type="button" className="openme" onClick={() => actions.open()}>{t.open}</button></div>;
}
function Back() {
  const t = useT();
  return <div className="cover back"><div className="stitch" /><Corners /><div className="title"><h1>{t.mine}</h1><i /></div>
    <div className="end"><button type="button" onClick={() => actions.film()}>{t.replay}</button><button type="button" onClick={() => actions.go(3)}>{t.board}</button><button type="button" onClick={() => actions.save('wall')}>{t.wall}</button></div></div>;
}
export function Wallpaper() {
  const t = useT(), name = useSaved(s => s.texts.name);
  return <div className="wall"><Scrap box={[-30, -20, 620, 420, -4]} kind="gingham" c="#e8a3b1" /><Scrap box={[-20, 640, 600, 380, 4]} kind="gingham" c="#e8a3b1" />
    <div className="wt"><h1>{t.mine}</h1>{name && <span>{name}</span>}</div>
    <Photo id="bd.mid" box={[60, 500, 420, 300, -3]} tape="gingham" /><Photo id="bd.well" box={[24, 720, 220, 210, 5]} /><Photo id="bd.tr" box={[296, 726, 220, 206, -5]} />
    {([['bow', 210, 440, 120, 4], ['peony', -14, 390, 200, -9], ['butterfly', 404, 430, 110, 9], ['nazar', 204, 818, 136, 6], ['star', 440, 666, 84, 8]] as const).map(([n, x, y, s, r]) => <Stick key={n} id={'w.' + n} name={n} box={[x, y, s, r]} />)}</div>;
}

// ---------- page n of the book ----------
export function Content({ n }: { n: number }) {
  if (n === 0) return <Front />; if (n === LAST) return <Back />;
  if (n === 1) return <Intro />; if (n === 2) return <Letter1 />; if (n === 3) return <BoardPage side={0} />; if (n === 4) return <BoardPage side={1} />;
  if (n === 29) return <Dream />; if (n === 30) return <Bucket />; if (n === 31) return <Envelope />; if (n === 32) return <DecLetter />;
  const i = Math.floor((n - 5) / 2); return n % 2 ? <Collage m={MONTHS[i]} i={i} /> : <TodoList m={MONTHS[i]} n={n} />;
}
export const Page = memo(function Page({ n }: { n: number }) {
  const still = useContext(Still), seen = useUi(s => !!s.seen[n]);
  return <div className={'pg ' + (n === 0 || n === LAST ? 'hard' : n % 2 ? 'left' : 'right') + (seen || still ? ' seen' : '')}><Content n={n} />{n > 0 && n < LAST && <Added n={n} />}{!still && <i className="gloss" />}</div>;
});
export const SLOTS = ['in.a', 'bd.mid', 'dr.a', ...MONTHS.flatMap(m => [m.key + '.a']), ...MONTHS.flatMap(m => [m.key + '.b', m.key + '.c']), 'in.b', 'in.c', 'bd.car', 'bd.car2', 'bd.tr', 'bd.tr2', 'bd.well', 'bd.well2', 'bd.cr', 'bd.cr2', 'bd.love', 'bd.love2', 'dr.b', 'dr.c', 'dr.d'];
