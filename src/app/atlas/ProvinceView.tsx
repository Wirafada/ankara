"use client";
/** Profil daerah (desain "09 Profil daerah") untuk 38 provinsi: 6 aspek, satwa penjaga, kejadian & berita. */
import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import LabelWhy, { basisOf } from "./LabelWhy";
import { useT } from "../ui/locale";
import { track } from "../ui/history";
import LikeButton from "../ui/LikeButton";
import "../../../public/aset/tema/theme.css";
import { ASPECTS, GRADE_COLOR, IUCN, STATUS_COLOR, animalOf, bySlug, health, level, provinces } from "./data";
import { AnimalArt, AspectIcon, Live, Sample, Status } from "./ui";
import { liveOf, useLive } from "./live";
import { KABKOTA, kabSlug, officialsOf } from "./gov";
import { OrgTree, RelatedNews } from "./gov-ui";
import r from "./read.module.css";
import css from "./atlas.module.css";

export default function ProvinceView({ slug }: { slug: string }) {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const p = bySlug(slug)!;
  const animal = animalOf(slug);
  const entry = { ref: "region:" + slug, title: p.name, url: "/daerah/" + slug, meta: { type: "region" } };
  useEffect(() => { void track("view", entry); }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  useLive();
  const avg = Math.round(ASPECTS.reduce((s, a) => s + health(slug, a.key), 0) / ASPECTS.length);
  const events = ASPECTS.flatMap(a => liveOf(slug, a.key) ? [] : a.events.filter(([s]) => s === slug).map(([, text]) => ({ a, text })));
  const news = ASPECTS.flatMap(a => a.news.filter(n => n.place === p.name).map(n => ({ ...n, a })));
  const neighbours = provinces.filter(x => x.island === p.island && x.slug !== slug);
  const [x0, y0, x1, y1] = p.box;
  const pad = Math.max(x1 - x0, y1 - y0) * .25 + 8;

  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <nav className={css.muted} aria-label={t("crumbs")} style={{ marginBottom: 10, fontSize: 14 }}>
      <Link prefetch={false} href="/daerah">Indonesia</Link> › <Link prefetch={false} href={"/peta?wilayah=" + slug}>{p.island}</Link> › <b>{p.name}</b>
    </nav>
    <div className={css.editorial} style={{ alignItems: "stretch" }}>
      <div className={css.panel} style={{ display: "grid", gap: 12, alignContent: "start" }}>
        <span className={css.tag}>{t("profileTag")}</span>
        <h1>{p.name}</h1>
        <div className={css.score}><b style={{ fontSize: 54 }}>{avg}</b><span className={css.muted}>/ 100</span><Status level={level(100 - avg)}/><Sample/></div>
        <p className={css.muted}>{t("profileLead", { island: p.island })}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <LikeButton entry={entry}/>
          <Link prefetch={false} className={css.pill} href={"/peta?wilayah=" + slug}>{t("seeOnMap")}</Link>
          <Link prefetch={false} className={css.pill} href={"/chat?q=" + encodeURIComponent(t("askRegion", { name: p.name }))}>{t("askButton")}</Link>
        </div>
      </div>
      <div className={css.mapBox} style={{ background: "var(--sea)" }}>
        <svg viewBox={`${x0 - pad} ${y0 - pad} ${x1 - x0 + pad * 2} ${y1 - y0 + pad * 2}`} style={{ width: "100%", height: "100%", minHeight: 240, display: "block" }} role="img" aria-label={p.name}>
          {provinces.map(q => <path key={q.slug} d={q.d} fill={q.slug === slug ? "var(--aksen)" : "var(--land)"} stroke="var(--surface)" strokeWidth={(x1 - x0) / 300}/>)}
        </svg>
      </div>
    </div>

    <section className={css.section} aria-labelledby="enam">
      <div className={css.head}><div><span className={css.tag}>{t("aspectsTag")}</span><h2 id="enam">{t("sixAspects")} <Sample/></h2></div></div>
      <div className={css.cards}>
        {ASPECTS.map(a => {
          const v = health(slug, a.key), lv = level(100 - v);
          return <article key={a.key} className={css.card}>
            <div className={css.cardTop}>
              <span className={css.icon} style={{ background: `linear-gradient(150deg,${a.scene[0]},${a.scene[1]})` }}><AspectIcon k={a.key} color="#fff"/></span>
              <Status level={lv}/>
            </div>
            <h3>{a.label}</h3>
            <div className={css.score}><b>{v}</b><span className={css.muted}>/ 100</span>{(() => { const c = liveOf(slug, a.key); return c ? <Live sources={c.src} cov={c.cov}/> : null; })()}</div>
            <div className={css.bar}><i style={{ width: v + "%", background: STATUS_COLOR[lv] }}/></div>
            {!liveOf(slug, a.key) && <dl className={css.rows}>{a.rows(100 - v).map(([l, val]) => <div key={l}><dt>{l}</dt><dd>{val}</dd></div>)}</dl>}
            <Link prefetch={false} className={css.link} href={"/bidang/" + a.key}>{t("openField", { aspect: a.short })} <ArrowRight size={15} aria-hidden="true"/></Link>
          </article>;
        })}
      </div>
    </section>

    <div className={`${css.section} ${css.two}`}>
      {animal && <Link prefetch={false} href={"/satwa/" + animal.id} className={`${css.panel} ${css.animal}`} style={{ gridTemplateColumns: "120px 1fr" }}>
        <AnimalArt a={animal}/>
        <span><span className={css.tag}>{t("guardian")}</span><h3 style={{ fontSize: 24 }}>{animal.name}</h3>
          <i className={css.muted}>{animal.latin}</i><br/><small>{IUCN[animal.iucn]} · {animal.habitat}</small></span>
      </Link>}
      <div className={css.panel}>
        <span className={css.tag}>{t("events")}</span> {events.length > 0 && <Sample/>}
        {events.length ? <ul className={css.signs} style={{ marginTop: 10 }}>
          {events.map(({ a, text }) => <li key={a.key + text}><AspectIcon k={a.key} size={18}/><span><b>{a.short}</b> · {text}</span></li>)}
        </ul> : <p className={css.muted} style={{ marginTop: 10 }}>{t("noEvents")}</p>}
        {news.length > 0 && <ul className={css.news} style={{ marginTop: 12 }}>
          {news.map((n, i) => <li key={i}><Link prefetch={false} href={"/bidang/" + n.a.key}>
            <span className={css.grade} style={{ background: GRADE_COLOR[n.grade] }}>{n.grade}</span>
            <span><h3>{n.title}</h3><small>{n.meta} · {t("sample")}</small></span></Link><LabelWhy grade={n.grade} basis={basisOf(n.meta)}/></li>)}
        </ul>}
      </div>
    </div>

    <section className={css.section} aria-labelledby="pemangku">
      <div className={css.head}><div><span className={css.tag}>{t("gov.holdersTag")}</span><h2 id="pemangku">{t("gov.provHolders", { name: p.name })}</h2>
        <p className={css.muted}>{t("gov.holdersLead")}</p></div></div>
      <OrgTree top={officialsOf(slug)} rest={[]}/>
    </section>

    <section className={css.section} aria-labelledby="kabkota">
      <div className={css.head}><div><span className={css.tag}>{t("gov.levelDown")}</span><h2 id="kabkota">{t("gov.kabList")}</h2></div></div>
      {KABKOTA[slug] ? <ul className={r.kabList}>{KABKOTA[slug].map(k => <li key={k}><Link prefetch={false} href={`/daerah/${slug}/${kabSlug(k)}`}>{k}<ArrowRight size={15} aria-hidden="true"/></Link></li>)}</ul>
        : <p className={r.note}>{t("gov.kabPending")}</p>}
    </section>

    <section className={css.section} aria-labelledby="berita-ai">
      <div className={css.head}><div><span className={css.tag}>{t("gov.newsTag")}</span><h2 id="berita-ai">{t("gov.newsRegion", { name: p.name })}</h2></div></div>
      <div className={css.panel}><RelatedNews region={slug} keywords={[p.name, ...(KABKOTA[slug] ?? []).map(k => k.replace(/^(Kota Administrasi|Kabupaten Administrasi|Kabupaten|Kota) /, ""))]}/></div>
    </section>

    <section className={css.section} aria-labelledby="tetangga">
      <h2 id="tetangga" style={{ marginBottom: 12 }}>{t("neighbours", { island: p.island })}</h2>
      <div className={css.tabs}>{neighbours.map(n => <Link prefetch={false} key={n.slug} className={css.pill} href={"/daerah/" + n.slug}>{n.name}</Link>)}</div>
    </section>
  </main>;
}
