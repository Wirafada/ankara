"use client";
/**
 * Halaman 11 · Bidang Ekonomi (desain "11 Bidang Ekonomi + cek klaim"):
 * indikator pasar, alur APBN, APBD per provinsi, opini & temuan BPK, proyek & realisasi, kepala daerah,
 * siapa membuang apa, isu terkini, cek klaim, lembaga.
 */
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Minus, Plus } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useLive } from "./live";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { ASPECTS, GRADE_COLOR, STATUS_COLOR, health, provinces } from "./data";
import { ECON, series } from "./more";
import { AspectIcon, Sample, Scene } from "./ui";
import css from "./atlas.module.css";

function Spark({ seed, up }: { seed: number; up: boolean }) {
  const v = series(seed, 13, 50, up ? 14 : 14).map((x, i) => x + (up ? i : -i) * 2);
  const mn = Math.min(...v), mx = Math.max(...v);
  return <svg viewBox="0 0 120 32" aria-hidden="true" style={{ width: "100%", height: 32 }}>
    <polyline points={v.map((x, i) => `${i * 10},${30 - (x - mn) / (mx - mn || 1) * 26}`).join(" ")} fill="none" stroke={up ? "#3E9A63" : "#D9772C"} strokeWidth="2" strokeLinejoin="round"/>
  </svg>;
}

/** Diagram alur (sankey) APBN → pos belanja → fungsi. Proporsi ilustrasi. */
function Flow() {
  const t = useT("atlas");
  const H = 360, top = 20, gap = 12;
  const lay = (col: [string, number, string][], x: number) => {
    const total = col.reduce((a, c) => a + c[1], 0), sc = (H - gap * (col.length - 1)) / total;
    let y = top;
    return col.map(([label, v, c]) => { const n = { label, v, c, x, y, h: v * sc, out: y, inn: y }; y += v * sc + gap; return n; });
  };
  const N1 = lay(ECON.flow.mid, 330), N2 = lay(ECON.flow.end, 660);
  const sc0 = H / 100;
  const paths: { d: string; c: string; title: string }[] = [];
  let oy = top;
  const ribbon = (x0: number, a: number, wa: number, x1: number, b: number, wb: number) => {
    const mx = (x0 + x1) / 2;
    return `M${x0},${a} C${mx},${a} ${mx},${b} ${x1},${b} L${x1},${b + wb} C${mx},${b + wb} ${mx},${a + wa} ${x0},${a + wa}Z`;
  };
  N1.forEach(n => { const w = n.v * sc0; paths.push({ d: ribbon(46, oy, w, n.x, n.y, n.h), c: n.c, title: `APBN → ${n.label}: ${n.v}%` }); oy += w; });
  ECON.flow.links.forEach(([i, j, v]) => {
    const a = N1[i], b = N2[j], wa = v / a.v * a.h, wb = v / b.v * b.h;
    paths.push({ d: ribbon(a.x + 14, a.out, wa, b.x, b.inn, wb), c: a.c, title: `${a.label} → ${b.label}: ${v}%` });
    a.out += wa; b.inn += wb;
  });
  return <figure style={{ margin: 0 }}>
    <svg viewBox="0 0 860 400" role="img" aria-label={t("econ.flowAria")} style={{ width: "100%", height: "auto" }}>
      {paths.map((p, i) => <path key={i} d={p.d} fill={p.c} opacity=".35"><title>{p.title}</title></path>)}
      <rect x="32" y={top} width="14" height={H} rx="4" fill="#3E7A55"/>
      <text x="56" y={top + H / 2} style={{ font: "700 15px var(--font-isi)", fill: "var(--ink)" }}>APBN 100%</text>
      {N1.map(n => <g key={n.label}><rect x={n.x} y={n.y} width="14" height={n.h} rx="4" fill={n.c}/>
        <text x={n.x + 20} y={n.y + 16} style={{ font: "700 13px var(--font-isi)", fill: "var(--ink)" }}>{n.label}</text>
        <text x={n.x + 20} y={n.y + 32} style={{ font: "12px var(--font-isi)", fill: "var(--muted)" }}>{n.v}%</text></g>)}
      {N2.map(n => <g key={n.label}><rect x={n.x} y={n.y} width="14" height={Math.max(n.h, 2)} rx="4" fill={n.c}/>
        <text x={n.x + 22} y={n.y + Math.min(n.h, 28) / 2 + 5} style={{ font: "700 13px var(--font-isi)", fill: "var(--ink)" }}>{n.label} · {n.v}%</text></g>)}
    </svg>
    <figcaption className={css.hint}>{t("econ.flowCaption")}</figcaption>
  </figure>;
}

/** Realisasi APBD 6 tahun untuk provinsi terpilih: batang anggaran (pucat) vs realisasi. */
function Apbd({ slug }: { slug: string }) {
  const t = useT("atlas");
  const real = series(slug.length * 97 + 13, ECON.apbdYears.length, 82, 16);
  return <svg viewBox="0 0 520 220" role="img" aria-label={t("econ.apbdAria")} style={{ width: "100%", height: "auto" }}>
    {[50, 75, 100].map(v => <g key={v}><line x1="40" x2="510" y1={190 - v * 1.6} y2={190 - v * 1.6} stroke="var(--line)" strokeDasharray={v === 100 ? "" : "4 4"}/>
      <text x="34" y={194 - v * 1.6} textAnchor="end" style={{ font: "11px var(--font-isi)", fill: "var(--muted)" }}>{v}%</text></g>)}
    {ECON.apbdYears.map((y, i) => {
      const x = 56 + i * 76, r = real[i], c = r >= 90 ? STATUS_COLOR[0] : r >= 75 ? STATUS_COLOR[2] : STATUS_COLOR[3];
      return <g key={y}><rect x={x} y={30} width="40" height="160" rx="6" fill="var(--line)" opacity=".5"/>
        <rect x={x} y={190 - r * 1.6} width="40" height={r * 1.6} rx="6" fill={c}><title>{`${y}: ${r}%`}</title></rect>
        <text x={x + 20} y={184 - r * 1.6} textAnchor="middle" style={{ font: "700 12px var(--font-isi)", fill: "var(--ink)" }}>{r}%</text>
        <text x={x + 20} y="210" textAnchor="middle" style={{ font: "12px var(--font-isi)", fill: "var(--muted)" }}>{y}</text></g>;
    })}
  </svg>;
}

export default function EconView() {
  useLive();
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [open, setOpen] = useState(0);
  const [prov, setProv] = useState("kalimantan-timur");
  const P = provinces.find(p => p.slug === prov)!;
  const A = ASPECTS.find(a => a.key === "ekonomi")!;
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <div className={css.tabs} role="navigation" aria-label={t("aspect")} style={{ marginBottom: 14 }}>
      {ASPECTS.map(a => <Link prefetch={false} key={a.key} href={"/bidang/" + a.key} className={css.pill} aria-current={a.key === "ekonomi" ? "page" : undefined}>
        <AspectIcon k={a.key} size={18}/>{a.short}</Link>)}
    </div>
    <header className={css.hero}>
      <Scene k="ekonomi"/>
      <span className={css.tag} style={{ color: "#fff", opacity: .85 }}>{t("fieldTag")}</span>
      <h1>{t("econ.title")}</h1>
      <p>{t("econ.lead")}</p>
      <div className={css.heroStats}><span>{t("score")}: {A.score}/100</span><span>{t("sample")}</span></div>
    </header>

    <section className={css.section} aria-label={t("econ.tickers")}>
      <div className={css.cards}>{ECON.tickers.map((k, i) => <div key={k.k} className={css.panel}>
        <span className={css.tag}>{k.k}</span><b style={{ font: "700 26px var(--font-judul)", display: "block", margin: "4px 0" }}>{k.v}</b>
        <Spark seed={i * 31 + 7} up={k.up}/><small className={css.muted}>{k.src} · {t("sample")}</small></div>)}</div>
    </section>

    <section className={css.section} aria-labelledby="apbn">
      <div className={css.head}><div><span className={css.tag}>APBN</span><h2 id="apbn">{t("econ.flowTitle")}</h2><p className={css.muted}>{t("econ.flowLead")}</p></div></div>
      <div className={css.panel}><Flow/></div>
    </section>

    <section className={css.section} aria-labelledby="apbd">
      <div className={css.head}><div><span className={css.tag}>APBD</span><h2 id="apbd">{t("econ.apbdTitle")} <Sample/></h2><p className={css.muted}>{t("econ.apbdLead")}</p></div>
        <label className={css.pill} style={{ cursor: "default" }}>{t("econ.province")}
          <select value={prov} onChange={e => setProv(e.target.value)} style={{ font: "inherit", border: 0, background: "none", color: "inherit", minHeight: 40 }}>
            {provinces.slice().sort((a, b) => a.name.localeCompare(b.name)).map(p => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select></label></div>
      <div className={css.atlas}>
        <div className={css.panel}><Apbd slug={prov}/></div>
        <div className={css.side}>
          <div className={css.panel}>
            <span className={css.tag}>{t("econ.leader")}</span>
            <dl className={css.rows}>
              <div><dt>{t("econ.governor")}</dt><dd>[{t("econ.nameTodo")}]</dd></div>
              <div><dt>{t("econ.vice")}</dt><dd>[{t("econ.nameTodo")}]</dd></div>
              <div><dt>{t("econ.term")}</dt><dd>[2025–2030]</dd></div>
              <div><dt>{t("econ.health")}</dt><dd>{health(prov, "ekonomi")}/100</dd></div>
            </dl>
            <p className={css.hint} style={{ marginTop: 8 }}>{t("econ.leaderNote")}</p>
          </div>
          <Link prefetch={false} className={css.pill} href={"/daerah/" + prov}>{t("openProfile")}: {P.name} <ArrowRight size={16} aria-hidden="true"/></Link>
        </div>
      </div>
    </section>

    <section className={css.section} aria-labelledby="proyek">
      <div className={css.head}><div><span className={css.tag}>{t("econ.projectsTag")}</span><h2 id="proyek">{t("econ.projectsTitle")} <Sample/></h2><p className={css.muted}>{t("econ.projectsLead")}</p></div></div>
      <div className={css.panel} style={{ display: "grid", gap: 14 }}>
        {ECON.projects.map(([p, out, budget, r, o, years]) => {
          const ratio = o / r, g = ratio > .9 ? "A" : ratio > .75 ? "B" : ratio > .6 ? "C" : "D";
          return <div key={p} style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,2fr) auto", gap: 14, alignItems: "center" }}>
            <span><b>{p}</b><br/><small className={css.muted}>{budget} · {years}</small></span>
            <span style={{ display: "grid", gap: 4 }}>
              <small className={css.muted}>{t("econ.spent")} {r}%</small><div className={css.bar}><i style={{ width: r + "%", background: "var(--muted)" }}/></div>
              <small className={css.muted}>{t("econ.output")} ({out}) {o}%</small><div className={css.bar}><i style={{ width: o + "%", background: o >= 80 ? STATUS_COLOR[0] : o >= 65 ? STATUS_COLOR[2] : STATUS_COLOR[3] }}/></div>
            </span>
            <span className={css.grade} style={{ background: GRADE_COLOR[g] }} title={t("econ.efficiency")}>{g}</span>
          </div>;
        })}
      </div>
    </section>

    <section className={css.section} aria-labelledby="bpk">
      <div className={css.head}><div><span className={css.tag}>BPK</span><h2 id="bpk">{t("econ.bpkTitle")} <Sample/></h2></div></div>
      <div className={css.atlas}>
        <div className={css.panel}>
          <div style={{ display: "flex", height: 34, borderRadius: 10, overflow: "hidden" }}>{ECON.opini.map(([k, n, v, c]) => <i key={k} title={`${n}: ${v}%`} style={{ width: v + "%", background: c }}/>)}</div>
          <div className={css.legend} style={{ marginTop: 10 }}>{ECON.opini.map(([k, n, v, c]) => <span key={k}><i style={{ background: c, width: 14 }}/>{k} · {v}% <small className={css.muted}>({n})</small></span>)}</div>
          <ul className={css.news} style={{ marginTop: 14 }}>{ECON.findings.map(([f, who, v, src, st]) => <li key={f} className={css.panel} style={{ padding: 12 }}>
            <b>{f}</b><br/><small className={css.muted}>{who} · {v} · {src}</small> <span className={css.badge} style={{ background: st === "Sesuai rekomendasi" ? STATUS_COLOR[1] : st === "Belum sesuai" ? STATUS_COLOR[2] : STATUS_COLOR[3] }}>{st}</span></li>)}</ul>
        </div>
        <div className={css.panel}>
          <span className={css.tag}>{t("econ.polluterTag")}</span>
          <h3 style={{ margin: "4px 0 10px" }}>{t("econ.polluterTitle")}</h3>
          <ul className={css.signs}>{ECON.polluters.map(([who, what, where, status, src]) => <li key={what}><span><b>{who}</b> · {what}<br/><small className={css.muted}>{where} · {status} · {src}</small></span></li>)}</ul>
          <p className={css.hint} style={{ marginTop: 10 }}>{t("econ.polluterNote")}</p>
        </div>
      </div>
    </section>

    <section className={css.section} aria-labelledby="isu">
      <div className={css.head}><div><span className={css.tag}>{t("newsTag")}</span><h2 id="isu">{t("econ.issuesTitle")}</h2></div></div>
      <ul className={css.news}>{ECON.issues.map(([g, title, meta]) => <li key={title}><Link prefetch={false} href={"/chat?q=" + encodeURIComponent(t("askAbout", { title }))}>
        <span className={css.grade} style={{ background: GRADE_COLOR[g] }}>{g}</span><span><h3>{title}</h3><small>{meta} · {t("sample")}</small></span></Link></li>)}</ul>
    </section>

    <section className={css.section} aria-labelledby="klaim">
      <div className={css.head}><div><span className={css.tag}>{t("econ.claimsTag")}</span><h2 id="klaim">{t("econ.claimsTitle")}</h2></div></div>
      <div style={{ display: "grid", gap: 10 }}>{ECON.claims.map((c, i) => <article key={c.q} className={css.panel}>
        <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}
          style={{ all: "unset", cursor: "pointer", display: "flex", gap: 12, alignItems: "center", width: "100%", minHeight: 44 }}>
          <span className={css.badge} style={{ background: c.verdict === "Perlu konteks" ? STATUS_COLOR[2] : c.verdict === "Sebagian benar" ? STATUS_COLOR[1] : "#D5CFC3" }}>{c.verdict}</span>
          <h3 style={{ flex: 1 }}>{c.q}</h3>{open === i ? <Minus aria-hidden="true"/> : <Plus aria-hidden="true"/>}
        </button>
        {open === i && <div style={{ marginTop: 10, display: "grid", gap: 10 }}>
          <small className={css.muted}>{c.ctx}</small>
          <ul className={css.signs}>{c.data.map(([d, src]) => <li key={d}><span>{d} <small className={css.muted}>· {src}</small></span></li>)}</ul>
          <div className={css.two}>{c.views.map(([who, v]) => <div key={who} className={css.panel} style={{ padding: 12 }}><b>{who}</b><p className={css.muted}>{v}</p></div>)}</div>
          <Link prefetch={false} className={css.pill} href={"/chat?q=" + encodeURIComponent(c.q)}>{t("askButton")}</Link>
        </div>}
      </article>)}</div>
    </section>

    <section className={css.section} aria-labelledby="lembaga">
      <div className={css.head}><div><span className={css.tag}>{t("econ.actorsTag")}</span><h2 id="lembaga">{t("econ.actorsTitle")}</h2></div></div>
      <div className={css.three}>{ECON.actors.map(([n, r, lead]) => <div key={n} className={css.panel}><h3>{n}</h3><p className={css.muted}>{r}</p><small>{lead}</small></div>)}</div>
    </section>
    <p className={css.hint} style={{ marginTop: 30 }}>{t("needs")}: {A.dataNeeded.join(" · ")} · APBD 2021–2026 · {t("econ.leader")}</p>
  </main>;
}
