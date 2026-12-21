"use client";
import {usePrefs} from "../ui/prefs";
import {track} from "../ui/history";
import LikeButton from "../ui/LikeButton";

import Menu from "../guest/Menu";
import { record, useGuest } from "../guest/session";
import { useEffect, useState } from "react";
import { useT } from "../ui/locale";
import panel from "../../../docs/validasi/panel.json";
import "../../../public/aset/tema/theme.css";
import wildlife from "../../../docs/validasi/satwa.json";
import shapes from "./provinces.json";
import AirHistory from "./AirHistory";
import css from "./regional.module.css";

const regions = ["Kalimantan Tengah", "DKI Jakarta", "Jawa Barat"] as const;
const fmt = new Intl.NumberFormat("id-ID", {maximumFractionDigits: 2});
const show = (v: number | null | undefined) => v == null ? "—" : fmt.format(v);
const years = panel.years;
const repo = "https://github.com/Wirafada/ankara/blob/main/docs/validasi/";

export default function Regions() {
  const t = useT("regional");
  const [selected, choose] = useState(0);
  useEffect(() => {
    const wanted = new URLSearchParams(location.search).get("wilayah");
    const i = regions.findIndex(r => r === wanted);
    if (i > 0) queueMicrotask(() => choose(i));
  }, []);
  const {mode} = usePrefs();
  const name = regions[selected];
  useEffect(() => { void track("view", {ref:"region:"+name, title:name, url:"/daerah?wilayah="+encodeURIComponent(name), meta:{type:"region"}}); }, [name]);
  const event = wildlife[name];
  const row = panel.regions[name];
  const fire = row.karhutla;
  const water = row["kualitas air"];
  const baseline = fire.slice(0, 3).filter((v): v is number => v !== null).sort((a,b)=>a-b);
  const latest = fire[4];
  const prior = fire[3];
  const delta = (ref: number) => latest == null || ref <= 0 ? "—" : show(100*(latest/ref-1))+"%";
  const indicators = [
    [t("area"), show(latest), t("hectares"), "2024", panel.sources.karhutla],
    [t("water"), show(water[4]), t("points"), "2024", panel.sources["kualitas air"]],
    [t("population"), show(row.penduduk), t("people"), "2020", panel.sources.penduduk]
  ];
  return (
    <main data-mode={mode} className={css.page}>
      <Menu/>
      <small>{t("tag")}</small>
      <h1>{t("title")}</h1>
      <p>{t("intro")}</p>
      <LikeButton entry={{ref:"region:"+name, title:name, url:"/daerah?wilayah="+encodeURIComponent(name), meta:{type:"region"}}}/>
      <nav aria-label={t("select")}>
        {regions.map((region,i)=><button key={region} type="button" aria-pressed={i===selected}
          onClick={()=>{ choose(i); record("region",{region}); }}>{region}</button>)}
      </nav>
      <div className={css.grid}>
        <figure>
          <svg className={css.map} viewBox="0 0 960 370" role="img"
            aria-label={t("mapTitle")+" · "+name}>
            {Object.entries(shapes).map(([key,path])=>
              <path key={key} d={path} fill={key===name ? "var(--aksen)" : "var(--muted)"}
                stroke="var(--sea)" strokeWidth="0.8"><title>{key}</title></path>)}
            {name==="DKI Jakarta" && <circle cx="257" cy="264" r="9" stroke="var(--aksen)" fill="none" strokeWidth="3"/>}
          </svg>
          <figcaption>{t("note")}{" "}
            <a href="https://github.com/mikysetiawan/indonesia-geojson-maps-38-province-514-cities">{t("credit")}</a>{" · "}
            <a href="https://creativecommons.org/licenses/by/4.0/">{t("license")}</a>
          </figcaption>
        </figure>
        <article aria-live="polite">
          <small>{t("partial")}</small>
          <h2>{name}</h2>
          <dl>{indicators.map(([label,value,unit,year,url])=>
            <div key={label}>
              <dt>{label} · {year}</dt>
              <dd>{value} {unit}<a onClick={()=>record("source")} href={url} target="_blank" rel="noopener noreferrer"
                aria-label={t("sources")+" · "+label}>{t("sources")} ↗</a></dd>
            </div>)}</dl>
          <p>{t("release")} · {event.date} · {event.place}</p>
          <b>{event.species} · {event.count} {t("animals")}</b>{" "}
          <a onClick={()=>record("source")} href={event.url} target="_blank" rel="noopener noreferrer">{t("sources")} ↗</a>
          <p>{t("gap")}</p>
        </article>
      </div>
      <AirHistory key={name} initial={name} />
      <section>
        <h2>{t("trend")} · {name}</h2>
        <table>
          <thead><tr><th>{t("year")}</th><th>{t("area")} ({t("hectares")})</th><th>{t("water")}</th></tr></thead>
          <tbody>{years.map((year,i)=><tr key={year}>
            <th scope="row">{year}</th><td>{show(fire[i])}</td><td>{show(water[i])}</td>
          </tr>)}</tbody>
        </table>
        <p>{t("legend")}</p>
        <h2>{t("compare")}</h2>
        {prior != null && prior>0 && baseline.length===3 && baseline[1]>0 && latest!=null
          ? <p><b>{delta(prior)}</b> {t("previous")} · <b>{delta(baseline[1])}</b> {t("median")}</p>
          : <p>{t("insufficient")}</p>}
        <p>{t("disclaimer")}</p>
        <footer><a onClick={()=>record("source")} href={repo+"METODE.md"}>{t("method")} ↗</a>
          <a onClick={()=>record("download")} download="seri.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(
            [[t("title"),t("year"),t("area")+" ("+t("hectares")+")",t("water")], ...years.map((y,i)=>[name,y,fire[i],water[i]])]
              .map(cells=>cells.join(",")).join("\r\n")
          )}>{t("csv")} ↓</a></footer>
      </section>
      <footer>
        <a href="/api/observasi">{t("api")}</a>
        <a onClick={()=>record("download")} href="/berita.csv" download>{t("news")}</a>
      </footer>
      <p>{t("review")}</p>
    </main>
  );
}
