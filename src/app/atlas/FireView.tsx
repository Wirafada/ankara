"use client";
/** Halaman 10 · Isu Karhutla. Titik panas dari NASA FIRMS lewat /api/titik-panas; angka lain hanya yang punya sumber. */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, CircleCheck } from "lucide-react";
import type { HotWeek } from "@/lib/titik-panas";
import type { Article } from "../baca/articles";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { GRADE_COLOR, IUCN, IUCN_LEVEL, STATUS_COLOR, animalById, provinces } from "./data";
import { FIRE } from "./more";
import { AnimalArt, Scene } from "./ui";
import FireTable from "./FireTable";
import css from "./atlas.module.css";

const num = (n: number) => n.toLocaleString("id-ID");
const KAL = provinces.filter(p => p.island === "Kalimantan");
const BOX = KAL.reduce((b, p) => [Math.min(b[0], p.box[0]), Math.min(b[1], p.box[1]), Math.max(b[2], p.box[2]), Math.max(b[3], p.box[3])], [1e9, 1e9, -1e9, -1e9]);
/** Bujur-lintang ke koordinat geo.json. Dicocokkan dengan batas provinsi di indonesia-provinsi.geojson (selisih tengah < 1 satuan, sekitar 5 km). */
const xy = ([lng, lat]: [number, number]) => [20.008 * lng - 1880.8, 140.62 - 19.872 * lat];

function Kalimantan({ points }: { points: [number, number][] }) {
  const t = useT("atlas");
  const [x0, y0, x1, y1] = BOX, w = x1 - x0, pad = w * .1;
  return <svg viewBox={`${x0 - pad} ${y0 - pad / 2} ${w + pad * 2} ${y1 - y0 + pad}`} role="group" aria-label={t("fireLive.mapAria", { n: num(points.length) })} style={{ width: "100%", height: "auto", display: "block" }}>
    {KAL.map(p => <Link key={p.slug} href={"/daerah/" + p.slug} prefetch={false} aria-label={p.name}>
      <path d={p.d} fill="#3a2a22" stroke="#6b4a3a" strokeWidth={w / 400}><title>{p.name}</title></path></Link>)}
    <g pointerEvents="none" aria-hidden="true">
      {points.map((p, i) => { const [x, y] = xy(p); return <g key={i} fill="#FF7A3D"><circle cx={x} cy={y} r={w / 45} opacity=".18"/><circle cx={x} cy={y} r={w / 130} opacity=".9"/></g>; })}
      {KAL.map(p => <text key={p.slug} x={p.cx} y={p.cy} textAnchor="middle" style={{ font: `700 ${w / 38}px var(--font-isi)`, fill: "#fff", paintOrder: "stroke", stroke: "#0009", strokeWidth: w / 200 }}>
        {p.name.replace("Kalimantan ", "KAL. ").toUpperCase()}</text>)}
    </g>
  </svg>;
}

function Burned() {
  const t = useT("atlas");
  const { rows, src, url } = FIRE.burned, max = Math.max(...rows.map(r => r[1]));
  return <figure className={css.panel} style={{ margin: 0 }}>
    <svg viewBox="0 0 600 250" role="img" aria-label={t("fireLive.burnedAria")} style={{ width: "100%", height: "auto", maxWidth: 760, display: "block" }}>
      <line x1="10" x2="590" y1="215" y2="215" stroke="var(--line)"/>
      {rows.map(([y, v], i) => { const h = Math.max(2, v / max * 170), x = 22 + i * 116; return <g key={y}>
        <path d={`M${x} 215V${215 - h}h92V215z`} fill="#EE7A3D"/>
        <text x={x + 46} y={206 - h} textAnchor="middle" style={{ font: "700 15px var(--font-isi)", fill: "var(--ink)" }}>{num(Math.round(v))} {t("fireLive.ha")}</text>
        <text x={x + 46} y="237" textAnchor="middle" style={{ font: "15px var(--font-isi)", fill: "var(--muted)" }}>{y}</text></g>; })}
    </svg>
    <figcaption className={css.hint}>{t("source")}: <Src url={url}>{src}</Src></figcaption>
  </figure>;
}

const Src = ({ url, children }: { url: string; children: ReactNode }) =>
  <a href={url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>{children} <ArrowUpRight size={13} aria-hidden="true" style={{ display: "inline", verticalAlign: "-2px" }}/></a>;

/** Berita sungguhan dari Ruang baca yang judulnya membahas karhutla. */
const FIRE_WORDS = /karhutla|kebakaran (hutan|lahan)|titik panas|kabut asap|gambut/i;
function News() {
  const t = useT("atlas");
  const [rows, set] = useState<Article[] | null>();
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/bacaan", { signal: c.signal }).then(r => r.ok ? r.json() : Promise.reject())
      .then((d: { rows: Article[] }) => set(d.rows.filter(a => a.kind !== "penulis" && FIRE_WORDS.test(a.title)).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")).slice(0, 6)))
      .catch(() => { if (!c.signal.aborted) set(null); });
    return () => c.abort();
  }, []);
  if (rows === null) return <p className={css.muted}>{t("fireLive.newsError")}</p>;
  if (rows && !rows.length) return <p className={css.muted}>{t("gov.noNews")}</p>;
  return <ul className={css.news}>{rows?.map(a => <li key={a.id}><Link prefetch={false} href={"/baca/" + encodeURIComponent(a.id)}>
    <span className={css.grade} style={{ background: GRADE_COLOR[a.label] }}>{a.label}</span>
    <span><h3>{a.title}</h3><small>{a.source}{a.region ? " · " + (provinces.find(p => p.slug === a.region)?.name ?? a.region) : ""}</small></span></Link></li>)}</ul>;
}

export default function FireView() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [week, setWeek] = useState<HotWeek | null>();
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/titik-panas", { signal: c.signal }).then(r => r.ok ? r.json() : Promise.reject()).then(setWeek).catch(() => { if (!c.signal.aborted) setWeek(null); });
    return () => c.abort();
  }, []);
  const seen = week?.covered ? week : null;
  const wait = <p className={css.panel} role="status">{t(week === undefined ? "fireLive.loading" : week ? "fireLive.empty" : "fireLive.error")}</p>;
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <header className={css.hero} style={{ minHeight: 380, background: "#1c1210" }}>
      <Scene k="hutan"/>
      <span className={css.tag} style={{ color: "#fff", opacity: .85 }}>{t("fire.tag")}</span>
      <h1>{t("fire.title")}</h1>
      <p>{t("fire.lead")}</p>
    </header>

    <section className={css.section} aria-label={t("fireLive.country")}>
      <div className={css.cards} style={{ gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,230px),1fr))" }}>
        {seen && [[t("fireLive.country"), seen.total], [t("fireLive.kal"), seen.kalimantan.length]].map(([k, v]) => <div key={k} className={css.panel}>
          <b style={{ font: "700 30px var(--font-judul)" }}>{num(Number(v))}</b><p>{k}</p><small className={css.muted}>{t("fireLive.covered", { n: seen.covered })}</small></div>)}
        {FIRE.stats.map(s => <div key={s.k} className={css.panel}><b style={{ font: "700 30px var(--font-judul)" }}>{s.v}</b><p>{s.k}</p><small className={css.muted}><Src url={s.url}>{s.src}</Src></small></div>)}
      </div>
    </section>

    <section className={css.section} aria-labelledby="peta-api">
      <div className={css.head}><div><span className={css.tag}>{t("fire.mapTag")}</span><h2 id="peta-api">{t("fireLive.mapTitle")}</h2>
        <p className={css.muted}>{t("fireLive.mapLead")}</p></div>
        <Link prefetch={false} className={css.link} href="/peta?aspek=hutan&wilayah=kalimantan-tengah">{t("openMap")} <ArrowRight size={16} aria-hidden="true"/></Link></div>
      {seen ? <div className={css.atlas}>
        <div className={css.panel} style={{ background: "#14100e", padding: 10 }}><Kalimantan points={seen.kalimantan}/></div>
        <div className={css.side}><div className={css.panel}>
          <span className={css.tag}>{t("fireLive.daily")}</span>
          <dl className={css.rows} style={{ marginTop: 8 }}>{seen.days.map(d => <div key={d.date}>
            <dt>{new Date(d.date + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "long", timeZone: "UTC" })}</dt>
            <dd>{d.n === null ? t("fireLive.unseen") : t("fireLive.points", { n: num(d.n) })}</dd></div>)}</dl>
          <p className={css.hint} style={{ marginTop: 12 }}>{t("fireLive.caveat")} <Src url="https://firms.modaps.eosdis.nasa.gov/">NASA FIRMS</Src></p>
        </div></div>
      </div> : wait}
    </section>

    {seen && <section className={css.section} aria-labelledby="tabel-api">
      <div className={css.head}><div><span className={css.tag}>{t("fire.tableTag")}</span><h2 id="tabel-api">{t("fireLive.tableTitle")}</h2><p className={css.muted}>{t("fireLive.tableLead")}</p></div></div>
      <FireTable week={seen}/>
    </section>}

    <section className={css.section} aria-labelledby="terbakar">
      <div className={css.head}><div><span className={css.tag}>{t("fireLive.burnedTag")}</span><h2 id="terbakar">{t("fireLive.burnedTitle")}</h2></div></div>
      <Burned/>
    </section>

    <section className={css.section} aria-labelledby="dampak">
      <div className={css.head}><div><span className={css.tag}>{t("fire.impactTag")}</span><h2 id="dampak">{t("fire.impactTitle")}</h2></div></div>
      <div className={css.cards}>{FIRE.impacts.map(i => <article key={i.k} className={css.panel}><span className={css.tag}>{i.k}</span>
        {i.v && <b style={{ font: "700 24px var(--font-judul)", display: "block", margin: "6px 0" }}>{i.v}</b>}<p className={css.muted}>{i.d}</p>{i.url && <small className={css.muted}><Src url={i.url}>{i.src}</Src></small>}</article>)}</div>
    </section>

    <section className={css.section} aria-labelledby="satwa-api">
      <div className={css.head}><div><span className={css.tag}>{t("fire.animalsTag")}</span><h2 id="satwa-api">{t("fire.animalsTitle")}</h2></div></div>
      <div className={css.grid38}>{FIRE.animals.map(id => { const a = animalById(id); if (!a) return null; return <Link prefetch={false} key={id} href={"/satwa/" + id}>
        <AnimalArt a={a}/><b>{a.name}</b><i className={css.muted}>{a.latin}</i><span className={css.badge} style={{ background: STATUS_COLOR[IUCN_LEVEL[a.iucn]] }}>{IUCN[a.iucn]}</span></Link>; })}</div>
    </section>

    <section className={css.section} aria-labelledby="kebijakan">
      <div className={css.head}><div><span className={css.tag}>{t("fire.policyTag")}</span><h2 id="kebijakan">{t("fire.policyTitle")}</h2></div></div>
      <ol className={`${css.panel} ${css.signs}`} style={{ listStyle: "none", gap: 16, padding: 20 }}>
          {FIRE.policy.map(([y, title, d, src]) => <li key={title}><b style={{ minWidth: 52 }}>{y}</b><span><b>{title}</b><br/><span className={css.muted}>{d}</span><br/><small className={css.muted}>{src}</small></span></li>)}
      </ol>
    </section>

    <section className={css.section} aria-labelledby="berita-api">
      <div className={css.head}><div><span className={css.tag}>{t("newsTag")}</span><h2 id="berita-api">{t("relatedNews")}</h2></div></div>
      <News/>
    </section>

    <section className={css.section} aria-labelledby="solusi-api">
      <div className={css.head}><div><span className={css.tag}>{t("solutionsTag")}</span><h2 id="solusi-api">{t("fire.solveTitle")}</h2></div>
        <Link prefetch={false} className={css.link} href="/donasi/karhutla">{t("fire.donate")} <ArrowRight size={16} aria-hidden="true"/></Link></div>
      <div className={css.cards}>{FIRE.solve.map(([who, steps]) => <article key={who} className={css.panel}><h3>{who}</h3>
        <ol className={css.signs} style={{ marginTop: 10 }}>{steps.map(s => <li key={s}><CircleCheck size={17} color={STATUS_COLOR[0]} aria-hidden="true"/>{s}</li>)}</ol></article>)}</div>
    </section>
  </main>;
}
