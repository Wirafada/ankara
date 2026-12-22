"use client";
/** Daftar pustaka (desain "Pustaka"): semua sumber data, regulasi, rujukan proyek dan aset, bisa dicari & disalin. */
import { useState } from "react";
import { Copy, Search } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { REFS, REF_CATS } from "./more";
import css from "./atlas.module.css";

const linkify = (s: string) => s.split(/(https?:\/\/\S+)/).map((p, i) => /^https?:/.test(p)
  ? <a key={i} href={p} target="_blank" rel="noopener noreferrer" style={{ overflowWrap: "anywhere" }}>{p}</a> : p);

export default function RefsView() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [cat, setCat] = useState("Semua");
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState(-1);
  const rows = REFS.map(([c, cite, used, check], i) => ({ c, cite, used, check, no: i + 1 }))
    .filter(r => (cat === "Semua" || r.c === cat) && (!q || (r.cite + r.used.join(" ")).toLowerCase().includes(q.toLowerCase())));
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <div className={css.head}><div><span className={css.tag}>{t("refs.tag")}</span><h1>{t("refs.title")}</h1><p className={css.muted}>{t("refs.lead")}</p></div></div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
      <label className={css.pill} style={{ cursor: "text", flex: "1 1 260px" }}><Search size={17} aria-hidden="true"/>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={t("refs.search")} aria-label={t("refs.search")}
          style={{ font: "inherit", border: 0, background: "none", color: "inherit", flex: 1, minHeight: 40, outline: "none" }}/></label>
    </div>
    <div className={`${css.tabs} ${css.wrap}`} role="group" aria-label={t("refs.cats")} style={{ marginTop: 10 }}>
      {REF_CATS.map(c => <button key={c} type="button" className={css.pill} aria-pressed={cat === c} onClick={() => setCat(c)}>
        {c} · {c === "Semua" ? REFS.length : REFS.filter(r => r[0] === c).length}</button>)}
    </div>
    <p className={css.hint} role="status" style={{ marginTop: 8 }}>{t("refs.count", { n: rows.length, total: REFS.length })}</p>
    {REF_CATS.slice(1).map(c => { const items = rows.filter(r => r.c === c); if (!items.length) return null;
      return <section key={c} className={css.section} style={{ marginTop: 22 }} aria-label={c}>
        <h2 style={{ marginBottom: 10 }}>{c}</h2>
        <ol className={css.news}>{items.map(r => <li key={r.no} className={css.panel} style={{ display: "grid", gridTemplateColumns: "34px 1fr auto", gap: 12, alignItems: "start", padding: 14 }}>
          <span className={css.muted}>{r.no}.</span>
          <span><span style={{ paddingLeft: "1.5em", textIndent: "-1.5em", display: "block" }}>{linkify(r.cite)}</span>
            <small className={css.muted}>{t("refs.used")}: {r.used.join(", ")}</small>
            {r.check && <span className={css.sample}>{t("refs.check")}</span>}</span>
          <button type="button" className={css.pill} onClick={() => { void navigator.clipboard?.writeText(r.cite).catch(() => {}); setCopied(r.no); }}>
            <Copy size={15} aria-hidden="true"/>{copied === r.no ? t("refs.copied") : t("refs.copy")}</button>
        </li>)}</ol>
      </section>; })}
    <p className={css.hint} style={{ marginTop: 26 }}>{t("refs.note")}</p>
  </main>;
}
