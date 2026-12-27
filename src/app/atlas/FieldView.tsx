"use client";
/** Halaman bidang (desain "04 Halaman bidang"): angka kunci + indikasi baik/buruk, berita terkait, solusi & edukasi. */
import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight, CircleCheck, Lightbulb, TriangleAlert } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import LabelWhy, { basisOf } from "./LabelWhy";
import { track } from "../ui/history";
import LikeButton from "../ui/LikeButton";
import "../../../public/aset/tema/theme.css";
import { ANIMALS, ASPECTS, GRADE_COLOR, GRADE_LABEL, STATUS_COLOR, aspect, health, level, provinces, statusOf } from "./data";
import { AnimalArt, AspectIcon, Live, Sample, Scene, Status } from "./ui";
import { liveAspect, liveCount, useLive } from "./live";
import css from "./atlas.module.css";

export default function FieldView({ k }: { k: string }) {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const A = aspect(k)!;
  const entry = { ref: "field:" + A.key, title: A.label, url: "/bidang/" + A.key, meta: { type: "field" } };
  useEffect(() => { void track("view", entry); }, [A.key]); // eslint-disable-line react-hooks/exhaustive-deps
  useLive();
  const la = liveAspect(A.key), score = la.avg ?? A.score, nLive = liveCount(A.key);
  const worst = [...provinces].sort((a, b) => health(a.slug, A.key) - health(b.slug, A.key)).slice(0, 6);
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <div className={css.tabs} role="navigation" aria-label={t("aspect")} style={{ marginBottom: 14 }}>
      {ASPECTS.map(a => <Link prefetch={false} key={a.key} href={"/bidang/" + a.key} className={css.pill} aria-current={a.key === A.key ? "page" : undefined}>
        <AspectIcon k={a.key} size={18}/>{a.short}</Link>)}
    </div>

    <header className={css.hero}>
      <Scene k={A.key}/>
      <span className={css.tag} style={{ color: "#fff", opacity: .85 }}>{t("fieldTag")}</span>
      <h1>{A.label}</h1>
      <p>{la.avg === null ? A.note : t("liveNote", { n: la.n, sources: la.src.join(", ") })}</p>
      <div className={css.heroStats}>
        <span>{t("score")}: {score}/100</span>
        {la.avg === null && <span>{A.trend > 0 ? "▲ " + A.trend : A.trend < 0 ? "▼ " + -A.trend : "■ 0"} {t("sinceLast")}</span>}
        <span>{t(`status.${statusOf(score)}`)}</span>
        <span>{la.avg === null ? t("sample") : `${t("live")} · ${la.src.join(", ")} · ${Math.round(la.cov * 100)}%`}</span>
      </div>
    </header>
    <div style={{ marginTop: 10 }}><LikeButton entry={entry}/></div>

    <section className={css.section} aria-labelledby="angka">
      <div className={css.head}><div><span className={css.tag}>{t("metricsTag")}</span><h2 id="angka">{t("metricsTitle")} <Sample/></h2>
        <p className={css.muted}>{t("metricsLead")}</p></div></div>
      <div className={css.two}>
        {A.metrics.map(m => <article key={m.label} className={`${css.panel} ${css.metric}`}>
          <div className={css.cardTop}><span className={css.tag}>{m.label}</span><Status level={m.level}/></div>
          <p><b>{m.value}</b> <span className={css.muted}>{m.unit}</span></p>
          <div className={css.scale} aria-hidden="true">{STATUS_COLOR.map((c, i) => <i key={c} style={{ background: c }} data-on={i === m.level ? "" : undefined}/>)}</div>
          <dl className={css.rows}>
            <div><dt><CircleCheck size={15} aria-hidden="true" color={STATUS_COLOR[0]}/> {t("goodIf")}</dt><dd>{m.good}</dd></div>
            <div><dt><TriangleAlert size={15} aria-hidden="true" color={STATUS_COLOR[4]}/> {t("badIf")}</dt><dd>{m.bad}</dd></div>
          </dl>
          <small className={css.muted}>{t("source")}: {m.source}</small>
        </article>)}
      </div>
    </section>

    <section className={css.section} aria-labelledby="indikasi">
      <div className={css.head}><div><span className={css.tag}>{t("signsTag")}</span><h2 id="indikasi">{t("signsTitle")}</h2></div></div>
      <div className={css.two}>
        <div className={css.panel} style={{ borderTop: `6px solid ${STATUS_COLOR[0]}` }}>
          <h3>{t("signsGood")}</h3>
          <ul className={css.signs} style={{ marginTop: 10 }}>{A.good.map(g => <li key={g}><CircleCheck size={18} color={STATUS_COLOR[0]} aria-hidden="true"/>{g}</li>)}</ul>
        </div>
        <div className={css.panel} style={{ borderTop: `6px solid ${STATUS_COLOR[4]}` }}>
          <h3>{t("signsBad")}</h3>
          <ul className={css.signs} style={{ marginTop: 10 }}>{A.bad.map(g => <li key={g}><TriangleAlert size={18} color={STATUS_COLOR[4]} aria-hidden="true"/>{g}</li>)}</ul>
        </div>
      </div>
    </section>

    <section className={css.section} aria-labelledby="berita">
      <div className={css.head}><div><span className={css.tag}>{t("newsTag")}</span><h2 id="berita">{t("relatedNews")}</h2></div>
        <Link prefetch={false} className={css.link} href="/entries">{t("allNews")} <ArrowRight size={16} aria-hidden="true"/></Link></div>
      <ul className={css.news}>
        {A.news.map((n, i) => <li key={i}><Link prefetch={false} href={"/chat?q=" + encodeURIComponent(t("askAbout", { title: n.title }))}>
          <span className={css.grade} style={{ background: GRADE_COLOR[n.grade] }}>{n.grade}</span>
          <span><h3>{n.title}</h3><small>{GRADE_LABEL[n.grade]}{n.place ? " · " + n.place : ""} · {n.meta} · {t("sample")}</small></span>
        </Link><LabelWhy grade={n.grade} basis={basisOf(n.meta)}/></li>)}
      </ul>
    </section>

    <section className={css.section} aria-labelledby="solusi">
      <div className={css.head}><div><span className={css.tag}>{t("solutionsTag")}</span><h2 id="solusi">{t("solutionsTitle")}</h2></div></div>
      <div className={css.three}>
        {A.solutions.map(s => <article key={s.title} className={`${css.panel} ${css.tip}`}>
          <small>{s.who}</small><h3>{s.title}</h3><p className={css.muted}>{s.body}</p></article>)}
      </div>
      <div className={css.two} style={{ marginTop: 14 }}>
        {A.learn.map(l => <article key={l.title} className={`${css.panel} ${css.tip}`} style={{ background: "color-mix(in srgb,var(--aksen) 18%,var(--surface))" }}>
          <small><Lightbulb size={14} aria-hidden="true"/> {t("learn")}</small><h3>{l.title}</h3><p>{l.body}</p></article>)}
      </div>
    </section>

    <section className={css.section} aria-labelledby="wilayah">
      <div className={css.head}><div><span className={css.tag}>{t("rankTag")}</span><h2 id="wilayah">{t("rankTitle")}</h2>
        <p className={css.muted} style={{ margin: "4px 0 0" }}>{nLive >= provinces.length ? <Live sources={la.src} cov={la.cov}/> : nLive > 0 ? t("liveSome", { n: nLive, sources: liveAspect(A.key, 1).src.join(", ") }) : <Sample/>}</p></div>
        <Link prefetch={false} className={css.link} href={"/peta?aspek=" + A.key}>{t("openMap")} <ArrowRight size={16} aria-hidden="true"/></Link></div>
      <ol className={`${css.rank} ${css.panel}`}>
        {worst.map((p, i) => <li key={p.slug}><Link prefetch={false} href={"/daerah/" + p.slug}>
          <span className={css.muted}>{i + 1}</span>
          <span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: STATUS_COLOR[level(100 - health(p.slug, A.key))], marginRight: 8 }}/>{p.name}</span>
          <b>{health(p.slug, A.key)}</b></Link></li>)}
      </ol>
    </section>

    {A.key === "satwa" && <section className={css.section} aria-labelledby="satwa38">
      <div className={css.head}><div><span className={css.tag}>{t("guardiansTag")}</span><h2 id="satwa38">{t("guardiansTitle")}</h2>
        <p className={css.muted}>{t("guardiansLead")}</p></div>
        <Link prefetch={false} className={css.link} href="/satwa">{t("allAnimals")} <ArrowRight size={16} aria-hidden="true"/></Link></div>
      <div className={css.grid38}>
        {ANIMALS.slice(0, 12).map(a => <Link prefetch={false} key={a.id} href={"/satwa/" + a.id}><AnimalArt a={a}/><b>{a.name}</b>
          <small className={css.muted}>{provinces.find(p => p.slug === a.province)?.name}</small></Link>)}
      </div>
    </section>}

    <p className={css.hint} style={{ marginTop: 30 }}>{t("needs")}: {A.dataNeeded.join(" · ")}</p>
  </main>;
}
