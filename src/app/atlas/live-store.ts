/** Skor sungguhan dari /api/index/latest, disimpan sekali per kunjungan (tanpa React, aman diimpor modul server).
 *  `health()` di data.ts membaca dari sini lebih dulu; komponen memanggil `useLive()` agar digambar ulang saat data tiba. */
import type { Aspect } from "./data";

export type LiveCell = { v: number; cov: number; at: string; src: string[] };
type State = { regions: Record<string, Partial<Record<Aspect, LiveCell>>>; computedAt: string | null; version: number };

let state: State = { regions: {}, computedAt: null, version: 0 };
const subs = new Set<() => void>();
let started = false;

function load() {
  if (started || typeof window === "undefined") return;
  started = true;
  fetch("/api/index/latest").then(r => r.ok ? r.json() : null).then(d => {
    if (!d?.regions) return;
    state = { regions: d.regions, computedAt: d.computedAt ?? null, version: state.version + 1 };
    subs.forEach(f => f());
  }).catch(() => { /* tetap memakai angka contoh */ });
}

export const liveOf = (slug: string, k: Aspect): LiveCell | undefined => state.regions[slug]?.[k];

/** Rata-rata nasional satu aspek; hanya dianggap ada bila minimal `min` provinsi punya data. */
export function liveAspect(k: Aspect, min = 30) {
  const cells = Object.values(state.regions).flatMap(r => r[k] ? [r[k]!] : []);
  if (cells.length < min) return { n: cells.length, avg: null as number | null, cov: 0, src: [] as string[] };
  return {
    n: cells.length,
    avg: Math.round(cells.reduce((s, c) => s + c.v, 0) / cells.length),
    cov: cells.reduce((s, c) => s + c.cov, 0) / cells.length,
    src: [...new Set(cells.flatMap(c => c.src))],
  };
}
export const liveCount = (k: Aspect) => Object.values(state.regions).filter(r => r[k]).length;

/** Untuk hook di live.ts: daftar pendengar, versi data, dan pemuat sekali jalan. */
export function subscribe(cb: () => void) { subs.add(cb); load(); return () => { subs.delete(cb); }; }
export const version = () => state.version;
