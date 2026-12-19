"use client";

import { useState } from "react";
import { createTranslator } from "next-intl";
import messages from "../../../messages/id.json";
import panel from "../../../docs/validasi/panel.json";
import "../../../public/aset/tema/theme.css";
import AirHistory from "./AirHistory";
import css from "./regional.module.css";

const t = createTranslator({ locale: "id", messages, namespace: "regional" });
const regions = ["Kalimantan Tengah", "DKI Jakarta", "Jawa Barat"] as const;
const fmt = new Intl.NumberFormat("id-ID", {maximumFractionDigits: 2});
const show = (v: number | null | undefined) => v == null ? "—" : fmt.format(v);
const years = panel.years;
const repo = "https://github.com/Wirafada/ankara/blob/main/docs/validasi/";

export default function Regions() {
  const [selected, choose] = useState(0);
  const [mode, setMode] = useState("sistem");
  const name = regions[selected];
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
      <header>
        <strong>{t("brand")}</strong>
        <label>{t("theme")} <select value={mode} onChange={e=>setMode(e.target.value)}>
          {(["sistem","terang","gelap"] as const).map(m=>
            <option key={m} value={m}>{t(`modes.${m}`)}</option>)}
        </select></label>
      </header>
      <small>{t("tag")}</small>
      <h1>{t("title")}</h1>
      <p>{t("intro")}</p>
      <nav aria-label={t("select")}>
        {regions.map((region,i)=><button key={region} type="button" aria-pressed={i===selected}
          onClick={()=>choose(i)}>{region}</button>)}
      </nav>
      <div className={css.grid}>
        <figure>
          <div className={css.map}>
            {regions.map((region,i)=><button type="button" key={region}
              aria-pressed={i===selected} onClick={()=>choose(i)}>{region}</button>)}
          </div>
          <figcaption>{t("note")}</figcaption>
        </figure>
        <article aria-live="polite">
          <small>{t("partial")}</small>
          <h2>{name}</h2>
          <dl>{indicators.map(([label,value,unit,year,url])=>
            <div key={label}>
              <dt>{label} · {year}</dt>
              <dd>{value} {unit}<a href={url} target="_blank" rel="noopener noreferrer"
                aria-label={t("sources")+" · "+label}>{t("sources")} ↗</a></dd>
            </div>)}</dl>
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
        <footer><a href={repo+"METODE.md"}>{t("method")} ↗</a>
          <a download="seri.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(
            [[t("title"),t("year"),t("area")+" ("+t("hectares")+")",t("water")], ...years.map((y,i)=>[name,y,fire[i],water[i]])]
              .map(cells=>cells.join(",")).join("\r\n")
          )}>{t("csv")} ↓</a></footer>
      </section>
    </main>
  );
}
