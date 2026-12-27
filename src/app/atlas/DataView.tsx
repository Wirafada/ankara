"use client";
/** Halaman 13 · Panel data lingkungan (desain "13 Panel data"): kartu indikator, grafik garis interaktif + tabel, provinsi yang paling berubah. */
import Link from "next/link";
import { useState } from "react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useLive } from "./live";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { ASPECTS, STATUS_COLOR, bySlug, health, level, overall, provinces } from "./data";
import { series } from "./more";
import { Sample, Status } from "./ui";
import css from "./atlas.module.css";

const RANGES = [["7H", 7], ["30H", 30], ["12B", 12]] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const LINES = [["hutan", "#3FB27F"], ["cuaca", "#D9772C"], ["air", "#4C8FE0"]] as const;

function Mini({ vals, color }: { vals: number[]; color: string }) {
  const mn = Math.min(...vals), mx = Math.max(...vals);
  return <svg viewBox="0 0 100 30" aria-hidden="true" style={{ width: "100%", height: 30 }}>
    <polyline points={vals.map((v, i) => `${i * 100 / (vals.length - 1)},${28 - (v - mn) / (mx - mn || 1) * 24}`).join(" ")} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round"/>
  </svg>;
}

export default function DataView() {
  useLive();
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [scope, setScope] = useState("nasional");
  const [range, setRange] = useState(2);
  const [hov, setHov] = useState(-1);
  const [table, setTable] = useState(false);
  const N = RANGES[range][1];
  const seed = (scope.length * 31 + range * 7) % 97 + 3;
  const data = LINES.map(([k, c], i) => ({ k, c, label: ASPECTS.find(a => a.key === k)!.label, vals: series(seed + i * 101, N, scope === "nasional" ? 60 : health(scope, k), 9) }));
  const X = (i: number) => 44 + i * 800 / (N - 1), Y = (v: number) => 250 - v * 2.3;
  const xl = (i: number) => N === 12 ? MONTHS[i] : t("data.day", { n: i + 1 });
  const tiles = ASPECTS.map((a, i) => {
    const v = scope === "nasional" ? a.score : health(scope, a.key);
    return { a, v, vals: series(i * 17 + seed, 12, v, 10) };
  });
  const movers = provinces.map(p => ({ p, d: (p.slug.length * 13 % 19) - 9 })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 6);

  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <div className={css.head}><div><span className={css.tag}>{t("data.tag")}</span><h1>{t("data.title")}</h1><p className={css.muted}>{t("data.lead")}</p></div></div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
      <label className={css.pill} style={{ cursor: "default" }}>{t("data.scope")}
        <select value={scope} onChange={e => { setScope(e.target.value); setHov(-1); }} style={{ font: "inherit", border: 0, background: "none", color: "inherit", minHeight: 44 }}>
          <option value="nasional">{t("data.national")}</option>
          {provinces.slice().sort((a, b) => a.name.localeCompare(b.name)).map(p => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select></label>
      <div className={css.tabs} role="group" aria-label={t("data.range")} style={{ padding: 0 }}>
        {RANGES.map(([l], i) => <button key={l} type="button" className={css.pill} aria-pressed={range === i} onClick={() => { setRange(i); setHov(-1); }}>{t(`data.r${i}`)}</button>)}
      </div>
      <Sample/>
    </div>

    <section className={css.section} aria-label={t("data.tiles")}>
      <div className={css.cards}>
        <div className={css.panel}><span className={css.tag}>ANKARA INDEX</span><div className={css.score}><b>{scope === "nasional" ? overall : Math.round(tiles.reduce((s, x) => s + x.v, 0) / 6)}</b><span className={css.muted}>/ 100</span></div>
          <Status level={level(100 - (scope === "nasional" ? overall : Math.round(tiles.reduce((s, x) => s + x.v, 0) / 6)))}/></div>
        {tiles.map(({ a, v, vals }) => <Link prefetch={false} key={a.key} href={"/bidang/" + a.key} className={css.card}>
          <div className={css.cardTop}><span className={css.tag}>{a.label}</span><Status level={level(100 - v)}/></div>
          <div className={css.score}><b>{v}</b><span className={css.muted}>/ 100</span></div>
          <Mini vals={vals} color={a.scene[1]}/></Link>)}
      </div>
    </section>

    <section className={css.section} aria-labelledby="tren">
      <div className={css.head}><div><span className={css.tag}>{t("data.trendTag")}</span><h2 id="tren">{t("data.trendTitle", { scope: scope === "nasional" ? t("data.national") : bySlug(scope)!.name })}</h2></div>
        <button type="button" className={css.pill} aria-pressed={table} onClick={() => setTable(!table)}>{table ? t("data.showChart") : t("data.showTable")}</button></div>
      <div className={css.panel}>
        <div className={css.legend} style={{ marginBottom: 8 }}>{data.map(d => <span key={d.k}><i style={{ background: d.c, height: 4 }}/>{d.label}</span>)}</div>
        {!table ? <div style={{ position: "relative" }}>
          <svg viewBox="0 0 900 290" role="img" aria-label={t("data.chartAria")} style={{ width: "100%", height: "auto", display: "block" }}
            onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); const vx = (e.clientX - r.left) / r.width * 900; setHov(Math.max(0, Math.min(N - 1, Math.round((vx - 44) / 800 * (N - 1))))); }}
            onPointerLeave={e => { if (e.pointerType === "mouse") setHov(-1); }}>
            {[0, 25, 50, 75, 100].map(v => <g key={v}><line x1="44" x2="844" y1={Y(v)} y2={Y(v)} stroke="var(--line)"/>
              <text x="36" y={Y(v) + 4} textAnchor="end" style={{ font: "11px var(--font-isi)", fill: "var(--muted)" }}>{v}</text></g>)}
            {Array.from({ length: N }, (_, i) => i).filter(i => N !== 30 || i % 5 === 0).map(i => <text key={i} x={X(i)} y="276" textAnchor="middle" style={{ font: "11px var(--font-isi)", fill: "var(--muted)" }}>{N === 12 ? MONTHS[i] : i + 1}</text>)}
            {data.map(d => <g key={d.k}>
              <path d={"M" + d.vals.map((v, i) => `${X(i)},${Y(v)}`).join(" L")} fill="none" stroke={d.c} strokeWidth="2" strokeLinejoin="round"/>
              <circle cx={X(N - 1)} cy={Y(d.vals[N - 1])} r="4" fill={d.c} stroke="var(--surface)" strokeWidth="2"/>
              <text x={X(N - 1) + 8} y={Y(d.vals[N - 1]) + 4} style={{ font: "700 12px var(--font-isi)", fill: "var(--ink)" }}>{d.vals[N - 1]}</text>
            </g>)}
            {hov >= 0 && <g><line x1={X(hov)} x2={X(hov)} y1="10" y2="250" stroke="var(--muted)" strokeDasharray="3 3"/>
              {data.map(d => <circle key={d.k} cx={X(hov)} cy={Y(d.vals[hov])} r="5" fill={d.c} stroke="var(--surface)" strokeWidth="2"/>)}</g>}
          </svg>
          {hov >= 0 && <div className={css.panel} role="status" style={{ position: "absolute", top: 4, left: `min(${X(hov) / 9 + 2}%, 70%)`, padding: "8px 12px", pointerEvents: "none", boxShadow: "0 8px 24px -14px #000" }}>
            <b>{xl(hov)}</b>{data.map(d => <div key={d.k} style={{ display: "flex", gap: 8, alignItems: "center" }}><i style={{ width: 10, height: 10, borderRadius: 3, background: d.c }}/>{d.label}: <b>{d.vals[hov]}</b></div>)}</div>}
        </div> : <div tabIndex={0} role="region" aria-label={t("data.showTable")} style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
          <thead><tr><th style={{ textAlign: "left", padding: 8 }}>{t("data.when")}</th>{data.map(d => <th key={d.k} style={{ textAlign: "right", padding: 8 }}>{d.label}</th>)}</tr></thead>
          <tbody>{data[0].vals.map((_, i) => <tr key={i} style={{ borderTop: "1px solid var(--line)" }}><td style={{ padding: 8 }}>{xl(i)}</td>{data.map(d => <td key={d.k} style={{ textAlign: "right", padding: 8 }}>{d.vals[i]}</td>)}</tr>)}</tbody>
        </table></div>}
        <p className={css.hint} style={{ marginTop: 8 }}>{t("data.source")}</p>
      </div>
    </section>

    <section className={css.section} aria-labelledby="bergerak">
      <div className={css.head}><div><span className={css.tag}>{t("data.moversTag")}</span><h2 id="bergerak">{t("data.moversTitle")} <Sample/></h2></div></div>
      <div className={css.three}>{movers.map(({ p, d }, i) => { const a = ASPECTS[i % 6]; const v = health(p.slug, a.key);
        return <Link prefetch={false} key={p.slug} href={"/daerah/" + p.slug} className={css.card}>
          <div className={css.cardTop}><b>{p.name}</b><span style={{ color: `color-mix(in srgb, var(--ink) 75%, ${d < 0 ? STATUS_COLOR[4] : STATUS_COLOR[0]})`, fontWeight: 800 }}>{d > 0 ? "▲" : "▼"} {Math.abs(d)}</span></div>
          <small className={css.muted}>{a.label} · {v}/100</small><Mini vals={series(i * 9 + 5, 12, v, 12)} color={a.scene[1]}/></Link>; })}</div>
    </section>
  </main>;
}
