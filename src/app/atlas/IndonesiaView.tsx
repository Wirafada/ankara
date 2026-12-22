"use client";
/** Profil daerah tingkat Indonesia (desain "09 Profil daerah"): pemangku kebijakan nasional, daftar 38 provinsi, berita yang disaring AI. */
import Link from "next/link";
import { useState } from "react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { STATUS_COLOR, islands, level, provinces } from "./data";
import { OFFICIALS } from "./gov";
import { OrgTree, RelatedNews, Timeline } from "./gov-ui";
import { PRESIDENTS } from "./gov";
import { Shape, avgOf, statusName } from "./RegionBits";
import { Sample } from "./ui";
import css from "./atlas.module.css";
import r from "./read.module.css";

export default function IndonesiaView() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [isl, setIsl] = useState("Semua");
  const nat = OFFICIALS.filter(o => o.level === "nasional");
  const avg = Math.round(provinces.reduce((s, p) => s + avgOf(p.slug), 0) / provinces.length);
  const list = provinces.filter(p => isl === "Semua" || p.island === isl);
  const islandNames = ["Semua", ...Array.from(new Set(provinces.map(p => p.island)))];
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <nav className={r.crumb} aria-label={t("crumbs")}><b>Indonesia</b></nav>
    <div className={r.hero}>
      <div className={css.panel} style={{ display: "grid", gap: 12, alignContent: "start" }}>
        <span className={css.tag}>{t("gov.nationTag")}</span>
        <h1>Indonesia</h1>
        <div className={css.score}><b style={{ fontSize: 54 }}>{avg}</b><span className={css.muted}>/ 100 · {statusName(avg)}</span><Sample/></div>
        <p className={css.muted}>{t("gov.nationLead", { n: provinces.length })}</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link prefetch={false} className={css.pill} href="/peta">{t("seeOnMap")}</Link>
          <Link prefetch={false} className={css.pill} href="/baca">{t("read.title")}</Link>
        </div>
      </div>
      <div className={css.mapBox} style={{ background: "var(--sea)" }}>
        <svg viewBox="14 12 936 356" style={{ width: "100%", height: "100%", minHeight: 220, display: "block" }} role="img" aria-label={t("gov.mapLabel")}>
          {provinces.map(p => <a key={p.slug} href={"/daerah/" + p.slug}><path d={p.d} fill={STATUS_COLOR[level(100 - avgOf(p.slug))]} stroke="var(--surface)" strokeWidth={.8}><title>{`${p.name} · ${avgOf(p.slug)}`}</title></path></a>)}
        </svg>
      </div>
    </div>

    <section className={css.section} aria-labelledby="pemangku">
      <div className={css.head}><div><span className={css.tag}>{t("gov.holdersTag")}</span><h2 id="pemangku">{t("gov.nationHolders")}</h2>
        <p className={css.muted}>{t("gov.holdersLead")}</p></div></div>
      <OrgTree top={nat.slice(0, 2)} rest={nat.slice(2)}/>
    </section>

    <section className={css.section} aria-labelledby="sejarah">
      <div className={css.head}><div><span className={css.tag}>{t("gov.historyTag")}</span><h2 id="sejarah">{t("gov.presidents")}</h2></div>
        <Link prefetch={false} className={css.pill} href="/pejabat/presiden">{t("gov.presProfile")}</Link></div>
      <div className={css.panel}><Timeline items={PRESIDENTS} current="Prabowo Subianto"/></div>
    </section>

    <section className={css.section} aria-labelledby="provinsi">
      <div className={css.head}><div><span className={css.tag}>{t("gov.regionTag")}</span><h2 id="provinsi">{t("gov.provList")}</h2></div>
        <div className={r.chips} role="group" aria-label={t("gov.island")}>{islandNames.map(n => <button key={n} className={r.chip} aria-pressed={isl === n} onClick={() => setIsl(n)}>{n === "Semua" ? t("gov.all") : n}</button>)}</div></div>
      <div className={r.provGrid}>{list.map(p => { const v = avgOf(p.slug); return <Link prefetch={false} key={p.slug} href={"/daerah/" + p.slug} className={r.prov}>
        <Shape p={p}/><span><b>{p.name}</b><small>{p.island}</small><em>{t("gov.index", { v })} · {statusName(v)}</em></span></Link>; })}</div>
      <p className={css.muted} style={{ marginTop: 10, fontSize: 13 }}>{t("gov.islandsNote", { n: islands.length })}</p>
    </section>

    <section className={css.section} aria-labelledby="berita-nasional">
      <div className={css.head}><div><span className={css.tag}>{t("gov.newsTag")}</span><h2 id="berita-nasional">{t("gov.newsNation")}</h2></div></div>
      <div className={css.panel}><RelatedNews region="indonesia" keywords={["nasional", "pemerintah", "menteri", "kementerian", "presiden", "karhutla", "pencemaran", "satwa"]} limit={8}/></div>
    </section>
  </main>;
}
