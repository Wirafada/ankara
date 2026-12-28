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
import { takeQuestion } from "../ui/question";
import { useAssistant } from "../ui/useAssistant";
import { useEffect, useRef, useState } from "react";
import { useMessages, useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import base from "../daerah/regional.module.css";
import r from "../atlas/read.module.css";
import { GRADE_COLOR } from "../atlas/data";
import { ArrowUp, ChevronDown, Database, FileSearch, History, MessageSquarePlus, Newspaper, ShieldCheck, Sparkles } from "lucide-react";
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
const HKEY = "ankara.ask.v1", CKEY = "ankara.ask.chat.v1", AKEY = "ankara.ask.answers.v1", KEEP = 20;
type Saved = { engine: string; text: string | null; sources: Src[] };
/** Jawaban disimpan di perangkat agar muat ulang halaman tidak memanggil AI lagi. */
const answerKey = (q: string, deep: boolean) => (deep ? "1|" : "0|") + q;
function cached(q: string, deep: boolean): Saved | undefined {
  try { const all = JSON.parse(localStorage.getItem(AKEY) ?? "{}"); const v = all?.[answerKey(q, deep)]; return v && Array.isArray(v.sources) ? v : undefined; } catch { return undefined; }
}
function remember(q: string, deep: boolean, v: Saved) {
  try {
    const all: Record<string, Saved> = JSON.parse(localStorage.getItem(AKEY) ?? "{}") ?? {};
    delete all[answerKey(q, deep)]; all[answerKey(q, deep)] = v;
    const keys = Object.keys(all); for (const k of keys.slice(0, Math.max(0, keys.length - KEEP))) delete all[k];
    localStorage.setItem(AKEY, JSON.stringify(all));
  } catch { /* penuh atau diblokir */ }
}

/** Jawaban model: bukti dari data terukur + Ruang baca, dirangkum Gemini dengan kutipan [n·label]. */
function Directory({q}:{q:string}){
  const copy=useAssistant();
  const links = [
    ["Satu Data Indonesia","https://data.go.id/"],
    ["BPS · Statistik Indonesia","https://www.bps.go.id/assets/publication/2026/02/27/a43f03f45543dc4e9942f44c/statistik-indonesia-2026.html"]
  ];
  if(/banjir|gempa|bencana|longsor|risiko|karhutla|flood/i.test(q))links.unshift(["BNPB · InaRISK","https://inarisk.bnpb.go.id/"]);
  if(/cuaca|iklim|hujan|suhu|weather|gempa/i.test(q))links.unshift(["BMKG","https://www.bmkg.go.id/"]);
  return <section><p>{copy.next}</p><div className={r.chips}>
    {links.map(([title,href])=><a key={href} className={r.chip} href={href} target="_blank" rel="noopener noreferrer">{title} ↗</a>)}
  </div></section>;
}

function Model({ q, deep }: { q: string; deep: boolean }) {
  const t = useT("atlas");
  const copy = useAssistant();
  const [attempt,retry] = useState(0);
  const [stopped,stop] = useState(false);
  const [res, set] = useState<Saved | null | undefined>(() => cached(q, deep));
  useEffect(() => {
    if(stopped||(attempt===0&&cached(q,deep)))return;
    const ctrl = new AbortController();
    const timer = setTimeout(()=>{ctrl.abort();set(null);},deep?33000:23000);
    fetch("/api/tanya", { method: "POST", signal: ctrl.signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ q, deep }) })
      .then(x => x.ok ? x.json() : Promise.reject()).then(data=>{
        if(!Array.isArray(data?.sources))throw Error();
        if(!ctrl.signal.aborted){set(data);remember(q,deep,data);}
      }).catch(() => { if (!ctrl.signal.aborted) set(null); }).finally(()=>clearTimeout(timer));
    return () => {clearTimeout(timer);ctrl.abort();};
  }, [q, deep, attempt, stopped]);
  if(stopped||res===null)return <div>{stopped?copy.cancel:t("ask.error")} <button className={r.chip} onClick={()=>{set(undefined);stop(false);retry(n=>n+1);}}>{copy.retry}</button></div>;
  if (res === undefined) return <div><p className={r.engine}><Sparkles size={14} aria-hidden="true"/>{deep ? t("ask.researching") : t("ask.thinking")}</p><button className={r.chip} onClick={()=>stop(true)}>{copy.stop}</button></div>;
  if (!res.sources.length) return <><p>{t("ask.noSource")} {copy.help}</p><Directory q={q}/></>;
  return <div className={r.turnA}>
    <span className={r.engine}><Sparkles size={14} aria-hidden="true"/>{res.engine === "ai" ? t("ask.byModel") : t("ask.byIndex")}</span>
    {res.text ? <p className={r.answer}>{res.text}</p> : <p>{t("ask.fallback")}</p>}
    <p>{copy.limit} {deep && copy.deep}</p>
    <div className={r.srcGrid}>{res.sources.map(s => <a key={s.n} className={r.srcCard} href={s.id ? "/baca/" + s.id : s.url} target={s.id ? undefined : "_blank"} rel="noopener noreferrer">
      <span className={r.grade} style={{ background: GRADE_COLOR[s.label] }}>{s.n}</span><span><b>{s.title}</b><br/><small>{s.kind === "data" ? t("ask.official") : s.source} · {s.label}</small></span></a>)}</div>
    {deep&&<Directory q={q}/>}
  </div>;
}

function Local({ query, run }: { query: string; run: (v: string) => void }) {
  const t = useT("ask");
  const result = lookup(query);
  if (parseTask(query)) return <Monitor query={query} run={run}/>;
  if (/^pantau\b/i.test(query)) return <p>{k.explain}</p>;
  if (/^(dana|donasi|saldo)\b/i.test(query)) return <Funds query={query}/>;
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
const localOnly = (q: string) => Boolean(parseTask(q)) || /^pantau\b/i.test(q) || /^(dana|donasi|saldo)\b/i.test(q);

export default function Ask() {
  const {mode} = usePrefs();
  const at = useT("atlas"), t = useT("ask");
  const { state } = useGuest();
  const copy = useAssistant();
  const historyPanel=useRef<HTMLDetailsElement>(null);
  const latest=useRef<HTMLDivElement>(null);
  const serial=useRef(0);
  const [input, setInput] = useState("");
  const [deep, setDeep] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [past, setPast] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(()=>{
    if(!loaded)return;
    try{ if(turns.length)localStorage.setItem(CKEY,JSON.stringify(turns.slice(-KEEP).map(({q,deep})=>({q,deep})))); else localStorage.removeItem(CKEY); }catch{ /* penuh */ }
  },[turns,loaded]);
  useEffect(()=>{
    if(turns.length) latest.current?.scrollIntoView({block:"start",behavior:"instant"});
  },[turns]);
  const [hour, setHour] = useState(9);
  useEffect(() => {
    let saved:Turn[]=[];
    try{ const list:unknown=JSON.parse(localStorage.getItem(CKEY)||"[]"); if(Array.isArray(list))saved=list.filter(x=>x&&typeof x.q==="string"&&x.q.trim().length>=2&&x.q.length<=300).slice(-KEEP).map(x=>({id:++serial.current,q:x.q,deep:x.deep===true})); }catch{ /* kosong */ }
    queueMicrotask(() => { setTurns(saved); setLoaded(true); setHour(new Date().getHours()); try { const list:unknown=JSON.parse(localStorage.getItem(HKEY) || "[]");if(Array.isArray(list))setPast([...new Set(list.filter(x=>typeof x==="string"&&x.trim().length>=2&&x.length<=300))].slice(0,30)); } catch { /* kosong */ } });
    const draft = takeQuestion();
    if(draft){queueMicrotask(()=>setInput(draft));return;}
    const q = new URLSearchParams(location.search).get("q")?.slice(0, 300);
    if (q) { history.replaceState(history.state, "", location.pathname); queueMicrotask(() => run(q)); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  function run(value: string) {
    const q = value.trim();
    if (q.length<2 || q.length>300) return;
    if(historyPanel.current)historyPanel.current.open=false;
    const id=++serial.current;
    setTurns(prev => [...prev, { id, q, deep }]);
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
          <button className={r.newChat} onClick={() => {setTurns([]);setInput("");setDeep(false);if(historyPanel.current)historyPanel.current.open=false; document.getElementById("question")?.focus();}}><MessageSquarePlus size={18} aria-hidden="true"/>{at("ask.new")}</button>
          <details ref={historyPanel} className={r.histPanel}><summary><History size={16} aria-hidden="true"/><span>{at("ask.history")}</span><span className={r.histCount}>{past.length}</span><ChevronDown size={16} aria-hidden="true" className={r.histChevron}/></summary>
          {past.length ? <ul>{past.map(q => <li key={q}><button onClick={() => run(q)} title={q}>{q}</button></li>)}</ul> : <p className={base.muted} style={{ fontSize: 13.5 }}>{at("ask.noHistory")}</p>}
          <h2>{at("ask.tools")}</h2>
          <ul><li><Link prefetch={false} href="/kurasi" className={r.chip} style={{ width: "100%" }}><FileSearch size={15} aria-hidden="true"/>{k.desk}</Link></li></ul>
          <p className={base.muted} style={{ fontSize: 12.5 }}>{copy.scope.replace("{count}",String(count))}</p></details>
        </aside>
        <div className={r.askMain}>
          <div className={r.askScroll} aria-live="polite">
            {!turns.length ? <>
              <div className={r.greet}><div className={r.orb} aria-hidden="true"/><small>{greet}</small><h1>{at("ask.headline")}</h1><p className={base.muted}>{copy.intro}</p></div>
              <div className={r.suggest}>{cards.map(c => <button key={c.b} onClick={() => run(c.s)}><c.Icon size={20} aria-hidden="true"/><b>{c.b}</b><span>{c.s}</span></button>)}</div>
              <div className={r.chips} style={{ justifyContent: "center" }}>{([t("second"), t("third"), t("fourth"), k.history, copy.comparison, copy.more] as string[]).map(q => <button key={q} className={r.chip} onClick={() => run(q)}>{q}</button>)}</div>
            </> : turns.map(x => <div ref={x===turns.at(-1)?latest:null} className={r.turn} key={x.id} style={{ display: "grid", gap: 12 }}>
              <p className={r.turnQ}>{x.q}</p>
              <Local query={x.q} run={run}/>
              {!localOnly(x.q) && <Model q={x.q} deep={x.deep}/>}
            </div>)}
          </div>
          {turns.length>0&&<div className={r.chips}>{[copy.comparison,copy.more].map(q=><button key={q} className={r.chip} onClick={()=>run(q)}>{q}</button>)}</div>}
          <form className={r.composer} onSubmit={e => { e.preventDefault(); run(input); }}>
            <label htmlFor="question" className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{t("label")}</label>
            <textarea id="question" rows={2} value={input} maxLength={300} placeholder={t("placeholder")} onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); run(input); } }}/>
            <div className={r.composerBar}>
              <button type="button" className={r.chip} aria-pressed={deep} onClick={() => setDeep(!deep)}><Sparkles size={15} aria-hidden="true"/>{at("ask.deep")}</button>
              <Link prefetch={false} href="/baca" className={r.chip}><Newspaper size={15} aria-hidden="true"/>{at("read.title")}</Link>
              <button className={r.send} disabled={input.trim().length<2} aria-label={t("submit")}><ArrowUp size={20}/></button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
