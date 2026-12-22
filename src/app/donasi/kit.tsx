"use client";
/** Potongan bersama halaman Aksi: ilustrasi program, bilah progres, data publik donasi. */
import { useEffect, useState } from "react";
import type { Channel, Program, Totals } from "@/lib/donasi";
import { Landscape } from "./Campaign";
import a from "./aksi.module.css";

export type Recent = { program: string; kind: string; name: string; message: string | null; at: string; books: number | null };
export type Pub = { programs: Program[]; totals: Record<string, Totals>; channels: Channel[]; recent: Recent[] };
export function usePublic() {
  const [d, set] = useState<Pub | null | undefined>();
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/donasi", { signal: c.signal, cache: "no-store" }).then(r => r.ok ? r.json() : null).then(j => set(j?.programs ? j : null)).catch(() => { if (!c.signal.aborted) set(null); });
    return () => c.abort();
  }, []);
  return d;
}
export const EMPTY: Totals = { money: 0, books: 0, donors: 0, outMoney: 0, outBooks: 0, pending: 0 };

export function BookArt() {
  return <svg viewBox="0 0 800 450" aria-hidden="true">
    <rect width="800" height="450" fill="#F3E3C3"/><circle cx="640" cy="110" r="70" fill="#FFF4D6"/>
    <path d="M0 330Q200 280 400 320T800 300V450H0Z" fill="#9CC5A1"/><path d="M0 380Q260 340 520 380T800 370V450H0Z" fill="#5E9C76"/>
    {[["#C0392B", 210], ["#2F7FB5", 262], ["#E0A526", 314], ["#3E9A63", 366], ["#8E44AD", 418]].map(([c, x], i) =>
      <g key={i} transform={`translate(${x} ${150 + (i % 2) * 12})`}><rect width="46" height={190 - (i % 2) * 12} rx="4" fill={c as string}/><rect x="8" y="22" width="30" height="6" rx="3" fill="#fff8"/><rect x="8" y="34" width="20" height="4" rx="2" fill="#fff6"/></g>)}
    <g transform="translate(486 228) rotate(-14)"><rect width="150" height="104" rx="6" fill="#fff"/><path d="M75 0V104" stroke="#d9cbb0" strokeWidth="3"/>{[18, 32, 46, 60, 74].map(y => <g key={y}><rect x="12" y={y} width="50" height="4" rx="2" fill="#cdbb98"/><rect x="88" y={y} width="50" height="4" rx="2" fill="#cdbb98"/></g>)}</g>
  </svg>;
}
export function ProgramArt({ p }: { p: Program }) {
  const i = ["gambut", "udara", "sungai"].indexOf(p.slug);
  return i >= 0 ? <Landscape index={i}/> : <BookArt/>;
}
export function Bar({ value, max, label }: { value: number; max: number | null; label: string }) {
  const pct = max ? Math.min(100, Math.round(value / max * 100)) : 0;
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className={a.bar}><i style={{ width: (max ? pct : 0) + "%" }}/></div>;
}
export const STATUS_PROG: Record<string, string> = { pratinjau: "Pratinjau", buka: "Dibuka", tutup: "Ditutup" };

/** Perkecil foto di perangkat sebelum dikirim (JPEG/WebP, sisi terpanjang ≤ max). */
export async function shrinkPhoto(file: File, max = 1400, limit = 950_000) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 15 * 1024 * 1024) throw Error("Pakai foto JPG, PNG, atau WebP (maks 15 MB sebelum diperkecil).");
  const bmp = await createImageBitmap(file);
  try {
    const r = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * r); cv.height = Math.round(bmp.height * r);
    const cx = cv.getContext("2d")!; cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
    let q = .85, out = cv.toDataURL("image/jpeg", q);
    while (out.length * .75 > limit && q > .4) { q -= .1; out = cv.toDataURL("image/jpeg", q); }
    if (out.length * .75 > limit) throw Error("Foto terlalu besar meski sudah diperkecil.");
    return out;
  } finally { bmp.close(); }
}
export const MINE = "ankara.donasiku.v1";
