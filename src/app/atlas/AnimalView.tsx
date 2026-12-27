"use client";
/** Profil satwa editorial (desain "08 Profil satwa") dan daftar 38 satwa penjaga provinsi. */
import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useLive } from "./live";
import { useT } from "../ui/locale";
import { track } from "../ui/history";
import LikeButton from "../ui/LikeButton";
import "../../../public/aset/tema/theme.css";
import { ANIMALS, ASPECTS, IUCN, IUCN_LEVEL, STATUS_COLOR, animalById, bySlug, health, islands, level } from "./data";
import { ANIMAL_DETAIL } from "./more2";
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
  useLive();
  const t = useT("atlas");
  const { mode } = usePrefs();
  const a = animalById(id)!;
  const p = bySlug(a.province)!;
  const entry = { ref: "animal:" + a.id, title: a.name, url: "/satwa/" + a.id, meta: { type: "animal" } };
  useEffect(() => { void track("view", entry); }, [a.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const i = ANIMALS.indexOf(a);
  const d = ANIMAL_DETAIL[a.id];
  const habitat = health(p.slug, "satwa"), forest = health(p.slug, "hutan");
  const level4 = IUCN_LEVEL[a.iucn];
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <nav className={css.muted} aria-label={t("crumbs")} style={{ marginBottom: 14, fontSize: 14 }}>
      <Link prefetch={false} href="/satwa">{t("guardiansTitle")}</Link> › <b>{a.name}</b>
    </nav>
    <article>
      <section className={css.inkHero}>
        <div style={{ display: "grid", gap: 14, alignContent: "center" }}>
          <span className={css.tag} style={{ color: "#C9B9A6" }}>{t("animal.kicker")}</span>
          <span className={css.inkNo}>{String(i + 1).padStart(2, "0")} <i>+</i></span>
          <h1 style={{ color: "#F3EFE6" }}>{a.name}</h1>
          <i style={{ color: "#C9B9A6", fontSize: 19 }}>{a.latin}</i>
          <p style={{ color: "#E4DDD2", maxWidth: "52ch", lineHeight: 1.65 }}>{d?.intro ?? t("animal.introTodo", { name: a.name, habitat: a.habitat })}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span className={css.badge} style={{ background: STATUS_COLOR[level4] }}>{IUCN[a.iucn]}</span>
            <span className={css.badge} style={{ background: "#2A2C31", color: "#F3EFE6", border: "1px solid #4A4C52" }}>{p.name.toUpperCase()}</span>
            {!d && <span className={css.sample} style={{ color: "#C9B9A6", borderColor: "#C9B9A6" }}>{t("verify")}</span>}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <LikeButton entry={entry}/>
            <Link prefetch={false} className={css.pill} href={"/chat?q=" + encodeURIComponent(t("askAnimal", { name: a.name }))}>{t("askButton")}</Link>
          </div>
        </div>
        <div className={css.inkArt}><AnimalArt a={a} big/></div>
      </section>

      <section className={`${css.section} ${css.three}`} aria-label={t("animal.facts")}>
        <div className={css.panel} style={{ borderTop: `6px solid ${STATUS_COLOR[level4]}` }}>
          <span className={css.tag}>{t("animal.status")}</span>
          <p style={{ font: "700 26px/1.2 var(--font-judul)", margin: "6px 0" }}>{IUCN[a.iucn]}</p>
          <p className={css.muted}>{d?.statusNote ?? t("animal.statusTodo")}</p>
        </div>
        <div className={css.panel}>
          <h2 style={{ fontSize: 22, marginBottom: 6 }}>{t("animal.attrs")}</h2>
          <dl className={css.rows}>{(d?.attrs ?? [[t("population"), t("populationTodo")], [t("animal.class"), t(`animal.kind.${a.kind}`)]]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
        <div className={css.panel}>
          <h2 style={{ fontSize: 22, marginBottom: 6 }}>{t("habitat")}</h2>
          <p>{a.habitat}</p>
          <h2 style={{ fontSize: 22, margin: "14px 0 6px" }}>{t("animal.fact")}</h2>
          <p className={css.muted}>{d?.fact ?? t("animal.factTodo")}</p>
        </div>
      </section>

      <section className={css.section} aria-labelledby="ancaman">
        <h2 id="ancaman" style={{ marginBottom: 12 }}>{t("animal.threats")}</h2>
        <div className={css.three}>{(d?.threats ?? [a.threat]).map((x, n) => <div key={x} className={css.panel} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
          <span className={css.inkNum}>{n + 1}</span><p>{x}</p></div>)}</div>
        <div className={css.panel} style={{ marginTop: 14, display: "flex", flexWrap: "wrap", gap: 14, alignItems: "center", justifyContent: "space-between", background: "color-mix(in srgb,var(--aksen) 18%,var(--surface))" }}>
          <p style={{ maxWidth: "70ch" }}><b>{t("animal.help")}:</b> {d?.help ?? t("animal.helpTodo")}</p>
          <Link prefetch={false} className={css.pill} href="/donasi">{t("animal.donate")}</Link>
        </div>
      </section>

      <section className={css.section} aria-labelledby="rumah">
        <div className={css.head}><div><span className={css.tag}>{t("homeTag")}</span><h2 id="rumah">{t("homeTitle", { place: p.name })} <Sample/></h2></div>
          <Link prefetch={false} className={css.link} href={"/daerah/" + p.slug}>{t("openProfile")} <ArrowRight size={16} aria-hidden="true"/></Link></div>
        <div className={css.two}>
          {([["satwa", habitat], ["hutan", forest]] as const).map(([k, v]) => {
            const A = ASPECTS.find(x => x.key === k)!;
            return <div key={k} className={css.panel}><div className={css.cardTop}><h3>{A.label}</h3><Status level={level(100 - v)}/></div>
              <div className={css.score}><b>{v}</b><span className={css.muted}>/ 100</span></div>
              <div className={css.bar}><i style={{ width: v + "%", background: STATUS_COLOR[level(100 - v)] }}/></div></div>;
          })}
        </div>
      </section>

      <nav className={css.section} aria-label={t("moreAnimals")}>
        <h2 style={{ marginBottom: 12 }}>{t("moreAnimals")}</h2>
        <div className={css.strip}>{ANIMALS.map((x, n) => <Link prefetch={false} key={x.id} href={"/satwa/" + x.id} aria-current={x.id === a.id ? "page" : undefined}>
          <small>{String(n + 1).padStart(2, "0")}</small><AnimalArt a={x}/><b>{x.name}</b></Link>)}</div>
      </nav>
    </article>
    <p className={css.hint} style={{ marginTop: 26 }}>{t("artNote")}</p>
  </main>;
}
