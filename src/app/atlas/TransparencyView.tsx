"use client";
/** Halaman 20 · Transparansi (desain "20 Transparansi"): Log keputusan moderator + Cara menghitung indeks. */
import Link from "next/link";
import { useEffect, useState } from "react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { GRADE_COLOR, GRADE_LABEL, STATUS_COLOR } from "./data";
import { CALC, DECISION_COLOR, LOG_ROWS } from "./more2";
import { Sample } from "./ui";
import css from "./atlas.module.css";

const FILTERS = ["Semua", "Disetujui", "Ditolak", "Label diubah", "Aksi keluar"];
const nf = (x: number, d: number) => x.toFixed(d).replace(".", ",");

export default function TransparencyView() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [view, setView] = useState<"log" | "how">("log");
  const [f, setF] = useState("Semua");
  useEffect(() => { if (location.hash === "#cara") queueMicrotask(() => setView("how")); }, []);
  const rows = LOG_ROWS.filter(r => f === "Semua" || r[1] === f);
  const used = CALC.filter(c => c[1] != null);
  const sw = used.reduce((a, c) => a + c[2], 0), total = used.reduce((a, c) => a + c[2] * (c[1] as number), 0) / sw;
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <div className={css.head}><div><span className={css.tag}>{t("tr.tag")}</span><h1>{t("tr.title")}</h1><p className={css.muted}>{t("tr.lead")}</p></div></div>
    <div className={css.tabs} role="tablist" aria-label={t("tr.title")}>
      {(["log", "how"] as const).map(k => <button key={k} type="button" role="tab" aria-selected={view === k} className={css.pill} aria-pressed={view === k} onClick={() => setView(k)}>{t(`tr.${k}`)}</button>)}
    </div>

    {view === "log" ? <>
      <section className={css.section} style={{ marginTop: 20 }} aria-label={t("tr.stats")}>
        <div className={css.cards}>{[["tr.s1", "46"], ["tr.s2", "31"], ["tr.s3", "12"], ["tr.s4", "3"], ["tr.s5", "2,4 jam"]].map(([k, v]) =>
          <div key={k} className={css.panel}><span className={css.tag}>{t(k)}</span><b style={{ font: "700 32px var(--font-judul)" }}>{v}</b></div>)}</div>
      </section>
      <section className={css.section} aria-labelledby="log">
        <div className={css.head}><div><h2 id="log">{t("tr.log")} <Sample/></h2><p className={css.muted}>{t("tr.logLead")}</p></div>
          <Link prefetch={false} className={css.link} href="/kurasi">{t("tr.toMod")}</Link></div>
        <div className={`${css.tabs} ${css.wrap}`} role="group" aria-label={t("tr.filter")}>{FILTERS.map(x => <button key={x} type="button" className={css.pill} aria-pressed={f === x} onClick={() => setF(x)}>
          {x} · {x === "Semua" ? LOG_ROWS.length : LOG_ROWS.filter(r => r[1] === x).length}</button>)}</div>
        <ol className={css.news} style={{ marginTop: 12 }}>{rows.map(([when, dec, title, meta, reason, who, run]) => <li key={when + title} className={css.panel}
          style={{ display: "grid", gridTemplateColumns: "120px minmax(0,1fr) auto", gap: 14, alignItems: "start" }}>
          <small className={css.muted}>{when}</small>
          <span><span className={css.badge} style={{ background: DECISION_COLOR[dec] }}>{dec}</span> <b>{title}</b><br/>
            <small className={css.muted}>{meta}</small><br/><span>{reason}</span></span>
          <small className={css.muted} style={{ textAlign: "right" }}>{who}<br/><code>{run}</code></small></li>)}</ol>
      </section>
    </> : <>
      <section className={css.section} style={{ marginTop: 20 }} aria-labelledby="langkah">
        <h2 id="langkah" style={{ marginBottom: 12 }}>{t("tr.stepsTitle")}</h2>
        <ol className={css.three} style={{ listStyle: "none", padding: 0, margin: 0 }}>{[1, 2, 3, 4, 5, 6].map(n => <li key={n} className={css.panel} style={{ display: "flex", gap: 12 }}>
          <span className={css.inkNum} style={{ background: "var(--ink)" }}>{n}</span><span><b>{t(`tr.step${n}`)}</b><br/><span className={css.muted}>{t(`tr.step${n}d`)}</span></span></li>)}</ol>
      </section>
      <section className={css.section} aria-labelledby="bobot">
        <div className={css.two}>
          <div className={css.panel}><h2 id="bobot" style={{ marginBottom: 10 }}>{t("tr.labelWeights")}</h2>
            <dl className={css.rows}>{(["A", "B", "C", "D"] as const).map((k, i) => <div key={k}><dt><span className={css.grade} style={{ background: GRADE_COLOR[k] }}>{k}</span> {GRADE_LABEL[k]}</dt><dd>{["1,0", "0,7", "0", "0"][i]}</dd></div>)}</dl>
            <p className={css.hint} style={{ marginTop: 8 }}>{t("tr.labelNote")}</p></div>
          <div className={css.panel}><h2 style={{ marginBottom: 10 }}>{t("tr.example")} <Sample/></h2>
            <table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
              <thead><tr>{["tr.c1", "tr.c2", "tr.c3", "tr.c4"].map(h => <th key={h} style={{ textAlign: h === "tr.c1" ? "left" : "right", padding: 6, fontSize: 13 }}>{t(h)}</th>)}</tr></thead>
              <tbody>{CALC.map(([n, v, w]) => <tr key={n} style={{ borderTop: "1px solid var(--line)" }}><td style={{ padding: 6 }}>{n}</td>
                <td style={{ padding: 6, textAlign: "right" }}>{v == null ? t("tr.noData") : v}</td><td style={{ padding: 6, textAlign: "right" }}>{v == null ? t("tr.skipped") : nf(w, 2)}</td>
                <td style={{ padding: 6, textAlign: "right" }}>{v == null ? "—" : nf(v * w, 2)}</td></tr>)}
                <tr style={{ borderTop: "2px solid var(--ink)" }}><td style={{ padding: 6 }}><b>{t("tr.total")}</b></td><td/><td style={{ padding: 6, textAlign: "right" }}>{nf(sw, 2)}</td><td style={{ padding: 6, textAlign: "right" }}><b>{Math.round(total)}</b></td></tr>
              </tbody></table>
            <p className={css.hint} style={{ marginTop: 8 }}>{t("tr.emptyNote")}</p></div>
        </div>
      </section>
      <section className={css.section} aria-labelledby="skala">
        <h2 id="skala" style={{ marginBottom: 10 }}>{t("tr.scale")}</h2>
        <div className={css.cards}>{[["70–100", 0], ["60–69", 1], ["50–59", 2], ["40–49", 3], ["0–39", 4]].map(([r, i]) => <div key={r} className={css.panel} style={{ borderTop: `6px solid ${STATUS_COLOR[i as number]}` }}>
          <b>{t(`status.${i}`)}</b><p className={css.muted}>{r}</p></div>)}</div>
        <p className={css.hint} style={{ marginTop: 10 }}>{t("tr.refs")} <Link prefetch={false} href="/pustaka">{t("nav.refs")}</Link></p>
      </section>
    </>}
  </main>;
}
