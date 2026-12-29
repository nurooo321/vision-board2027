// Drawn stickers sit in a 100x100 box; photo cut-outs come from photos/cut.
import React, { memo, useId } from 'react';
import { CUT } from './photos';
import { useSaved, useUi } from './store';
const h = React.createElement;
type N = React.ReactNode;
const P = (d: string, fill = 'none', o: object = {}) => h('path', { d, fill, ...o });
const S = (d: string, stroke: string, w = 2, o: object = {}) => h('path', { d, fill: 'none', stroke, strokeWidth: w, strokeLinecap: 'round', strokeLinejoin: 'round', ...o });
const C = (cx: number, cy: number, r: number, fill: string, o: object = {}) => h('circle', { cx, cy, r, fill, ...o });
const E = (cx: number, cy: number, rx: number, ry: number, fill: string, rot = 0, o: object = {}) => h('ellipse', { cx, cy, rx, ry, fill, transform: rot ? `rotate(${rot} ${cx} ${cy})` : undefined, ...o });
const R = (x: number, y: number, width: number, height: number, fill: string, rx = 0, o: object = {}) => h('rect', { x, y, width, height, fill, rx, ...o });
const G = (t: string, ...c: N[]) => h('g', { transform: t }, ...c);
const F = (...c: N[]) => h(React.Fragment, null, ...c);
const times = (n: number, f: (i: number) => N) => F(...Array.from({ length: n }, (_, i) => f(i)));

// ---------- stickers ----------
const tulip = (x: number, y: number, s: number, r: number, a = '#ee9fb0', b = '#d9738b', c = '#f9c7cf') =>
  G(`translate(${x} ${y}) rotate(${r}) scale(${s})`,
    P('M-13 2C-17-14-13-27-10-31C-4-27 0-22 0-18C0-22 4-27 10-31C13-27 17-14 13 2C9 11-9 11-13 2Z', a),
    P('M-13 2C-17-14-13-27-10-31C-3-25 0-14-2 8C-7 8-11 6-13 2Z', b, { opacity: .55 }),
    P('M0-35C8-27 9-10 0 8C-9-10-8-27 0-35Z', c), S('M0-26C2-18 2-8 0 0', '#fff', 1.6, { opacity: .6 }));

export const STICKERS: Record<string, () => N> = {
  tulips: () => F(
    S('M50 92C46 72 34 60 27 40M51 92C51 70 50 52 50 34M52 92C56 72 66 60 74 42', '#6f8f5c', 3.4),
    P('M48 90C30 84 22 66 22 54C36 60 47 72 48 90Z', '#86a56e'), P('M53 90C72 84 80 68 81 56C66 62 55 72 53 90Z', '#728f5d'),
    P('M48 90C38 82 30 70 27 60', 'none', { stroke: '#a9c292', strokeWidth: 1.4 }),
    tulip(26, 38, .82, -20), tulip(75, 40, .82, 20, '#e88a9f', '#c96179', '#f3b3bf'), tulip(50, 34, .95, 0),
    P('M38 74L62 74L60 82L40 82Z', '#f7ead5'), S('M39 78C46 82 54 82 61 78', '#c9a66b', 2)),
  bow: () => F(
    P('M46 46C36 60 30 78 22 92C30 90 34 88 38 94C44 78 50 62 52 48Z', '#d98a99'), P('M52 46C60 58 70 74 80 88C72 88 68 88 66 95C58 80 50 62 48 50Z', '#cf7a8b'),
    P('M48 42C36 22 14 14 10 24C6 38 12 56 20 58C30 58 42 50 48 42Z', '#eba9b5'), P('M52 42C64 22 86 14 90 24C94 38 88 56 80 58C70 58 58 50 52 42Z', '#e59bab'),
    P('M46 42C34 34 22 32 16 36C22 44 34 46 46 42Z', '#c56d80'), P('M54 42C66 34 78 32 84 36C78 44 66 46 54 42Z', '#c56d80'),
    S('M16 24C24 22 34 28 42 36M84 24C76 22 66 28 58 36', '#f9d3da', 2.2), R(42, 33, 16, 18, '#e08fa0', 6), S('M47 36L47 47', '#f7cbd3', 2)),
  butterfly: () => F(
    P('M48 48C36 18 10 12 8 28C8 44 26 54 46 54Z', '#f0b9c0'), P('M52 48C64 18 90 12 92 28C92 44 74 54 54 54Z', '#f0b9c0'),
    P('M47 54C28 54 16 66 22 80C30 90 44 76 48 60Z', '#dfa2b8'), P('M53 54C72 54 84 66 78 80C70 90 56 76 52 60Z', '#dfa2b8'),
    P('M45 47C36 30 20 22 16 30C18 40 32 48 45 50Z', '#fbdcd9'), P('M55 47C64 30 80 22 84 30C82 40 68 48 55 50Z', '#fbdcd9'),
    S('M44 48L18 26M44 50L14 38M56 48L82 26M56 50L86 38M46 58L28 80M54 58L72 80', '#c9a66b', 1.3),
    C(28, 74, 3, '#fbe6c5'), C(72, 74, 3, '#fbe6c5'), P('M50 34C54 40 54 66 50 76C46 66 46 40 50 34Z', '#6d4a3a'), S('M49 36C46 26 42 22 38 22M51 36C54 26 58 22 62 22', '#6d4a3a', 1.5)),
  cherries: () => F(
    S('M32 60C36 38 46 22 62 12M66 64C66 44 64 26 62 12', '#7c8a4c', 3), P('M62 13C74 4 90 10 94 26C80 32 66 26 62 13Z', '#7f9c5e'), S('M64 14C74 16 84 20 91 25', '#b4c78e', 1.4),
    C(31, 72, 19, '#a42c3a'), C(67, 75, 18, '#8f2130'), P('M14 78C18 92 40 96 48 80C40 88 24 88 14 78Z', '#7a1826', { opacity: .7 }), P('M51 82C55 94 78 96 84 80C76 88 60 90 51 82Z', '#6d1320', { opacity: .7 }),
    E(24, 64, 6, 4, '#e88a8d', -30), E(61, 68, 5, 3.4, '#dc7a7e', -30), P('M27 57C31 60 35 60 38 57', 'none', { stroke: '#6d1320', strokeWidth: 2 })),
  star: () => F(
    P('M50 8C54 8 58 28 62 34C68 38 90 36 92 41C94 46 76 58 73 64C72 71 80 90 75 93C70 95 56 80 50 79C44 80 30 95 25 93C20 90 28 71 27 64C24 58 6 46 8 41C10 36 32 38 38 34C42 28 46 8 50 8Z', '#dcb672'),
    P('M50 8L50 52L38 34C42 28 46 8 50 8ZM92 41L50 52L62 34C68 38 90 36 92 41ZM75 93L50 52L73 64C72 71 80 90 75 93ZM25 93L50 52L50 79C44 80 30 95 25 93ZM8 41L50 52L27 64C24 58 6 46 8 41Z', '#b98d47', { opacity: .55 }),
    P('M40 34C44 28 46 18 49 14C48 26 47 36 44 42Z', '#fff3d6'), E(66, 42, 7, 2.6, '#fff3d6', -8, { opacity: .8 })),
  daisy: () => F(
    times(13, i => E(50, 25, 7.5, 21, i % 2 ? '#fffdf8' : '#efe6da', 0, { transform: `rotate(${i * 27.7} 50 50) `, stroke: '#ddd0c2', strokeWidth: .8 })),
    C(50, 50, 13, '#e6ab3c'), C(47, 47, 8, '#f3c862'), times(8, i => C(50 + 9 * Math.cos(i * .8), 50 + 9 * Math.sin(i * .8), 1.2, '#b97d22'))),
  heart: () => F(P('M50 88C18 64 8 46 12 30C17 12 40 12 50 32C60 12 83 12 88 30C92 46 82 64 50 88Z', '#c14353'), P('M50 88C18 64 8 46 12 30C16 52 32 68 58 82Z', '#8f2434', { opacity: .55 }), P('M22 32C24 22 34 20 39 26C32 26 27 30 25 38Z', '#f4b0b0')),
  cup: () => F(
    E(50, 84, 36, 7, '#e6cdb6'), E(50, 82, 30, 5, '#f8eadb'), S('M74 48C92 44 92 68 70 66', '#e9b3bd', 6),
    P('M20 40L80 40C80 62 72 82 50 82C28 82 20 62 20 40Z', '#f3c8cf'), P('M62 41L80 40C80 62 72 82 50 82C62 76 66 58 62 41Z', '#dd9cab', { opacity: .6 }),
    E(50, 40, 30, 8, '#fbe4e6'), E(50, 41, 26, 6, '#8a5b41'), P('M50 45C42 41 44 37 48 38C50 39 50 39 52 38C57 37 58 41 50 45Z', '#f4dfc6'),
    S('M40 28C34 20 46 18 40 8M56 28C50 20 62 18 56 8', '#d9bfa8', 2.6)),
  book: () => F(P('M12 26C26 20 42 22 50 30C58 22 74 20 88 26L88 80C74 74 58 76 50 84C42 76 26 74 12 80Z', '#7d9a78'), P('M16 22C28 17 42 19 50 27L50 78C42 71 28 70 16 74Z', '#fffaf0'), P('M84 22C72 17 58 19 50 27L50 78C58 71 72 70 84 74Z', '#f4e9d8'),
    S('M23 34C31 31 38 32 44 36M23 44C31 41 38 42 44 46M23 54C31 51 38 52 44 56M56 36C62 32 69 31 77 34M56 46C62 42 69 41 77 44', '#bba48f', 1.8), P('M66 19L73 18L73 48L69.500 43L66 48Z', '#c14353')),
  key: () => F(E(28, 34, 19, 19, '#c9a66b'), E(28, 34, 10, 10, '#fff'), C(28, 14, 6, '#c9a66b'), G('rotate(42 28 34)', R(44, 30, 50, 8, '#c9a66b', 3), R(78, 36, 7, 14, '#b18a4b', 2), R(88, 36, 6, 11, '#b18a4b', 2), R(50, 27, 5, 14, '#e4c892', 2), S('M46 32L90 32', '#f0dcae', 1.6)), S('M14 28C18 20 26 18 32 20', '#f0dcae', 2.4),
    S('M22 48C14 58 20 68 12 78M26 50C24 62 32 68 26 82', '#c14353', 3.4)),
  camera: () => F(R(10, 32, 80, 50, '#e9b6a4', 9), P('M32 32L38 20L62 20L68 32Z', '#5d4536'), R(10, 44, 80, 22, '#5d4536'), C(50, 56, 20, '#f3ede2'), C(50, 56, 15, '#3a2c27'), C(50, 56, 9, '#6d8b9b'), C(45, 51, 3.500, '#fff'), R(16, 26, 12, 7, '#c9a66b', 2), R(74, 36, 10, 6, '#fff4d8', 2), S('M14 38L64 38', '#f8dccf', 2)),
  planeS: () => F(P('M6 52L94 12L66 88L46 62Z', '#fdfaf5'), P('M46 62L94 12L52 90Z', '#a9cbe0'), P('M46 62L94 12L6 52Z', '#e3eff6'), P('M52 90L46 62L58 74Z', '#6fa5c4'), S('M36 74C26 80 18 78 10 88', '#6fa5c4', 2, { strokeDasharray: '4 5' })),
  suitcase: () => F(S('M38 28L38 16L62 16L62 28', '#6b4634', 5), R(14, 28, 72, 54, '#7fb0ca', 9), P('M14 62L86 62L86 73C86 78 82 82 77 82L23 82C18 82 14 78 14 73Z', '#5a8dab', { opacity: .6 }), R(26, 28, 8, 54, '#8a5b41'), R(66, 28, 8, 54, '#8a5b41'), R(24, 42, 12, 8, '#e0c081', 2), R(64, 42, 12, 8, '#e0c081', 2), P('M50 62C42 55 41 49 45 47C48 46 50 49 50 50C50 49 52 46 55 47C59 49 58 55 50 62Z', '#fff3ea'), R(22, 82, 10, 6, '#4a352b', 2), R(68, 82, 10, 6, '#4a352b', 2), S('M20 35L22 35', '#cfe5f0', 4)),
  passport: () => F(G('rotate(-6 50 50)', R(22, 10, 56, 78, '#7d2f3d', 5), R(26, 14, 48, 70, 'none', 3, { stroke: '#d9b878', strokeWidth: 1.4 }), C(50, 42, 14, 'none', { stroke: '#e4c892', strokeWidth: 2 }), S('M36 42L64 42M50 28C42 36 42 48 50 56C58 48 58 36 50 28M39 34C46 37 54 37 61 34M39 50C46 47 54 47 61 50', '#e4c892', 1.4), R(36, 66, 28, 3, '#e4c892'), R(41, 73, 18, 3, '#e4c892'))),
  bulb: () => F(P('M50 8C28 8 18 26 22 42C25 53 35 57 37 68L63 68C65 57 75 53 78 42C82 26 72 8 50 8Z', '#fbe08c'), P('M58 10C74 14 82 28 78 42C75 53 65 57 63 68L54 68C62 50 68 30 58 10Z', '#eec05c', { opacity: .7 }), S('M42 66L40 44L46 50L50 42L54 50L60 44L58 66', '#b5823a', 2), R(37, 68, 26, 7, '#b9a48e', 2), R(38, 76, 24, 6, '#a08a74', 2), P('M42 83L58 83L54 90L46 90Z', '#6b5646'), P('M30 32C32 22 38 18 44 17C38 22 35 28 34 36Z', '#fff9e0')),
  sprig: () => F(S('M50 94C50 68 48 40 54 10', '#5f7d58', 3), ...[[50, 78, -50, 1], [50, 78, 50, 0], [49, 60, -52, 0], [49, 60, 50, 1], [50, 42, -48, 1], [50, 42, 46, 0], [52, 26, -40, 0], [52, 26, 40, 1]].map(([x, y, r, d]) => G(`translate(${x} ${y}) rotate(${r})`, P('M0 0C-9-9-9-22 0-32C9-22 9-9 0 0Z', d ? '#8fae84' : '#6f9268'), S('M0-3L0-26', '#c0d4b2', 1)))),
  sun: () => F(times(12, i => G(`rotate(${i * 30} 50 50)`, P('M45 22L50 4L55 22Z', i % 2 ? '#f2b54f' : '#f6cc70'))), C(50, 50, 24, '#f8cf63'), C(46, 45, 16, '#fde193', { opacity: .8 }), S('M41 50C42 47 45 47 46 50M55 50C56 47 59 47 60 50M43 57C47 62 54 62 58 57', '#8a5a1e', 2), E(38, 56, 3.500, 2.400, '#f0997c'), E(63, 56, 3.500, 2.400, '#f0997c')),
  moon: () => F(P('M62 10C40 14 26 34 32 56C38 78 62 90 84 78C64 78 50 66 48 48C46 32 52 18 62 10Z', '#e8c679'), P('M62 10C40 14 26 34 32 56C38 78 62 90 84 78C60 84 42 70 40 50C39 32 48 18 62 10Z', '#c69a48', { opacity: .6 }), P('M74 26L77 35L86 38L77 41L74 50L71 41L62 38L71 35Z', '#f6dfa5'), C(68, 60, 3, '#f6dfa5')),
  candle: () => F(E(50, 86, 34, 7, '#c9a66b'), E(50, 83, 28, 5, '#e6cb97'), R(34, 44, 32, 40, '#fbf0e0', 5), P('M56 44L66 44L66 80C66 83 64 84 61 84L54 84Z', '#e4cdb2', { opacity: .7 }), P('M34 50C34 42 40 44 42 50C44 58 48 58 48 50L66 48L66 44L34 44Z', '#fffaf0'), E(50, 44, 16, 4, '#fff7ea'), S('M50 44L50 36', '#5d4536', 2.4), P('M50 10C60 22 60 34 50 38C40 34 40 22 50 10Z', '#f3a64a'), P('M50 20C55 27 55 34 50 36C45 34 45 27 50 20Z', '#fdeaa8')),
  envelope: () => F(G('rotate(-5 50 50)', R(10, 24, 80, 56, '#f6ded2', 4), P('M10 78L42 50L58 50L90 78C90 80 88 80 86 80L14 80C12 80 10 80 10 78Z', '#eccabd'), P('M10 26C10 24 12 24 14 24L86 24C88 24 90 24 90 26L54 56C51 58 49 58 46 56Z', '#fbeae0', { stroke: '#dcb3a5', strokeWidth: 1.2 }), C(50, 55, 9, '#a42c3a'), P('M50 60C45 56 44 52 47 51C49 50 50 52 50 53C50 52 51 50 53 51C56 52 55 56 50 60Z', '#d86b74'))),
  pencil: () => F(G('rotate(45 50 50)', R(42, 6, 16, 9, '#e49aa8', 4), R(42, 14, 16, 7, '#c9a66b'), R(42, 21, 16, 52, '#efbf57'), R(42, 21, 5, 52, '#f8d889'), R(53, 21, 5, 52, '#d29c38'), P('M42 73L58 73L50 94Z', '#f5deba'), P('M46.500 85L53.500 85L50 94Z', '#4a352b'))),
  medal: () => F(P('M30 6L46 6L56 44L42 46Z', '#c14353'), P('M70 6L54 6L44 44L58 46Z', '#e0858e'), C(50, 64, 26, '#d9b365'), C(50, 64, 20, '#efd08d'), P('M50 50L54 60L64 60L56 66L59 77L50 70L41 77L44 66L36 60L46 60Z', '#b98d47'), S('M32 54C36 46 42 43 48 42', '#fff3d6', 2.4)),
  gift: () => F(R(18, 42, 64, 46, '#e6b9a8', 4), R(60, 42, 22, 46, '#cf9a87', 4, { opacity: .6 }), R(13, 32, 74, 15, '#f2cfc2', 3), R(44, 32, 12, 56, '#a42c3a'), P('M50 32C40 12 24 12 26 24C28 32 42 33 50 32Z', '#b83a49'), P('M50 32C60 12 76 12 74 24C72 32 58 33 50 32Z', '#a42c3a'), P('M48 31C42 22 34 19 32 23C34 28 42 31 48 31ZM52 31C58 22 66 19 68 23C66 28 58 31 52 31Z', '#7a1826')),
  croissant: () => F(P('M8 66C8 36 32 18 54 20C76 22 92 42 92 64C92 72 84 74 80 66C76 56 66 50 54 50C40 50 28 58 22 70C18 76 8 76 8 66Z', '#dd9c50'), P('M24 34C32 38 36 46 36 56C30 60 25 64 22 70C19 72 15 73 12 71C10 56 14 42 24 34Z', '#eab469'), P('M44 21C40 32 42 44 48 51C56 49 62 51 66 54C72 44 72 32 66 23C58 19 50 19 44 21Z', '#efbf78'), S('M24 35C32 39 36 46 36 56M44 21C40 32 42 44 48 51M66 23C72 32 72 44 66 54M81 34C82 44 80 52 76 60', '#a8662b', 2.2), S('M50 27C55 25 59 26 62 28M20 46C22 43 24 42 26 42', '#fbe1ae', 2.6)),
  lemon: () => F(P('M54 16C64 4 82 6 90 14C80 26 64 28 54 16Z', '#86a56e'), S('M56 16C66 14 78 13 87 14', '#bfd2a5', 1.4), P('M14 60C12 36 34 20 54 24C72 28 84 44 84 58C92 64 90 72 82 72C72 88 44 92 28 82C18 84 10 74 14 60Z', '#f4d256'), P('M82 72C72 88 44 92 28 82C52 84 70 72 78 48C84 56 84 64 82 72Z', '#d9ae31', { opacity: .6 }), E(38, 42, 10, 5, '#fcefa8', -36), C(54, 44, 1.200, '#c99e28'), C(60, 58, 1.200, '#c99e28'), C(42, 62, 1.200, '#c99e28')),
  snow: () => F(times(6, i => G(`rotate(${i * 60} 50 50)`, S('M50 50L50 10M50 22L41 14M50 22L59 14M50 34L43 28M50 34L57 28', '#a9c3d2', 4))), C(50, 50, 6, '#d9b878')),
  houseS: () => F(R(20, 44, 60, 44, '#f7e6d3'), R(60, 44, 20, 44, '#e2c7ae', 0, { opacity: .7 }), R(64, 16, 9, 22, '#a85c4d'), P('M10 48L50 12L90 48L82 52L50 24L18 52Z', '#8c3340'), R(42, 60, 16, 28, '#6d8a6a', 8), C(54, 75, 1.500, '#f0dcae'), R(26, 56, 11, 12, '#fbe08c', 1), R(64, 56, 11, 12, '#fbe08c', 1), S('M31.500 56L31.500 68M69.500 56L69.500 68', '#fff', 1.4), C(20, 86, 7, '#86a56e'), C(80, 86, 7, '#728f5d')),
  leafS: () => F(P('M50 94C48 82 50 76 50 72C38 78 28 76 22 78C24 70 14 62 8 58C16 56 16 48 12 40C22 44 28 42 30 38C32 26 28 20 28 16C36 20 42 22 46 10C52 22 60 20 70 14C68 24 66 28 68 38C74 42 82 42 90 38C86 48 86 54 94 58C84 62 78 70 80 78C70 76 62 78 54 72C54 78 54 86 54 94Z', '#c56a3f'), P('M50 72C38 78 28 76 22 78C24 70 14 62 8 58C16 56 16 48 12 40C22 44 28 42 30 38C32 26 28 20 28 16C36 20 42 22 46 10C50 30 52 50 50 72Z', '#dd8d55', { opacity: .8 }), S('M52 90L48 20M51 66L24 46M51 66L78 46M50 48L34 26M50 48L64 24', '#8a3f22', 1.7)),
  mic: () => F(R(34, 8, 32, 48, '#e9a28c', 16), R(52, 8, 14, 48, '#cb7a62', 12, { opacity: .5 }), S('M36 22L64 22M35 30L65 30M36 38L64 38', '#8f4a38', 2), S('M24 42C24 62 34 70 50 70C66 70 76 62 76 42', '#6b5042', 4.500), S('M50 70L50 86M34 88L66 88', '#6b5042', 5), E(42, 18, 4, 6, '#fbd6c8', 20)),
  cake: () => F(P('M12 50L76 30L90 50L90 80L12 80Z', '#f6dcb4'), P('M12 50L90 50L90 62L12 62Z', '#fff8ee'), P('M12 66L90 66L90 71L12 71Z', '#c14353'), P('M12 50C10 44 14 42 20 40L72 25C80 23 90 40 90 50Z', '#fbeae0'), S('M14 50C18 56 22 50 26 50C30 58 36 50 42 50C46 56 52 50 58 50C64 58 68 50 74 50C80 56 86 52 90 50', '#fbeae0', 5), C(66, 25, 8, '#a42c3a'), C(63, 22, 2.400, '#f0a5a6'), S('M67 18C68 12 72 8 76 8', '#6f8f5c', 2)),
};

/** A glass evil-eye bead with words running round it. */
export function Nazar({ words }: { words: [string, string] }) {
  const u = 'n' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return <svg viewBox="0 0 200 200" aria-hidden="true"><defs>
    <radialGradient id={u} cx=".36" cy=".28" r=".85"><stop offset="0" stopColor="#3b63e0" /><stop offset=".45" stopColor="#1a35b4" /><stop offset="1" stopColor="#0a1560" /></radialGradient>
    <radialGradient id={u + 'w'} cx=".4" cy=".35" r=".8"><stop offset=".5" stopColor="#fff" /><stop offset="1" stopColor="#c9d6e6" /></radialGradient><radialGradient id={u + 'b'} cx=".4" cy=".35" r=".8"><stop offset="0" stopColor="#a8dcf2" /><stop offset="1" stopColor="#5fa9d3" /></radialGradient>
    <path id={u + 't'} d="M28 100A72 72 0 0 1 172 100" /><path id={u + 'v'} d="M15 100A85 85 0 0 0 185 100" /></defs>
    <circle cx="103" cy="106" r="96" fill="#3a2218" opacity=".22" /><circle cx="100" cy="100" r="97" fill="#fffdf9" /><circle cx="100" cy="100" r="93" fill="none" stroke="#1a35b4" strokeWidth="1.500" strokeDasharray="4 5" opacity=".5" />
    <circle cx="101" cy="103" r="56" fill="#0a1560" opacity=".25" /><circle cx="100" cy="100" r="55" fill={`url(#${u})`} /><circle cx="99" cy="101" r="30" fill="#081049" opacity=".45" /><circle cx="98" cy="99" r="29" fill={`url(#${u}w)`} /><circle cx="98" cy="99" r="20" fill={`url(#${u}b)`} /><circle cx="98" cy="99" r="9.500" fill="#0b0f2a" />
    <path d="M62 78C67 64 78 55 91 53C80 60 72 68 68 82C66 86 60 84 62 78Z" fill="#fff" opacity=".62" /><path d="M142 118C139 130 130 139 120 143C129 134 134 127 137 117C138 113 143 113 142 118Z" fill="#fff" opacity=".3" /><circle cx="94" cy="95" r="2.600" fill="#fff" />
    <g fill="#241a40" fontFamily="'Playfair Display',Georgia,serif" fontStyle="italic" fontWeight="500" fontSize="21" textAnchor="middle" letterSpacing="1"><text><textPath href={`#${u}t`} startOffset="50%">{words[0]}</textPath></text><text><textPath href={`#${u}v`} startOffset="50%">{words[1]}</textPath></text></g></svg>;
}

export const Sticker = memo(function Sticker({ name }: { name: string }) {
  const lang = useSaved(s => s.lang), own = useUi(s => s.photos[name]);
  if (name.startsWith('stk.')) return own ? <img className="cutout" src={own} alt="" draggable={false} /> : null;
  if (name === 'nazar') return <Nazar words={lang === 'tr' ? ['güzel şeyler', 'yolda'] : ['good things', 'are coming']} />;
  if (CUT[name]) return <img className="cutout" src={CUT[name]} alt="" draggable={false} />;
  const art = STICKERS[name]();
  return <svg viewBox="-9 -9 118 118" aria-hidden="true"><g className="die-shadow" transform="translate(2 4)">{art}</g><g className="die-edge">{art}</g>{art}</svg>;
});

export const ALL_STICKERS = ['nazar', ...Object.keys(CUT), ...Object.keys(STICKERS).filter(k => !CUT[k])];
