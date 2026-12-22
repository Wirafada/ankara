"use client";
import {usePrefs} from "../ui/prefs";
import {track} from "../ui/history";

import Link from "next/link";
import Monitor from "./Monitor";
import {parseTask} from "@/lib/curation";
import k from "../../../messages/kurasi.json";
import Menu from "../guest/Menu";
import { record, useGuest } from "../guest/session";
import {money, regions} from "../donasi/ledger";
import { useEffect, useState } from "react";
import { useMessages, useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import base from "../daerah/regional.module.css";
import styles from "./chat.module.css";
import { count, lookup } from "./search";

const format = new Intl.NumberFormat("id-ID", {maximumFractionDigits: 2});

function Funds({query}:{query:string}) {
  const area = regions.find(r => new RegExp("^(dana|donasi|saldo) ("+
    (r==="DKI Jakarta"?"(dki )?jakarta":r==="Jawa Barat"?"jabar|jawa barat":"kalteng|kalimantan tengah")+
    ")\\??$","i").test(query));
  type Summary = {region:string; latest:string|null; totals:number[]};
  const [summary,setSummary]=useState<Summary|null>();
  const t=useT("ask"), tr=useT("fund");
  const f=useMessages().fund;
  useEffect(()=>{
    if(!area)return;
    const ctrl=new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 10000);
    let active = true;
    fetch("/api/dana?area="+encodeURIComponent(area),{signal:ctrl.signal,cache:"no-store"})
      .then(async res=>{
        if(!res.ok)throw Error();
        const data:Summary=await res.json();
        if(data.region!==area || !Array.isArray(data.totals) || data.totals.length!==3 ||
          !data.totals.every(n=>Number.isSafeInteger(n) && n>=0) ||
          data.totals[0]-data.totals[1]!==data.totals[2]) throw Error();
        if(active)setSummary(data);
      }).catch(()=>{if(active)setSummary(null);}).finally(()=>clearTimeout(timer));
    return ()=>{active=false;clearTimeout(timer);ctrl.abort();};
  },[area]);
  if(!area)return <p>{t("fundHelp")}</p>;
  if(!summary?.latest)return <p>{area} · {summary===undefined?f.loading:summary===null?f.unavailable:f.empty}</p>;
  const [income,cost,balance]=summary.totals.map(n=>money.format(n));
  return <section><h2>{f.status}</h2>
    <p>{tr("summary",{area,income,cost,balance})}</p>
    <a href={"/donasi#d-"+summary.latest}>{f.history} ↗</a>
  </section>;
}

export default function Ask() {
  const {mode} = usePrefs();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const result = query ? lookup(query) : null;
  const t = useT("ask");
  const { nav } = useMessages();
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("q")?.slice(0, 300);
    if (q) queueMicrotask(() => { setInput(q); setQuery(q.trim()); });
  }, []);
  function run(value: string) {
    setInput(value);
    setQuery(value.trim());
    if (value.trim()) { record("ask"); void track("ask", {ref:"", title:value.trim().slice(0,300), url:"/chat", meta:{type:"ask"}}); }
  }
  return (
    <main className={base.page} data-mode={mode}>
      <Menu/>
      <div className={styles.content}>
        <small>{t("tag")}</small>
        <h1>{nav.ask}</h1>
        <p>{t("intro")}</p>
        <section>
          <form onSubmit={e => { e.preventDefault(); run(input); }}>
            <label htmlFor="question">{t("label")}</label>
            <div className={styles.line}>
              <input id="question" type="search" value={input} maxLength={160}
                placeholder={t("placeholder")} onChange={e => {
                  setInput(e.target.value);
                  setQuery("");
                }}/>
              <button className={styles.submit} disabled={!input.trim()}>{t("submit")}</button>
            </div>
          </form>
          <nav aria-label={t("examples")}>
            {[k.example,k.history].map(q=><button type="button" key={q} onClick={()=>run(q)}>{q}</button>)}
            {(["first", "second", "third", "fourth"] as const).map(key =>
              <button key={key} type="button" onClick={() => run(t(key))}>{t(key)}</button>)}
          </nav>
          <p>{t("scope", {count})}</p>
          <Link prefetch={false} href="/kurasi">{k.desk} →</Link>
        </section>
        <div aria-live="polite" aria-atomic="true">
          {query && (parseTask(query)?<Monitor query={query} run={run} key={query}/>: /^(pantau|periksa)\b/i.test(query)?<p>{k.explain}</p>:/\b(dana|donasi|saldo)\b/i.test(query) ? <Funds key={query} query={query}/> : !result ? <p>{t("unsupported")}</p> :
            !result.records.length ? <p>{t("missing")}</p> :
            <section>
              <h2>{t("found", {count:result.records.length})}</h2>
              <p>{t(result.kind)}</p>
              <dl>{result.records.map(row => <div key={row.id}>
                <dt>{row.region} · {row.period} · {row.indicator}</dt>
                <dd>{format.format(row.value)} {row.unit}
                  <a onClick={()=>record("source")} href={row.url} rel="noopener noreferrer" target="_blank"
                    aria-label={[t("source"),row.region,row.period].join(" · ")}>{t("source")} ↗</a>
                </dd>
              </div>)}</dl>
            </section>)}
        </div>
      </div>
    </main>
  );
}
