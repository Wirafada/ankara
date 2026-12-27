"use client";
/** Halaman 10 · Isu Karhutla (desain "10 Isu Karhutla"). Angka berkurung siku menunggu data tim. */
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CircleCheck } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import LabelWhy, { basisOf } from "./LabelWhy";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { GRADE_COLOR, IUCN, IUCN_LEVEL, STATUS_COLOR, animalById, provinces } from "./data";
import { FIRE } from "./more";
import { AnimalArt, Sample, Scene, Status } from "./ui";
import FireTable from "./FireTable";
import css from "./atlas.module.css";

type Pt = [number, number];
const rings = (d: string): Pt[][] => d.split("Z").map(seg => (seg.match(/-?[\d.]+,-?[\d.]+/g) ?? []).map(p => p.split(",").map(Number) as Pt)).filter(r => r.length > 2);
const inside = (x: number, y: number, rs: Pt[][]) => {
  let c = false;
  for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const WEIGHT: Record<string, number> = { "kalimantan-tengah": 1, "kalimantan-barat": .9, "kalimantan-selatan": .8, "kalimantan-timur": .45, "kalimantan-utara": .25 };

function buildKalimantan() {
    const ps = provinces.filter(p => p.island === "Kalimantan").map(p => ({ p, rs: rings(p.d) }));
    const [x0, y0, x1, y1] = ps.reduce((b, { p }) => [Math.min(b[0], p.box[0]), Math.min(b[1], p.box[1]), Math.max(b[2], p.box[2]), Math.max(b[3], p.box[3])], [1e9, 1e9, -1e9, -1e9]);
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const dots: Pt[] = [];
    for (let i = 0; i < 4000 && dots.length < 320; i++) {
      const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
      const hit = ps.find(q => inside(x, y, q.rs));
      if (hit && rnd() < (WEIGHT[hit.p.slug] ?? .5) * (.4 + .6 * (y - y0) / (y1 - y0))) dots.push([x, y]);
    }
    return { ps, dots, box: [x0, y0, x1, y1] };
}
const KAL = buildKalimantan();
/** Peta Kalimantan dengan titik panas contoh (tetap, bukan data satelit). */
function Kalimantan() {
  const t = useT("atlas");
  const map = KAL;
  const [x0, y0, x1, y1] = map.box, w = x1 - x0, pad = w * .1;
  return <svg viewBox={`${x0 - pad} ${y0 - pad / 2} ${w + pad * 2} ${y1 - y0 + pad}`} role="img" aria-label={t("fire.mapAria")} style={{ width: "100%", height: "auto", display: "block" }}>
    {map.ps.map(({ p }) => <Link key={p.slug} href={"/daerah/" + p.slug} prefetch={false}>
      <path d={p.d} fill="#3a2a22" stroke="#6b4a3a" strokeWidth={w / 400}><title>{p.name}</title></path></Link>)}
    {map.dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={w / 230} fill="#FF7A3D" opacity=".85"/>)}
    {map.dots.filter((_, i) => i % 9 === 0).map(([x, y], i) => <circle key={"g" + i} cx={x} cy={y} r={w / 90} fill="#FF7A3D" opacity=".18"/>)}
    {map.ps.map(({ p }) => <text key={"t" + p.slug} x={p.cx} y={p.cy} textAnchor="middle" style={{ font: `700 ${w / 38}px var(--font-isi)`, fill: "#fff", paintOrder: "stroke", stroke: "#0006", strokeWidth: w / 200 }}>
      {p.name.replace("Kalimantan ", "KAL. ").toUpperCase()}</text>)}
  </svg>;
}

function Bars() {
  const t = useT("atlas");
  const [hover, setHover] = useState(-1);
  const max = Math.max(...FIRE.hotspots);
  return <figure style={{ margin: 0 }}>
    <svg viewBox="0 0 600 230" role="img" aria-label={t("fire.barsAria")} style={{ width: "100%", height: "auto" }} onMouseLeave={() => setHover(-1)}>
      {[0, 500, 1000, 1500, 2000].map(v => <g key={v}><line x1="34" x2="590" y1={200 - v / max * 170} y2={200 - v / max * 170} stroke="var(--line)"/>
        <text x="28" y={204 - v / max * 170} textAnchor="end" style={{ font: "11px var(--font-isi)", fill: "var(--muted)" }}>{v}</text></g>)}
      {FIRE.hotspots.map((v, i) => {
        const h = v / max * 170, x = 42 + i * 46, c = v > 1000 ? STATUS_COLOR[4] : v > 300 ? STATUS_COLOR[3] : STATUS_COLOR[2];
        return <g key={i} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${FIRE.months[i]}: ${v}`}>
          <rect x={x - 4} y="20" width="42" height="190" fill="transparent"/>
          <path d={`M${x} 200 V${200 - h + 4} q0 -4 4 -4 h26 q4 0 4 4 V200z`} fill={c} opacity={hover < 0 || hover === i ? 1 : .45}/>
          <text x={x + 17} y="220" textAnchor="middle" style={{ font: "11px var(--font-isi)", fill: "var(--muted)" }}>{FIRE.months[i]}</text>
          {hover === i && <text x={x + 17} y={192 - h} textAnchor="middle" style={{ font: "700 12px var(--font-isi)", fill: "var(--ink)" }}>{v}</text>}
        </g>;
      })}
    </svg>
    <figcaption className={css.hint}>{t("fire.barsCaption")} <Sample/></figcaption>
  </figure>;
}

export default function FireView() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [joined, setJoined] = useState<Record<string, boolean>>({});
  const overall = Math.round(FIRE.rubric.reduce((a, r) => a + r[2], 0) / FIRE.rubric.length);
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <header className={css.hero} style={{ minHeight: 380, background: "#1c1210" }}>
      <Scene k="hutan"/>
      <span className={css.tag} style={{ color: "#fff", opacity: .85 }}>{t("fire.tag")}</span>
      <h1>{t("fire.title")}</h1>
      <p>{t("fire.lead")}</p>
      <div className={css.heroStats}>{FIRE.victims.map(v => <span key={v.label}>{v.label}</span>)}</div>
    </header>

    <section className={css.section} aria-labelledby="angka">
      <div className={css.cards}>
        {FIRE.stats.map(s => <div key={s.k} className={css.panel}><b style={{ font: "700 30px var(--font-judul)" }}>{s.v}</b><p>{s.k}</p><small className={css.muted}>{s.src}</small></div>)}
      </div>
    </section>

    <section className={css.section} aria-labelledby="peta-api">
      <div className={css.head}><div><span className={css.tag}>{t("fire.mapTag")}</span><h2 id="peta-api">{t("fire.mapTitle")} <Sample/></h2>
        <p className={css.muted}>{t("fire.mapLead")}</p></div>
        <Link prefetch={false} className={css.link} href="/peta?aspek=hutan&wilayah=kalimantan-tengah">{t("openMap")} <ArrowRight size={16} aria-hidden="true"/></Link></div>
      <div className={css.atlas}>
        <div className={css.panel} style={{ background: "#14100e", padding: 10 }}><Kalimantan/></div>
        <div className={css.side}>
          {FIRE.weather.map(w => <div key={w.k} className={css.panel} style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
            <span><span className={css.tag}>{w.k}</span><b>{w.v}</b></span><Status level={w.s}/></div>)}
        </div>
      </div>
    </section>

    <section className={css.section} aria-labelledby="tabel-api">
      <div className={css.head}><div><span className={css.tag}>{t("fire.tableTag")}</span><h2 id="tabel-api">{t("fire.tableTitle")}</h2><p className={css.muted}>{t("fire.tableLead")}</p></div></div>
      <FireTable/>
    </section>

    <section className={css.section} aria-labelledby="korban">
      <div className={css.head}><div><span className={css.tag}>{t("fire.victimsTag")}</span><h2 id="korban">{t("fire.victimsTitle")}</h2></div></div>
      <div className={css.three}>
        {FIRE.victims.map(v => <article key={v.label} className={css.panel}>
          <h3 style={{ fontSize: 26 }}>{v.label}</h3><p className={css.muted}>{v.note}</p>
          <dl className={css.rows}>{v.rows.map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}</dl>
          <small className={css.muted}>{t("source")}: {v.src}</small>
        </article>)}
      </div>
    </section>

    <section className={css.section} aria-labelledby="musim">
      <div className={css.head}><div><span className={css.tag}>{t("fire.seasonTag")}</span><h2 id="musim">{t("fire.seasonTitle")}</h2></div></div>
      <div className={css.atlas}>
        <div className={css.panel}><Bars/></div>
        <ol className={`${css.panel} ${css.signs}`} style={{ listStyle: "none" }}>
          {FIRE.timeline.map(([m, d]) => <li key={m}><b style={{ minWidth: 40 }}>{m}</b><span>{d}</span></li>)}
        </ol>
      </div>
    </section>

    <section className={css.section} aria-labelledby="dampak">
      <div className={css.head}><div><span className={css.tag}>{t("fire.impactTag")}</span><h2 id="dampak">{t("fire.impactTitle")}</h2></div></div>
      <div className={css.cards}>{FIRE.impacts.map(i => <article key={i.k} className={css.panel}><span className={css.tag}>{i.k}</span>
        <b style={{ font: "700 24px var(--font-judul)", display: "block", margin: "6px 0" }}>{i.v}</b><p className={css.muted}>{i.d}</p><small className={css.muted}>{i.src}</small></article>)}</div>
    </section>

    <section className={css.section} aria-labelledby="satwa-api">
      <div className={css.head}><div><span className={css.tag}>{t("fire.animalsTag")}</span><h2 id="satwa-api">{t("fire.animalsTitle")}</h2></div></div>
      <div className={css.grid38}>{FIRE.animals.map(id => { const a = animalById(id); if (!a) return null; return <Link prefetch={false} key={id} href={"/satwa/" + id}>
        <AnimalArt a={a}/><b>{a.name}</b><i className={css.muted}>{a.latin}</i><span className={css.badge} style={{ background: STATUS_COLOR[IUCN_LEVEL[a.iucn]] }}>{IUCN[a.iucn]}</span></Link>; })}</div>
    </section>

    <section className={css.section} aria-labelledby="kebijakan">
      <div className={css.head}><div><span className={css.tag}>{t("fire.policyTag")}</span><h2 id="kebijakan">{t("fire.policyTitle")}</h2></div></div>
      <div className={css.atlas}>
        <ol className={`${css.panel} ${css.signs}`} style={{ listStyle: "none", gap: 16 }}>
          {FIRE.policy.map(([y, title, d, src]) => <li key={title}><b style={{ minWidth: 52 }}>{y}</b><span><b>{title}</b><br/><span className={css.muted}>{d}</span><br/><small className={css.muted}>{src}</small></span></li>)}
        </ol>
        <div className={css.panel}>
          <span className={css.tag}>{t("fire.rubricTag")}</span>
          <p style={{ font: "700 44px/1.1 var(--font-judul)", margin: "8px 0" }}>{overall}<span className={css.muted} style={{ fontSize: 16 }}> / 100</span> <Sample/></p>
          {FIRE.rubric.map(([k, q, v]) => <div key={k} style={{ margin: "12px 0" }}>
            <div className={css.cardTop}><b>{k}</b><b>{v}</b></div><small className={css.muted}>{q}</small>
            <div className={css.bar} style={{ marginTop: 6 }}><i style={{ width: v + "%", background: v >= 75 ? STATUS_COLOR[0] : v >= 55 ? STATUS_COLOR[2] : STATUS_COLOR[3] }}/></div></div>)}
          <p className={css.hint}>{t("fire.rubricNote")}</p>
        </div>
      </div>
    </section>

    <section className={css.section} aria-labelledby="berita-api">
      <div className={css.head}><div><span className={css.tag}>{t("newsTag")}</span><h2 id="berita-api">{t("relatedNews")}</h2></div></div>
      <ul className={css.news}>{FIRE.news.map(([g, title, meta, body]) => <li key={title}><Link prefetch={false} href={"/chat?q=" + encodeURIComponent(t("askAbout", { title }))}>
        <span className={css.grade} style={{ background: GRADE_COLOR[g] }}>{g}</span>
        <span><h3>{title}</h3><p className={css.muted} style={{ margin: "4px 0" }}>{body}</p><small>{meta} · {t("sample")}</small></span></Link><LabelWhy grade={g} basis={basisOf(meta)}/></li>)}</ul>
    </section>

    <section className={css.section} aria-labelledby="solusi-api">
      <div className={css.head}><div><span className={css.tag}>{t("solutionsTag")}</span><h2 id="solusi-api">{t("fire.solveTitle")}</h2></div></div>
      <div className={css.cards}>{FIRE.solve.map(([who, steps]) => <article key={who} className={css.panel}><h3>{who}</h3>
        <ol className={css.signs} style={{ marginTop: 10 }}>{steps.map(s => <li key={s}><CircleCheck size={17} color={STATUS_COLOR[0]} aria-hidden="true"/>{s}</li>)}</ol></article>)}</div>
    </section>

    <section className={css.section} aria-labelledby="aksi">
      <div className={css.head}><div><span className={css.tag}>{t("fire.actTag")}</span><h2 id="aksi">{t("fire.actTitle")}</h2></div>
        <Link prefetch={false} className={css.link} href="/donasi/karhutla">{t("fire.donate")} <ArrowRight size={16} aria-hidden="true"/></Link></div>
      <div className={css.two}>{FIRE.actions.map(([id, when, title, d, slots]) => <article key={id} className={css.panel} style={{ display: "grid", gap: 6 }}>
        <small className={css.tag}>{when} · {t("sample")}</small><h3>{title}</h3><p className={css.muted}>{d}</p>
        <div className={css.cardTop}><small>{t("fire.quota")}: {slots}</small>
          <button type="button" className={css.pill} aria-pressed={!!joined[id]} onClick={() => setJoined(j => ({ ...j, [id]: !j[id] }))}>{joined[id] ? "✓ " + t("fire.joined") : t("fire.join")}</button></div>
      </article>)}</div>
    </section>
  </main>;
}
