// Both sounds are synthesised here; nothing is downloaded.
let ac: AudioContext | null = null; let timer = 0; let bus: GainNode | null = null;
const ctx = () => { ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; };
export const wake = () => { try { ctx(); } catch { /* no audio here */ } };
export function rustle(ms = 900) {
  try {
    const a = ctx(), n = Math.floor(a.sampleRate * ms / 1000), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) ** 1.6 * (.5 + .5 * Math.random() * Math.sin(t * 40) ** 2); }
    const s = a.createBufferSource(); s.buffer = buf; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .7;
    f.frequency.setValueAtTime(1500, a.currentTime); f.frequency.linearRampToValueAtTime(4200, a.currentTime + ms / 1000);
    const g = a.createGain(); g.gain.value = .22; s.connect(f).connect(g).connect(a.destination); s.start();
  } catch { /* silent */ }
}
const note = (m: number, at: number, v: number) => {
  const a = ac!, g = a.createGain(), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2200, at); f.frequency.exponentialRampToValueAtTime(420, at + 2.6);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .012); g.gain.exponentialRampToValueAtTime(.0006, at + 3.6);
  [[1, 1, 'triangle'], [2, .32, 'sine'], [3, .12, 'sine']].forEach(([k, vol, type]) => { const o = a.createOscillator(), og = a.createGain(); o.type = type as OscillatorType; o.frequency.value = 440 * 2 ** ((m - 69) / 12) * (k as number); og.gain.value = vol as number; o.connect(og).connect(f); o.start(at); o.stop(at + 3.7); });
  f.connect(g).connect(bus!);
};
// An original eight-bar loop: F, Am, Dm, B flat, each with a wandering melody.
const chords = [[41, 57, 60, 65], [45, 57, 60, 64], [38, 57, 62, 65], [46, 58, 62, 65]], tune = [72, 77, 76, 72, 69, 72, 74, 77, 74, 72, 70, 69, 67, 69, 72, 65];
export function piano(on: boolean) {
  clearInterval(timer); timer = 0;
  if (!on) { if (bus && ac) { bus.gain.setTargetAtTime(0, ac.currentTime, .25); bus = null; } return; }
  try {
    const a = ctx(); bus = a.createGain(); bus.gain.value = .16; const dl = a.createDelay(1); dl.delayTime.value = .31; const fb = a.createGain(); fb.gain.value = .28;
    bus.connect(a.destination); bus.connect(dl); dl.connect(fb).connect(dl); fb.connect(a.destination);
    let step = 0, next = a.currentTime + .1; const beat = .62;
    timer = window.setInterval(() => { if (!bus) return; while (next < a.currentTime + .6) { const c = chords[Math.floor(step / 4) % 4]; if (step % 4 === 0) note(c[0], next, .55); note(c[1 + step % 3], next + .01, .26); if (step % 2 === 0) note(tune[(step / 2) % 16], next + (step % 4 ? .03 : 0), .5); if (step % 8 === 6) note(c[3] + 12, next + beat / 2, .2); step++; next += beat; } }, 150);
  } catch { /* silent */ }
}
