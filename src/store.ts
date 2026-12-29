import { useSyncExternalStore } from 'react';
import type { Lang } from './content';

function make<S extends object>(init: S) {
  let s = init; const subs = new Set<() => void>();
  return {
    get: () => s,
    set: (p: Partial<S>) => { s = { ...s, ...p }; subs.forEach(f => f()); },
    sub: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
  };
}

// ---- saved on this device ----
export interface Saved { lang: Lang; checks: Record<string, boolean>; texts: Record<string, string>; pos: Record<string, { x: number; y: number }>; stk: Record<string, StickerEdit>; add: Record<string, string[]> }
/** What someone changed about one sticker: its picture, size, turn, or that it is gone. */
export interface StickerEdit { n?: string; s?: number; r?: number; del?: boolean }
const KEY = 'vision-journal-2027';
const blank: Saved = { lang: 'tr', checks: {}, texts: {}, pos: {}, stk: {}, add: {} };
function load(): Saved { try { return { ...blank, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return blank; } }
export const saved = make<Saved>(load());
const past: Saved[] = [];
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(saved.get())); } catch { /* private mode: keep going in memory */ } };
export function change(p: Partial<Saved>, undoable = true) {
  if (undoable) { past.push(saved.get()); if (past.length > 80) past.shift(); }
  saved.set(p); write(); ui.set({ undo: past.length });
}
export function undo() { const last = past.pop(); if (last) { saved.set({ ...last, lang: saved.get().lang }); write(); } ui.set({ undo: past.length }); }
export function reset() { change({ checks: {}, texts: {}, pos: {}, stk: {}, add: {} }); }
export const toggle = (id: string) => change({ checks: { ...saved.get().checks, [id]: !saved.get().checks[id] } });
export function setText(id: string, v: string) {
  const texts = { ...saved.get().texts };
  if (v.trim()) texts[id] = v.trim(); else delete texts[id];
  change({ texts });
}

export const editSticker = (id: string, p: StickerEdit) => change({ stk: { ...saved.get().stk, [id]: { ...saved.get().stk[id], ...p } } });
export function addSticker(page: number, n: string) {
  const id = 'add.' + Date.now().toString(36), s = saved.get(), had = s.add[page] || [];
  change({ add: { ...s.add, [page]: [...had, id] }, stk: { ...s.stk, [id]: { n } }, pos: { ...s.pos, [id]: { x: 240 + had.length % 4 * 34, y: 320 + had.length % 4 * 34 } } });
  ui.set({ pick: id });
}

// ---- this visit only ----
export interface Ui {
  page: number; settled: boolean; portrait: boolean; seen: Record<number, true>; letter: boolean; arrange: boolean; pick: string | null; picker: 'add' | 'swap' | null;
  photo: string | null; menu: boolean; film: 'off' | 'count' | 'play' | 'pause' | 'end'; vertical: boolean;
  sound: boolean; piano: boolean; undo: number; toast: string; photos: Record<string, string>;
}
export const ui = make<Ui>({ page: 0, settled: true, portrait: false, seen: {}, letter: false, arrange: false, pick: null, picker: null, photo: null, menu: false, film: 'off', vertical: false, sound: false, piano: false, undo: 0, toast: '', photos: {} });

export const useSaved = <T,>(f: (s: Saved) => T) => useSyncExternalStore(saved.sub, () => f(saved.get()));
export const useUi = <T,>(f: (s: Ui) => T) => useSyncExternalStore(ui.sub, () => f(ui.get()));
let tt = 0;
export const toast = (t: string, ms = 3200) => { ui.set({ toast: t }); clearTimeout(tt); tt = window.setTimeout(() => ui.set({ toast: '' }), ms); };

// ---- own photos: IndexedDB, because pictures outgrow localStorage ----
const db = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function savePhoto(id: string, url: string | null) {
  const photos = { ...ui.get().photos }; if (url) photos[id] = url; else delete photos[id]; ui.set({ photos });
  try { const t = (await db()).transaction('photos', 'readwrite').objectStore('photos'); url ? t.put(url, id) : t.delete(id); } catch { /* stays for this visit */ }
}
export async function loadPhotos(slots: string[]) {
  const photos: Record<string, string> = {};
  // Optional assets.json beside the page: {"assets":[{"path":"photos/me.jpg","caption":"…","approved":true}]}
  if (!location.hostname.includes('claude')) try {
    const r = await fetch('./assets.json');
    if (r.ok) {
      const j = await r.json(); const list = (Array.isArray(j) ? j : j.assets || []).map((a: any) => typeof a === 'string' ? { path: a } : a).filter((a: any) => a.path && a.approved !== false);
      await Promise.all(list.slice(0, slots.length).map(async (a: any, i: number) => { const b = await (await fetch(a.path)).blob(); photos[a.slot || slots[i]] = await shrink(b); }));
    }
  } catch { /* no assets.json: the built-in photos stay */ }
  try {
    const s = (await db()).transaction('photos').objectStore('photos');
    await new Promise<void>(ok => { const c = s.openCursor(); c.onsuccess = () => { const k = c.result; if (k) { photos[String(k.key)] = k.value; k.continue(); } else ok(); }; c.onerror = () => ok(); });
  } catch { /* storage blocked */ }
  if (Object.keys(photos).length) ui.set({ photos });
}
export async function shrink(b: Blob) {
  const u = URL.createObjectURL(b); const im = new Image(); im.src = u; await im.decode();
  const k = Math.min(1, 1000 / Math.max(im.naturalWidth, im.naturalHeight)); const c = document.createElement('canvas');
  c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
  return c.toDataURL('image/jpeg', .85);
}
