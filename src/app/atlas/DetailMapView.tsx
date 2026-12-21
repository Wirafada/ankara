"use client";
/** Halaman 14 · Peta detail (desain "14 Peta detail, level 3, HUD"): satu provinsi, garis lintang-bujur, titik panas, laporan warga, klaster. */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { bySlug, provinces } from "./data";
import { CAPITALS } from "./more";
import css from "./atlas.module.css";

type Pt = [number, number];
const rings = (d: string): Pt[][] => d.split("Z").map(s => (s.match(/-?[\d.]+,-?[\d.]+/g) ?? []).map(p => p.split(",").map(Number) as Pt)).filter(r => r.length > 2);
const inside = (x: number, y: number, rs: Pt[][]) => { let c = false; for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const QUICK = ["kalimantan-tengah", "riau", "dki-jakarta", "papua-selatan"];
const CLUSTERS: Record<string, string[]> = { "kalimantan-tengah": ["Pulang Pisau", "Kapuas", "Katingan"], "riau": ["Pelalawan", "Bengkalis", "Indragiri Hilir"], "papua-selatan": ["Merauke", "Boven Digoel"] };

function build(slug: string) {
  const p = bySlug(slug)!;
  const rs = rings(p.d);
  const [x0, y0, x1, y1] = p.box, w = x1 - x0, h = y1 - y0;
  let seed = 3; for (const ch of slug) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const want = slug === "kalimantan-tengah" ? 260 : slug === "riau" ? 160 : slug === "papua-selatan" ? 70 : 14;
  const dots: Pt[] = [], reports: Pt[] = [];
  for (let i = 0; i < 6000 && dots.length < want; i++) { const x = x0 + rnd() * w, y = y0 + rnd() * h; if (inside(x, y, rs) && rnd() < .35 + .65 * (y - y0) / h) dots.push([x, y]); }
  for (let i = 0; i < 3000 && reports.length < 12; i++) { const x = x0 + rnd() * w, y = y0 + rnd() * h; if (inside(x, y, rs)) reports.push([x, y]); }
  const names = CLUSTERS[slug] ?? [CAPITALS[slug]?.[0] ?? p.name];
  const clusters = names.map((label, i) => { const d = dots[Math.floor((i + .5) * dots.length / names.length)] ?? [p.cx, p.cy]; return { label, x: d[0], y: d[1], hot: 20 + Math.round(rnd() * 80), rep: 1 + Math.round(rnd() * 6) }; });
  return { p, dots, reports, clusters };
}

export default function DetailMapView() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [slug, setSlug] = useState("kalimantan-tengah");
  const [z, setZ] = useState(1);
  const [sel, setSel] = useState(-1);
  const [lay, setLay] = useState({ fire: true, report: true, links: true });
  useEffect(() => { const w = new URLSearchParams(location.search).get("wilayah"); if (w && bySlug(w)) queueMicrotask(() => setSlug(w)); }, []);
  const m = useMemo(() => build(slug), [slug]);
  const { p } = m;
  const [x0, y0, x1, y1] = p.box;
  const W = Math.max((x1 - x0) * 1.3, (y1 - y0) * 1.3 * 16 / 11, 8) / z, H = W * 11 / 16;
  const cx = sel >= 0 ? m.clusters[sel].x : (x0 + x1) / 2, cy = sel >= 0 ? m.clusters[sel].y : (y0 + y1) / 2;
  const u = W / 160;
  const vb = `${cx - W / 2} ${cy - H / 2} ${W} ${H}`;
  const grid = Array.from({ length: 9 }, (_, i) => i);
  const c = m.clusters[sel];
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <div className={css.head}><div><span className={css.tag}>{t("detail.tag")}</span><h1>{t("detail.title", { name: p.name })}</h1><p className={css.muted}>{t("detail.lead")}</p></div>
      <Link prefetch={false} className={css.pill} href={"/daerah/" + slug}>{t("openProfile")}</Link></div>
    <div className={`${css.tabs} ${css.wrap}`} role="group" aria-label={t("econ.province")}>
      {QUICK.map(s => <button key={s} type="button" className={css.pill} aria-pressed={slug === s} onClick={() => { setSlug(s); setSel(-1); setZ(1); }}>{bySlug(s)!.name}</button>)}
      <label className={css.pill} style={{ cursor: "default" }}>{t("near.pick")}
        <select value={slug} onChange={e => { setSlug(e.target.value); setSel(-1); setZ(1); }} style={{ font: "inherit", border: 0, background: "none", color: "inherit", minHeight: 40 }}>
          {provinces.slice().sort((a, b) => a.name.localeCompare(b.name)).map(q => <option key={q.slug} value={q.slug}>{q.name}</option>)}</select></label>
    </div>
    <div className={`${css.section} ${css.atlas}`} style={{ marginTop: 14 }}>
      <div className={css.mapBox} style={{ background: "#04140A", borderColor: "#1F4A2E" }}>
        <svg viewBox={vb} className={css.map} style={{ aspectRatio: "16/11" }} role="img" aria-label={t("detail.aria", { name: p.name })}>
          {grid.map(i => <line key={"v" + i} x1={cx - W / 2 + i * W / 8} x2={cx - W / 2 + i * W / 8} y1={cy - H / 2} y2={cy + H / 2} stroke="#1F4A2E" strokeWidth={.25 * u}/>)}
          {grid.map(i => <line key={"h" + i} y1={cy - H / 2 + i * H / 8} y2={cy - H / 2 + i * H / 8} x1={cx - W / 2} x2={cx + W / 2} stroke="#1F4A2E" strokeWidth={.25 * u}/>)}
          {provinces.filter(q => q.slug !== slug).map(q => <path key={q.slug} d={q.d} fill="#0B2414" stroke="#1F4A2E" strokeWidth={.4 * u}/>)}
          <path d={p.d} fill="#0F3A1F" stroke="#5FD38A" strokeWidth={.9 * u}/>
          {lay.links && m.clusters.slice(1).map((q, i) => <line key={"l" + i} x1={m.clusters[i].x} y1={m.clusters[i].y} x2={q.x} y2={q.y} stroke="#5FD38A" strokeWidth={.4 * u} strokeDasharray={`${1.2 * u} ${1.2 * u}`}/>)}
          {lay.fire && m.dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={.55 * u} fill="#FF8A3D"/>)}
          {lay.report && m.reports.map(([x, y], i) => <rect key={"r" + i} x={x - .6 * u} y={y - .6 * u} width={1.2 * u} height={1.2 * u} fill="#7CC4FF"/>)}
          {m.clusters.map((q, i) => <g key={q.label} role="button" tabIndex={0} aria-label={q.label} onClick={() => setSel(i)} onKeyDown={e => { if (e.key === "Enter") setSel(i); }} style={{ cursor: "pointer" }}>
            <circle cx={q.x} cy={q.y} r={4 * u} fill="none" stroke={i === 0 ? "#FF8A3D" : "#5FD38A"} strokeWidth={.5 * u}/><circle cx={q.x} cy={q.y} r={.9 * u} fill={i === 0 ? "#FF8A3D" : "#5FD38A"}/>
            <text x={q.x + 2.6 * u} y={q.y - 2.2 * u} style={{ font: `700 ${2.6 * u}px var(--font-isi)`, fill: "#D8F5E1" }}>{q.label}</text></g>)}
        </svg>
        <div className={css.tools}>
          <button type="button" onClick={() => setZ(v => Math.min(3, v + .5))} aria-label={t("zoomIn")}><ZoomIn size={20} aria-hidden="true"/></button>
          <button type="button" onClick={() => setZ(v => Math.max(1, v - .5))} aria-label={t("zoomOut")}><ZoomOut size={20} aria-hidden="true"/></button>
        </div>
      </div>
      <aside className={css.side}>
        <div className={css.panel} style={{ background: "#0B1A10", color: "#D8F5E1", borderColor: "#1F4A2E" }}>
          <span className={css.tag} style={{ color: "#8FD3A6" }}>{c ? t("detail.cluster") : t("detail.summary")}</span>
          <h2 style={{ color: "#fff", margin: "4px 0 8px" }}>{c ? c.label : p.name} <span className={css.sample} style={{ color: "#8FD3A6", borderColor: "#8FD3A6" }}>{t("sample")}</span></h2>
          <dl className={css.rows}>{(c ? [[t("detail.hot"), String(c.hot)], [t("detail.reports"), String(c.rep)], [t("detail.peat"), sel === 0 ? t("detail.peatYes") : t("detail.peatSome")]]
            : [[t("detail.hot24"), String(m.dots.length)], [t("detail.reports"), String(m.reports.length)], [t("detail.clusters"), String(m.clusters.length)]]).map(([k, v]) =>
            <div key={k} style={{ borderColor: "#1F4A2E" }}><dt style={{ color: "#8FD3A6" }}>{k}</dt><dd>{v}</dd></div>)}</dl>
          {c && <button type="button" className={css.pill} style={{ marginTop: 10 }} onClick={() => setSel(-1)}>{t("detail.back")}</button>}
        </div>
        <div className={css.panel}>
          <span className={css.tag}>{t("detail.layers")}</span>
          <div style={{ display: "grid", gap: 6, marginTop: 8 }}>{([["fire", "#FF8A3D"], ["report", "#7CC4FF"], ["links", "#5FD38A"]] as const).map(([k, col]) =>
            <label key={k} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}><input type="checkbox" checked={lay[k]} onChange={() => setLay(l => ({ ...l, [k]: !l[k] }))} style={{ width: 20, height: 20 }}/>
              <i style={{ width: 14, height: 14, borderRadius: k === "report" ? 3 : 7, background: col }}/>{t(`detail.l_${k}`)}</label>)}</div>
        </div>
        <p className={css.hint}>{t("detail.note")}</p>
      </aside>
    </div>
  </main>;
}
