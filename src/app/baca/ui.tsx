"use client";
/** Potongan Ruang baca: sampul (gambar mitra atau ilustrasi ANKARA), avatar sumber, penyimpanan pilihan pembaca. */
import { useEffect, useState } from "react";
import { Scene } from "../atlas/ui";
import { ASPECTS } from "../atlas/data";
import type { Article } from "./articles";
import r from "../atlas/read.module.css";

const seed = (id: string) => [...id].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7);
export function Cover({ a, big }: { a: Article; big?: boolean }) {
  const label = ASPECTS.find(x => x.key === a.aspect)?.short;
  return <div className={big ? r.cover : r.thumb}>
    {a.image ? <img src={a.image} alt="" loading="lazy" referrerPolicy="no-referrer"/>
      : <div style={{ width: "100%", height: "100%", filter: `hue-rotate(${seed(a.id) % 50 - 25}deg) saturate(${.85 + seed(a.id) % 30 / 100})`, transform: seed(a.id) % 2 ? "scaleX(-1)" : undefined }}><Scene k={a.aspect}/></div>}
    {!big && <span>{label}</span>}
  </div>;
}
const HUE = ["#2B6CB0", "#2F855A", "#B7791F", "#9B2C2C", "#6B46C1", "#2C7A7B"];
export function Avatar({ name }: { name: string }) {
  const h = [...name].reduce((s, c) => s + c.charCodeAt(0), 0);
  return <span className={r.avatar} style={{ background: HUE[h % HUE.length] }} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>;
}

export type ReadPrefs = { topics: string[]; region: string; saved: string[]; hidden: string[]; seen: string[] };
const KEY = "ankara.baca.v1", BLANK: ReadPrefs = { topics: [], region: "", saved: [], hidden: [], seen: [] };
export function useReadPrefs() {
  const [p, set] = useState<ReadPrefs>(BLANK);
  const [ready, setReady] = useState(false);
  useEffect(() => { queueMicrotask(() => { try { set({ ...BLANK, ...JSON.parse(localStorage.getItem(KEY) || "{}") }); } catch { /* kosong */ } setReady(true); }); }, []);
  const update = (patch: Partial<ReadPrefs>) => set(prev => { const next = { ...prev, ...patch }; try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* penuh */ } return next; });
  const toggle = (k: "topics" | "saved" | "hidden", v: string) => update({ [k]: p[k].includes(v) ? p[k].filter(x => x !== v) : [...p[k], v].slice(-300) });
  return { p, ready, update, toggle };
}
