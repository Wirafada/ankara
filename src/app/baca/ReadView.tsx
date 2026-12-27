"use client";
/** Ruang baca ala Medium dengan nuansa ANKARA: Untukmu (topik + daerah pilihan), Terbaru, Tersimpan.
 *  Isinya artikel luar yang dikurasi, Katalog tim data, dan tulisan penulis mitra. Setiap kartu memuat sumber, label A–D, dan tautan diskusi bila ada. */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Bookmark, EyeOff, ArrowUpRight, MessagesSquare, PenLine } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import LabelWhy from "../atlas/LabelWhy";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { ASPECTS, GRADE_COLOR, GRADE_LABEL, bySlug, provinces } from "../atlas/data";
import { ARTICLES, readMinutes, type Article } from "./articles";
import { Avatar, Cover, useReadPrefs } from "./ui";
import css from "../atlas/atlas.module.css";
import r from "../atlas/read.module.css";

type Tab = "untukmu" | "terbaru" | "tersimpan";
const LW: Record<string, number> = { A: 3, B: 2, C: 1, D: 0 };

export default function ReadView() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const { p, ready, update, toggle } = useReadPrefs();
  const [rows, setRows] = useState<Article[]>(ARTICLES);
  const [tab, setTab] = useState<Tab>("untukmu");
  const [topic, setTopic] = useState("");
  const [shown, setShown] = useState(12);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/bacaan", { signal: ctrl.signal }).then(res => res.ok ? res.json() : null).then(d => { if (d?.rows?.length) setRows(d.rows); }).catch(() => {});
    return () => ctrl.abort();
  }, []);
  const list = useMemo(() => {
    let l = rows.filter(a => !p.hidden.includes(a.id) && (!topic || a.aspect === topic));
    if (tab === "tersimpan") l = l.filter(a => p.saved.includes(a.id));
    else if (tab === "untukmu") {
      // Urutkan menurut skor, lalu selang-seling per topik supaya beranda tidak dipenuhi satu isu.
      const sorted = [...l].sort((a, b) => score(b) - score(a)), seen: Record<string, number> = {};
      l = sorted.map(a => ({ a, k: score(a) - 1.5 * (seen[a.aspect] = (seen[a.aspect] ?? -1) + 1) })).sort((x, y) => y.k - x.k).map(x => x.a);
    }
    else l = [...l].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || (a.kind === "luar" ? 1 : -1));
    return l;
    function score(a: Article) { return (p.topics.includes(a.aspect) ? 4 : 0) + (p.region && a.region === p.region ? 3 : 0) + LW[a.label] + (a.kind !== "luar" ? 1 : 0) - (p.seen.includes(a.id) ? 2 : 0); }
  }, [rows, p, tab, topic]);
  const picks = rows.filter(a => a.label === "A" || a.label === "B").slice(0, 4);
  const katalog = rows.filter(a => a.kind === "katalog").length;

  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <div className={r.read}>
      <div>
        <span className={css.tag}>{t("read.tag")}</span>
        <h1>{t("read.title")}</h1>
        <p className={css.muted} style={{ maxWidth: "62ch", marginTop: 6 }}>{t("read.lead")}</p>
        {ready && !p.topics.length && <div className={r.onboard}>
          <b>{t("read.pickTopics")}</b>
          <div className={r.chips}>{ASPECTS.map(a => <button key={a.key} className={r.chip} aria-pressed={p.topics.includes(a.key)} onClick={() => toggle("topics", a.key)}>{a.label}</button>)}</div>
          <label className={r.field} style={{ maxWidth: 320 }}>{t("read.myRegion")}
            <select value={p.region} onChange={e => update({ region: e.target.value })}><option value="">{t("read.anyRegion")}</option>{provinces.map(x => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select></label>
        </div>}
        <div className={r.tabsLine} role="group" aria-label={t("read.tabs")}>
          {(["untukmu", "terbaru", "tersimpan"] as Tab[]).map(k => <button key={k} aria-pressed={tab === k} onClick={() => { setTab(k); setShown(12); }}>{t("read." + k)}{k === "tersimpan" && p.saved.length ? ` · ${p.saved.length}` : ""}</button>)}
        </div>
        <div className={r.chips} role="group" aria-label={t("read.topics")} style={{ marginBottom: 6 }}>
          <button className={r.chip} aria-pressed={!topic} onClick={() => setTopic("")}>{t("gov.all")}</button>
          {ASPECTS.map(a => <button key={a.key} className={r.chip} aria-pressed={topic === a.key} onClick={() => setTopic(topic === a.key ? "" : a.key)}>{a.short}</button>)}
        </div>
        {!list.length && <p className={css.muted} style={{ padding: "30px 0" }}>{tab === "tersimpan" ? t("read.noSaved") : t("read.empty")}</p>}
        {list.slice(0, shown).map(a => <Story key={a.id} a={a} saved={p.saved.includes(a.id)} onSave={() => toggle("saved", a.id)} onHide={() => toggle("hidden", a.id)}/>)}
        {shown < list.length && <button className={`${r.btn} ${r.btnGhost}`} style={{ margin: "20px 0" }} onClick={() => setShown(shown + 12)}>{t("read.more", { n: list.length - shown })}</button>}
      </div>

      <aside className={r.rail} aria-label={t("read.side")}>
        <div><h2>{t("read.picks")}</h2>
          {picks.map(a => <Link prefetch={false} key={a.id} href={a.kind === "penulis" ? a.url : "/baca/" + a.id} className={r.pick}>
            <span className={r.byline}><Avatar name={a.source}/><b>{a.source}</b></span><b>{a.title}</b></Link>)}</div>
        <div><h2>{t("read.topicsRec")}</h2>
          <div className={r.chips}>{ASPECTS.map(a => <button key={a.key} className={r.chip} aria-pressed={p.topics.includes(a.key)} onClick={() => toggle("topics", a.key)}>{a.label}</button>)}</div>
          <label className={r.field} style={{ marginTop: 12 }}>{t("read.myRegion")}
            <select value={p.region} onChange={e => update({ region: e.target.value })}><option value="">{t("read.anyRegion")}</option>{provinces.map(x => <option key={x.slug} value={x.slug}>{x.name}</option>)}</select></label></div>
        <div><h2>{t("read.criteria")}</h2>
          <ul className={r.srcs}>{(["A", "B", "C", "D"] as const).map(g => <li key={g} style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className={r.grade} style={{ background: GRADE_COLOR[g] }}>{g}</span>{GRADE_LABEL[g]}</li>)}</ul>
          <Link prefetch={false} href="/transparansi#cara" className={css.muted} style={{ fontSize: 13 }}>{t("read.how")} →</Link></div>
        <div className={r.cta}><b>{t("read.writeCta")}</b><span className={css.muted}>{t("read.writeLead")}</span>
          <Link prefetch={false} href="/tulis" className={r.btn}><PenLine size={16} aria-hidden="true"/>{t("read.write")}</Link></div>
        <p className={css.muted} style={{ fontSize: 13 }}>{t("read.counts", { all: rows.length, katalog })}</p>
      </aside>
    </div>
  </main>;
}

function Story({ a, saved, onSave, onHide }: { a: Article; saved: boolean; onSave: () => void; onHide: () => void }) {
  const t = useT("atlas");
  const place = bySlug(a.region)?.name ?? (a.region === "indonesia" ? "Indonesia" : "");
  return <article className={r.story}>
    <div style={{ minWidth: 0 }}>
      <div className={r.byline}><Avatar name={a.source}/><span>{t("read.in")} <b>{a.source}</b>{a.author ? <> · {t("read.by")} <b>{a.author}</b></> : <> · {t("read.curated")}</>}</span></div>
      <Link prefetch={false} href={a.kind === "penulis" ? a.url : "/baca/" + a.id} className={r.storyTitle}>{a.title}</Link>
      <p className={r.excerpt}>{a.reason}</p>
      <LabelWhy grade={a.label} basis={a.source} flush/>
      <div className={r.meta}>
        <span className={r.grade} style={{ background: GRADE_COLOR[a.label], width: 24, height: 24, fontSize: 12 }} title={GRADE_LABEL[a.label]}>{a.label}</span>
        {place && <Link prefetch={false} href={"/daerah/" + (a.region === "indonesia" ? "" : a.region)}>{place}</Link>}
        <span>{t("read.minutes", { n: readMinutes(a) })}</span>
        {a.type && <span>{a.type}</span>}
        <span className={r.metaEnd}>
          {a.discussion && <a className={r.iconBtn} href={a.discussion} target="_blank" rel="noopener noreferrer" title={t("read.discussion")} aria-label={t("read.discussion")}><MessagesSquare size={18}/></a>}
          <a className={r.iconBtn} href={a.url} target="_blank" rel="noopener noreferrer" title={t("read.atSource")} aria-label={t("read.atSource")}><ArrowUpRight size={18}/></a>
          <button className={r.iconBtn} aria-pressed={saved} onClick={onSave} title={saved ? t("read.unsave") : t("read.save")} aria-label={saved ? t("read.unsave") : t("read.save")}><Bookmark size={18} fill={saved ? "currentColor" : "none"}/></button>
          <button className={r.iconBtn} onClick={onHide} title={t("read.hide")} aria-label={t("read.hide")}><EyeOff size={18}/></button>
        </span>
      </div>
    </div>
    <Link prefetch={false} href={a.kind === "penulis" ? a.url : "/baca/" + a.id} tabIndex={-1} aria-hidden="true" style={{ alignSelf: "center" }}><Cover a={a}/></Link>
  </article>;
}
