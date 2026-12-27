"use client";
/** Halaman artikel: sampul, ringkasan kurasi ANKARA, label & alasan, tautan ke sumber asli dan diskusi, pemangku kebijakan dan bacaan terkait. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Bookmark, MessagesSquare, Share2 } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import LabelWhy from "../atlas/LabelWhy";
import { useT } from "../ui/locale";
import { track } from "../ui/history";
import "../../../public/aset/tema/theme.css";
import { ASPECTS, GRADE_COLOR, GRADE_LABEL, bySlug } from "../atlas/data";
import { officialsOf } from "../atlas/gov";
import { OfficialCard } from "../atlas/gov-ui";
import { ARTICLES, articleById, readMinutes, type Article } from "./articles";
import { Avatar, Cover, useReadPrefs } from "./ui";
import css from "../atlas/atlas.module.css";
import r from "../atlas/read.module.css";

export default function ArticleView({ id }: { id: string }) {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const { p, toggle, update } = useReadPrefs();
  const [a, set] = useState<Article | null | undefined>(() => articleById(id));
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (a) return;
    fetch("/api/bacaan").then(res => res.json()).then(d => set((d.rows as Article[]).find(x => x.id === id) ?? null)).catch(() => set(null));
  }, [a, id]);
  useEffect(() => {
    if (!a) return;
    void track("view", { ref: "article:" + a.id, title: a.title, url: "/baca/" + a.id, meta: { type: "article" } });
    if (!p.seen.includes(a.id)) update({ seen: [...p.seen, a.id].slice(-300) });
  }, [a?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (a === undefined) return <main data-mode={mode} className={css.page}><Menu/><p className={css.muted}>{t("read.loading")}</p></main>;
  if (a === null) return <main data-mode={mode} className={css.page}><Menu/><p>{t("read.notFound")}</p><Link href="/baca">{t("read.back")}</Link></main>;
  const place = bySlug(a.region);
  const aspect = ASPECTS.find(x => x.key === a.aspect)!;
  const more = ARTICLES.filter(x => x.id !== a.id && (x.aspect === a.aspect || x.region === a.region)).slice(0, 4);
  const holders = place ? officialsOf(place.slug) : officialsOf("indonesia").slice(0, 2);
  async function share() {
    const url = location.href;
    try { if (navigator.share) await navigator.share({ title: a!.title, url }); else { await navigator.clipboard.writeText(url); setCopied(true); } } catch { /* batal */ }
  }
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <article className={r.article}>
      <nav className={r.crumb} aria-label={t("crumbs")}><Link prefetch={false} href="/baca">{t("read.title")}</Link> › <Link prefetch={false} href={"/bidang/" + a.aspect}>{aspect.label}</Link></nav>
      <h1>{a.title}</h1>
      <div className={r.byline}><Avatar name={a.source}/><span>{t("read.in")} <b>{a.source}</b> · {a.author ? <>{t("read.by")} <b>{a.author}</b></> : t("read.curated")} · {t("read.minutes", { n: readMinutes(a) })}{a.date && " · " + a.date}</span></div>
      <Cover a={a} big/>
      <small className={css.muted}>{a.image ? (a.imageCredit ?? a.source) : t("read.coverNote")}</small>
      <div className={r.actions}>
        <a className={r.btn} href={a.url} target="_blank" rel="noopener noreferrer">{t("read.readFull", { source: a.source })} <ArrowUpRight size={16} aria-hidden="true"/></a>
        {a.discussion && <a className={`${r.btn} ${r.btnGhost}`} href={a.discussion} target="_blank" rel="noopener noreferrer"><MessagesSquare size={16} aria-hidden="true"/>{t("read.discussion")}</a>}
        <button className={`${r.btn} ${r.btnGhost}`} aria-pressed={p.saved.includes(a.id)} onClick={() => toggle("saved", a.id)}><Bookmark size={16} aria-hidden="true" fill={p.saved.includes(a.id) ? "currentColor" : "none"}/>{p.saved.includes(a.id) ? t("read.unsave") : t("read.save")}</button>
        <button className={`${r.btn} ${r.btnGhost}`} onClick={share}><Share2 size={16} aria-hidden="true"/>{copied ? t("read.copied") : t("read.share")}</button>
      </div>
      <div className={r.box}>
        <span style={{ display: "flex", gap: 10, alignItems: "center" }}><span className={r.grade} style={{ background: GRADE_COLOR[a.label] }}>{a.label}</span><b>{t("read.labelIs", { label: GRADE_LABEL[a.label] })}</b></span>
        <LabelWhy grade={a.label} basis={a.source} reason={a.reason} open flush/>
        <small className={css.muted}>{t("read.labelNote")}</small>
      </div>
      <div className={r.prose}><p>{t("read.summaryNote", { source: a.source, place: place?.name ?? "Indonesia", aspect: aspect.label.toLowerCase() })}</p></div>
      {!a.discussion && <p className={r.note}>{t("read.noDiscussion")}</p>}
    </article>

    <section className={css.section} aria-labelledby="pemangku" style={{ maxWidth: 980, marginInline: "auto" }}>
      <div className={css.head}><div><span className={css.tag}>{t("gov.holdersTag")}</span><h2 id="pemangku">{t("read.holders", { place: place?.name ?? "Indonesia" })}</h2></div>
        <Link prefetch={false} className={css.pill} href={place ? "/daerah/" + place.slug : "/daerah"}>{t("read.regionProfile")}</Link></div>
      <div className={r.treeTop}>{holders.map((o, i) => <OfficialCard key={o.id} o={o} tone={i}/>)}</div>
    </section>

    {more.length > 0 && <section className={css.section} aria-labelledby="lainnya" style={{ maxWidth: 980, marginInline: "auto" }}>
      <h2 id="lainnya" style={{ marginBottom: 14 }}>{t("read.moreLike")}</h2>
      <div className={css.cards}>{more.map(m => <Link prefetch={false} key={m.id} href={"/baca/" + m.id} className={css.card}><Cover a={m}/><b>{m.title}</b><small className={css.muted}>{m.source}</small></Link>)}</div>
    </section>}
  </main>;
}
