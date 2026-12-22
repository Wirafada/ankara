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
import r from "../atlas/read.module.css";
import { GRADE_COLOR } from "../atlas/data";
import { ArrowUp, Database, FileSearch, History, MessageSquarePlus, Newspaper, ShieldCheck, Sparkles } from "lucide-react";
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

type Src = { n: number; title: string; url: string; label: "A" | "B" | "C" | "D"; kind: string; id?: string; source?: string };
type Turn = { id: number; q: string; deep: boolean };
const HKEY = "ankara.ask.v1";

/** Jawaban model: bukti dari data terukur + Ruang baca, dirangkum Gemini dengan kutipan [n·label]. */
function Model({ q, deep }: { q: string; deep: boolean }) {
  const t = useT("atlas");
  const [res, set] = useState<{ engine: string; text: string | null; sources: Src[] } | null>();
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/tanya", { method: "POST", signal: ctrl.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ q: q.slice(0, 300), deep }) })
      .then(x => x.ok ? x.json() : Promise.reject()).then(set).catch(() => { if (!ctrl.signal.aborted) set(null); });
    return () => ctrl.abort();
  }, [q, deep]);
  if (res === undefined) return <p className={r.engine}><Sparkles size={14} aria-hidden="true"/>{deep ? t("ask.researching") : t("ask.thinking")}</p>;
  if (res === null) return <p>{t("ask.error")}</p>;
  if (!res.sources.length) return <p>{t("ask.noSource")}</p>;
  return <div className={r.turnA}>
    <span className={r.engine}><Sparkles size={14} aria-hidden="true"/>{res.engine === "ai" ? t("ask.byModel") : t("ask.byIndex")}</span>
    {res.text ? <p className={r.answer}>{res.text}</p> : <p>{t("ask.fallback")}</p>}
    <div className={r.srcGrid}>{res.sources.map(s => <a key={s.n} className={r.srcCard} href={s.id ? "/baca/" + s.id : s.url} target={s.id ? undefined : "_blank"} rel="noopener noreferrer">
      <span className={r.grade} style={{ background: GRADE_COLOR[s.label] }}>{s.n}</span><span><b>{s.title.slice(0, 110)}</b><br/><small>{s.kind === "data" ? t("ask.official") : s.source} · {s.label}</small></span></a>)}</div>
  </div>;
}

function Local({ query, run }: { query: string; run: (v: string) => void }) {
  const t = useT("ask");
  const result = lookup(query);
  if (parseTask(query)) return <Monitor query={query} run={run}/>;
  if (/^(pantau|periksa)\b/i.test(query)) return <p>{k.explain}</p>;
  if (/\b(dana|donasi|saldo)\b/i.test(query)) return <Funds query={query}/>;
  if (!result || !result.records.length) return null;
  return <section>
    <h2 style={{ fontSize: 18 }}>{t("found", {count:result.records.length})}</h2>
    <p>{t(result.kind)}</p>
    <dl>{result.records.map(row => <div key={row.id}>
      <dt>{row.region} · {row.period} · {row.indicator}</dt>
      <dd>{format.format(row.value)} {row.unit}{" "}
        <a onClick={()=>record("source")} href={row.url} rel="noopener noreferrer" target="_blank" aria-label={[t("source"),row.region,row.period].join(" · ")}>{t("source")} ↗</a></dd>
    </div>)}</dl>
  </section>;
}
const localOnly = (q: string) => Boolean(parseTask(q)) || /^(pantau|periksa)\b/i.test(q) || /\b(dana|donasi|saldo)\b/i.test(q);

export default function Ask() {
  const {mode} = usePrefs();
  const at = useT("atlas"), t = useT("ask");
  const { state } = useGuest();
  const [input, setInput] = useState("");
  const [deep, setDeep] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [past, setPast] = useState<string[]>([]);
  const [hour, setHour] = useState(9);
  useEffect(() => {
    queueMicrotask(() => { setHour(new Date().getHours()); try { setPast(JSON.parse(localStorage.getItem(HKEY) || "[]")); } catch { /* kosong */ } });
    const q = new URLSearchParams(location.search).get("q")?.slice(0, 300);
    if (q) queueMicrotask(() => run(q));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  function run(value: string) {
    const q = value.trim();
    if (!q) return;
    setTurns(prev => [...prev, { id: Date.now(), q, deep }]);
    setInput("");
    setPast(prev => { const next = [q, ...prev.filter(x => x !== q)].slice(0, 30); try { localStorage.setItem(HKEY, JSON.stringify(next)); } catch { /* penuh */ } return next; });
    record("ask"); void track("ask", {ref:"", title:q.slice(0,300), url:"/chat", meta:{type:"ask"}});
  }
  const greet = at(hour < 11 ? "ask.morning" : hour < 15 ? "ask.noon" : hour < 18 ? "ask.afternoon" : "ask.evening", { name: state.alias || at("ask.friend") });
  const cards = [
    { Icon: Database, b: at("ask.c1"), s: t("first") },
    { Icon: ShieldCheck, b: at("ask.c2"), s: k.example },
    { Icon: Newspaper, b: at("ask.c3"), s: at("ask.c3q") },
  ];
  return (
    <main className={base.page} data-mode={mode}>
      <Menu/>
      <div className={r.ask}>
        <aside className={r.askSide} aria-label={at("ask.history")}>
          <button className={r.newChat} onClick={() => setTurns([])}><MessageSquarePlus size={18} aria-hidden="true"/>{at("ask.new")}</button>
          <h2><History size={13} aria-hidden="true"/> {at("ask.history")}</h2>
          {past.length ? <ul>{past.map(q => <li key={q}><button onClick={() => run(q)} title={q}>{q}</button></li>)}</ul> : <p className={base.muted} style={{ fontSize: 13.5 }}>{at("ask.noHistory")}</p>}
          <h2>{at("ask.tools")}</h2>
          <ul><li><Link prefetch={false} href="/kurasi" className={r.chip} style={{ width: "100%" }}><FileSearch size={15} aria-hidden="true"/>{k.desk}</Link></li></ul>
          <p className={base.muted} style={{ fontSize: 12.5 }}>{t("scope", {count})}</p>
        </aside>
        <div className={r.askMain}>
          <div className={r.askScroll} aria-live="polite">
            {!turns.length ? <>
              <div className={r.greet}><div className={r.orb} aria-hidden="true"/><small>{greet}</small><h1>{at("ask.headline")}</h1><p className={base.muted}>{t("intro")}</p></div>
              <div className={r.suggest}>{cards.map(c => <button key={c.b} onClick={() => run(c.s)}><c.Icon size={20} aria-hidden="true"/><b>{c.b}</b><span>{c.s}</span></button>)}</div>
              <div className={r.chips} style={{ justifyContent: "center" }}>{([t("second"), t("third"), t("fourth"), k.history] as string[]).map(q => <button key={q} className={r.chip} onClick={() => run(q)}>{q}</button>)}</div>
            </> : turns.map(x => <div key={x.id} style={{ display: "grid", gap: 12 }}>
              <p className={r.turnQ}>{x.q}</p>
              <Local query={x.q} run={run}/>
              {!localOnly(x.q) && <Model q={x.q} deep={x.deep}/>}
            </div>)}
          </div>
          <form className={r.composer} onSubmit={e => { e.preventDefault(); run(input); }}>
            <label htmlFor="question" className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{t("label")}</label>
            <textarea id="question" rows={2} value={input} maxLength={300} placeholder={t("placeholder")} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); run(input); } }}/>
            <div className={r.composerBar}>
              <button type="button" className={r.chip} aria-pressed={deep} onClick={() => setDeep(!deep)}><Sparkles size={15} aria-hidden="true"/>{at("ask.deep")}</button>
              <Link prefetch={false} href="/baca" className={r.chip}><Newspaper size={15} aria-hidden="true"/>{at("read.title")}</Link>
              <button className={r.send} disabled={!input.trim()} aria-label={t("submit")}><ArrowUp size={20}/></button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
