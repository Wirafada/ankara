"use client";
/** Isi beranda sesuai desain "03 Beranda": indeks nasional, Tanya ANKARA, sorotan, 6 aspek, peta kondisi, berita terbaru. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "../ui/locale";
import LabelWhy, { basisOf } from "./LabelWhy";
import { ASPECTS, GRADE_COLOR, HIGHLIGHTS, ICON, STATUS_COLOR, TICKER, health, level, overall, provinces, statusOf, type Aspect } from "./data";
import { AspectIcon, Live, Sample, Status } from "./ui";
import { liveAspect, liveCount, useLive } from "./live";
import css from "./atlas.module.css";

function Ring({ value }: { value: number }) {
  const t = useT("atlas");
  const c = 2 * Math.PI * 52;
  return <div className={css.ring} role="img" aria-label={t("indexAria", { value })}>
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" strokeWidth="12"/>
      <circle cx="60" cy="60" r="52" fill="none" stroke={STATUS_COLOR[statusOf(value)]} strokeWidth="12" strokeLinecap="round"
        strokeDasharray={`${c * value / 100} ${c}`}/>
    </svg>
    <b>{value}<small>/ 100</small></b>
  </div>;
}

function Highlights() {
  const t = useT("atlas");
  const [cur, set] = useState(0);
  const n = HIGHLIGHTS.length;
  const at = ((cur % n) + n) % n;
  return <div>
    <div className={css.carousel} role="region" aria-roledescription="carousel" aria-label={t("highlights")}>
      {HIGHLIGHTS.map((h, i) => {
        let off = i - at; if (off > n / 2) off -= n; if (off < -n / 2) off += n;
        const on = off === 0, far = Math.abs(off);
        const a = ASPECTS.find(x => x.key === h.aspect)!;
        const style = {
          transform: `translateX(${off * 82}%) scale(${on ? 1 : .84})`, opacity: far > 1 ? 0 : on ? 1 : .55, zIndex: 10 - far,
          background: `linear-gradient(160deg,${a.scene[0]},${a.scene[1]})`, pointerEvents: far > 1 ? "none" : undefined,
        } as React.CSSProperties;
        const body = <>
          <svg className={css.glyph} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.2" aria-hidden="true"><path d={ICON[h.aspect]}/></svg>
          <span className={css.slideTop}><span className={css.grade} style={{ background: GRADE_COLOR[h.grade] }}>{h.grade}</span>{a.label.toUpperCase()}</span>
          <span><h3>{h.title}</h3><small>{h.meta} · {t("sample")}</small></span>
        </>;
        return on
          ? <Link key={i} prefetch={false} href={"/bidang/" + h.aspect} className={css.slide} style={style} aria-current="true" tabIndex={far > 1 ? -1 : 0}>{body}</Link>
          : <button key={i} type="button" className={css.slide} style={style} aria-label={t("show") + ": " + h.title} tabIndex={far > 1 ? -1 : 0} onClick={() => set(i)}>{body}</button>;
      })}
    </div>
    <div className={css.dots}>
      <button type="button" className={css.arrow} aria-label={t("prev")} onClick={() => set(at - 1)}><ChevronLeft size={20} aria-hidden="true"/></button>
      {HIGHLIGHTS.map((_, i) => <button key={i} type="button" aria-label={t("slide", { n: i + 1 })} aria-current={i === at}
        style={{ width: i === at ? 28 : 10 }} onClick={() => set(i)}/>)}
      <button type="button" className={css.arrow} aria-label={t("next")} onClick={() => set(at + 1)}><ChevronRight size={20} aria-hidden="true"/></button>
    </div>
    <div data-loop="" className={css.ticker} aria-hidden="true"><div>{[...TICKER, ...TICKER].map((x, i) => <span key={i}>{x.toUpperCase()}</span>)}</div></div>
  </div>;
}

function MiniAtlas() {
  const t = useT("atlas");
  const [k, set] = useState<Aspect>("hutan");
  useLive();
  const nLive = liveCount(k), la = liveAspect(k, 1);
  const ranked = [...provinces].sort((a, b) => health(a.slug, k) - health(b.slug, k)).slice(0, 5);
  return <div className={css.atlas}>
    <div className={css.panel} style={{ padding: 12 }}>
      <div className={css.tabs} role="group" aria-label={t("aspect")}>
        {ASPECTS.map(a => <button key={a.key} type="button" className={css.pill} aria-pressed={a.key === k} onClick={() => set(a.key)}>
          <AspectIcon k={a.key} size={18}/>{a.short}</button>)}
      </div>
      <Link prefetch={false} href={"/peta?aspek=" + k} aria-label={t("openMap")}>
        <svg viewBox="0 0 960 370" style={{ width: "100%", height: "auto", display: "block", background: "var(--sea)", borderRadius: 16 }} aria-hidden="true">
          {provinces.map(p => <path key={p.slug} d={p.d} fill={STATUS_COLOR[level(100 - health(p.slug, k))]} stroke="var(--surface)" strokeWidth=".8"/>)}
        </svg>
      </Link>
      <div className={css.legend} style={{ marginTop: 10 }}>
        {STATUS_COLOR.map((c, i) => <span key={c}><i style={{ background: c }}/>{t(`status.${i}`)}</span>)}
        {nLive >= provinces.length ? <Live sources={la.src} cov={la.cov}/> : <Sample/>}
      </div>
      {nLive > 0 && nLive < provinces.length && <p className={css.muted} style={{ margin: "6px 0 0", fontSize: 13 }}>{t("liveSome", { n: nLive, sources: la.src.join(", ") })}</p>}
    </div>
    <div className={css.panel}>
      <span className={css.tag}>{t("rankTitle")}</span>
      <ol className={css.rank} style={{ marginTop: 8 }}>
        {ranked.map((p, i) => <li key={p.slug}><Link prefetch={false} href={"/daerah/" + p.slug}>
          <span className={css.muted}>{i + 1}</span><span>{p.name}</span><b>{health(p.slug, k)}</b></Link></li>)}
      </ol>
      <Link prefetch={false} className={css.link} href={"/peta?aspek=" + k}>{t("openMap")} <ArrowRight size={16} aria-hidden="true"/></Link>
    </div>
  </div>;
}

export default function Home() {
  const t = useT("atlas");
  const router = useRouter();
  const [q, setQ] = useState("");
  useLive();
  const latest = ASPECTS.flatMap(a => a.news.slice(0, 1).map(n => ({ ...n, aspect: a.key, label: a.label })));
  return <div className={css.home}>
    <section className={`${css.section} ${css.panel} ${css.hello}`} aria-labelledby="indeks">
      <Ring value={overall}/>
      <div>
        <span className={css.tag}>{t("indexTag")}</span>
        <h2 id="indeks">{t("indexTitle")} <Sample/></h2>
        <p className={css.muted} style={{ marginTop: 6 }}>{t("indexLead", { status: t(`status.${statusOf(overall)}`) })}</p>
      </div>
      <form className={css.ask} role="search" onSubmit={e => { e.preventDefault(); router.push("/chat" + (q.trim() ? "?q=" + encodeURIComponent(q.trim()) : "")); }}>
        <label htmlFor="tanya" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{t("askLabel")}</label>
        <input id="tanya" value={q} onChange={e => setQ(e.target.value)} placeholder={t("askPlaceholder")}/>
        <button type="submit">{t("askButton")}</button>
      </form>
    </section>

    <section className={css.section} aria-labelledby="sorotan">
      <div className={css.head}><div><span className={css.tag}>{t("highlightsTag")}</span><h2 id="sorotan">{t("highlights")}</h2></div></div>
      <Highlights/>
    </section>

    <section className={css.section} aria-labelledby="aspek">
      <div className={css.head}>
        <div><span className={css.tag}>{t("aspectsTag")}</span><h2 id="aspek">{t("aspectsTitle")}</h2><p className={css.muted}>{t("aspectsLead")}</p></div>
      </div>
      <div className={css.cards}>
        {ASPECTS.map(a => {
          const la = liveAspect(a.key), score = la.avg ?? a.score;
          const lv = statusOf(score);
          return <Link prefetch={false} key={a.key} href={"/bidang/" + a.key} className={css.card}>
            <div className={css.cardTop}>
              <span className={css.icon} style={{ background: `linear-gradient(150deg,${a.scene[0]},${a.scene[1]})` }}><AspectIcon k={a.key} color="#fff"/></span>
              <Status level={lv}/>
            </div>
            <h3>{a.label}</h3>
            <div className={css.score}><b>{score}</b>{la.avg === null
              ? <><span className={css.muted}>{a.trend > 0 ? "▲ " + a.trend : a.trend < 0 ? "▼ " + -a.trend : "■ 0"}</span><Sample/></>
              : <Live sources={la.src} cov={la.cov}/>}</div>
            <div className={css.bar}><i style={{ width: score + "%", background: STATUS_COLOR[lv] }}/></div>
            <p className={css.muted}>{la.avg === null ? a.note : t("liveNote", { n: la.n, sources: la.src.join(", ") })}</p>
          </Link>;
        })}
      </div>
    </section>

    <section className={css.section} aria-labelledby="kondisi">
      <div className={css.head}>
        <div><span className={css.tag}>{t("mapTag")}</span><h2 id="kondisi">{t("mapTitle")}</h2><p className={css.muted}>{t("mapLead")}</p></div>
      </div>
      <MiniAtlas/>
    </section>

    <section className={css.section} aria-labelledby="terbaru">
      <div className={css.head}>
        <div><span className={css.tag}>{t("newsTag")}</span><h2 id="terbaru">{t("newsTitle")}</h2></div>
        <Link prefetch={false} className={css.link} href="/entries">{t("allNews")} <ArrowRight size={16} aria-hidden="true"/></Link>
      </div>
      <ul className={css.news}>
        {latest.map((n, i) => <li key={i}><Link prefetch={false} href={"/bidang/" + n.aspect}>
          <span className={css.grade} style={{ background: GRADE_COLOR[n.grade] }}>{n.grade}</span>
          <span><h3>{n.title}</h3><small>{n.label}{n.place ? " · " + n.place : ""} · {n.meta} · {t("sample")}</small></span>
        </Link><LabelWhy grade={n.grade} basis={basisOf(n.meta)}/></li>)}
      </ul>
    </section>
  </div>;
}
