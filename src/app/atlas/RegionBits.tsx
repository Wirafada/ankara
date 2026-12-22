"use client";
/** Potongan bersama profil daerah: bentuk provinsi kecil + skor rata-rata. */
import { ASPECTS, STATUS, STATUS_COLOR, health, level, type Province } from "./data";

export const avgOf = (slug: string) => Math.round(ASPECTS.reduce((s, a) => s + health(slug, a.key), 0) / ASPECTS.length);
export function Shape({ p, size = 56, fill }: { p: Province; size?: number; fill?: string }) {
  const [x0, y0, x1, y1] = p.box, pad = Math.max(x1 - x0, y1 - y0) * .08 + 1;
  const lv = level(100 - avgOf(p.slug));
  return <svg width={size} height={size} viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <path d={p.d} fill={fill ?? STATUS_COLOR[lv]}/></svg>;
}
export const statusName = (score: number) => STATUS[level(100 - score)];
