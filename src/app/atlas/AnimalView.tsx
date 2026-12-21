"use client";
/** Profil satwa editorial (desain "08 Profil satwa") dan daftar 38 satwa penjaga provinsi. */
import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import { track } from "../ui/history";
import LikeButton from "../ui/LikeButton";
import "../../../public/aset/tema/theme.css";
import { ANIMALS, ASPECTS, IUCN, IUCN_LEVEL, STATUS_COLOR, animalById, bySlug, health, islands, level } from "./data";
import { AnimalArt, Sample, Status } from "./ui";
import css from "./atlas.module.css";

export function AnimalList() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <div className={css.head}><div><span className={css.tag}>{t("guardiansTag")}</span><h1>{t("guardiansTitle")}</h1>
      <p className={css.muted}>{t("guardiansLead")}</p></div></div>
    {islands.map(i => <section key={i} className={css.section} aria-label={i} style={{ marginTop: 28 }}>
      <h2 style={{ marginBottom: 12 }}>{i}</h2>
      <div className={css.grid38}>
        {ANIMALS.filter(a => bySlug(a.province)?.island === i).map(a => <Link prefetch={false} key={a.id} href={"/satwa/" + a.id}>
          <AnimalArt a={a}/><b>{a.name}</b><small className={css.muted}>{bySlug(a.province)?.name}</small>
          <span className={css.badge} style={{ background: STATUS_COLOR[IUCN_LEVEL[a.iucn]] }}>{a.iucn}</span>
        </Link>)}
      </div>
    </section>)}
    <p className={css.hint} style={{ marginTop: 26 }}>{t("artNote")}</p>
  </main>;
}

export default function AnimalView({ id }: { id: string }) {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const a = animalById(id)!;
  const p = bySlug(a.province)!;
  const entry = { ref: "animal:" + a.id, title: a.name, url: "/satwa/" + a.id, meta: { type: "animal" } };
  useEffect(() => { void track("view", entry); }, [a.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const i = ANIMALS.indexOf(a);
  const prev = ANIMALS[(i - 1 + ANIMALS.length) % ANIMALS.length], next = ANIMALS[(i + 1) % ANIMALS.length];
  const habitat = health(p.slug, "satwa"), forest = health(p.slug, "hutan");
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <nav className={css.muted} aria-label={t("crumbs")} style={{ marginBottom: 14, fontSize: 14 }}>
      <Link prefetch={false} href="/satwa">{t("guardiansTitle")}</Link> › <b>{a.name}</b>
    </nav>
    <article>
      <div className={css.editorial}>
        <AnimalArt a={a} big/>
        <div style={{ display: "grid", gap: 14 }}>
          <span className={css.tag}>{t("guardianOf", { name: p.name })}</span>
          <h1>{a.name}</h1>
          <i className={css.muted} style={{ fontSize: 19 }}>{a.latin}</i>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            <span className={css.badge} style={{ background: STATUS_COLOR[IUCN_LEVEL[a.iucn]] }}>{IUCN[a.iucn]}</span>
            <span className={css.sample}>{t("verify")}</span>
          </div>
          <p className={css.quote}>{t("animalQuote", { name: a.name, habitat: a.habitat })}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <LikeButton entry={entry}/>
            <Link prefetch={false} className={css.pill} href={"/chat?q=" + encodeURIComponent(t("askAnimal", { name: a.name }))}>{t("askButton")}</Link>
          </div>
        </div>
      </div>

      <div className={`${css.section} ${css.three}`}>
        <div className={css.panel}><span className={css.tag}>{t("habitat")}</span><p style={{ marginTop: 6 }}>{a.habitat}</p></div>
        <div className={css.panel}><span className={css.tag}>{t("threat")}</span><p style={{ marginTop: 6 }}>{a.threat}</p></div>
        <div className={css.panel}><span className={css.tag}>{t("population")}</span><p style={{ marginTop: 6 }}>{t("populationTodo")}</p></div>
      </div>

      <section className={css.section} aria-labelledby="cerita">
        <h2 id="cerita" style={{ marginBottom: 10 }}>{t("storyTitle")}</h2>
        <p className={css.dropcap} style={{ maxWidth: "70ch" }}>{t("story", { name: a.name, place: p.name, habitat: a.habitat.toLowerCase(), threat: a.threat.toLowerCase() })}</p>
      </section>

      <section className={css.section} aria-labelledby="rumah">
        <div className={css.head}><div><span className={css.tag}>{t("homeTag")}</span><h2 id="rumah">{t("homeTitle", { place: p.name })} <Sample/></h2></div>
          <Link prefetch={false} className={css.link} href={"/daerah/" + p.slug}>{t("openProfile")} <ArrowRight size={16} aria-hidden="true"/></Link></div>
        <div className={css.two}>
          {[["satwa", habitat], ["hutan", forest]].map(([k, v]) => {
            const A = ASPECTS.find(x => x.key === k)!;
            return <div key={k} className={css.panel}><div className={css.cardTop}><h3>{A.label}</h3><Status level={level(100 - (v as number))}/></div>
              <div className={css.score}><b>{v}</b><span className={css.muted}>/ 100</span></div>
              <div className={css.bar}><i style={{ width: v + "%", background: STATUS_COLOR[level(100 - (v as number))] }}/></div></div>;
          })}
        </div>
      </section>

      <nav className={`${css.section} ${css.two}`} aria-label={t("moreAnimals")}>
        <Link prefetch={false} className={`${css.panel} ${css.animal}`} href={"/satwa/" + prev.id}><AnimalArt a={prev}/><span><small className={css.muted}>← {t("prev")}</small><h3>{prev.name}</h3></span></Link>
        <Link prefetch={false} className={`${css.panel} ${css.animal}`} href={"/satwa/" + next.id}><AnimalArt a={next}/><span><small className={css.muted}>{t("next")} →</small><h3>{next.name}</h3></span></Link>
      </nav>
    </article>
    <p className={css.hint} style={{ marginTop: 26 }}>{t("artNote")}</p>
  </main>;
}
