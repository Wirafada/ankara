"use client";
import {useEffect,useState} from "react";
import {createTranslator} from "next-intl";
import Link from "next/link";
import messages from "../../../messages/id.json";
import Space from "../guest/Space";
import {record} from "../guest/session";
import css from "../guest/space.module.css";
import {type Entry,money,regions,totals} from "./ledger";

const f=messages.fund;
const t=createTranslator({locale:"id",messages,namespace:"fund"});
type Report={rows:Entry[]|null;partner:string|null};
export default function Funds(){
  const [report,set]=useState<Report>();
  const [region,choose]=useState<string>(regions[0]);
  const [income,setIncome]=useState("100000");
  const [cost,setCost]=useState("25000");
  useEffect(()=>{
    const ctrl=new AbortController();
    fetch("/api/dana",{signal:ctrl.signal,cache:"no-store"}).then(r=>r.json()).then((v:Report)=>{
      set(v);
      const target=v.rows?.find(r=>"#d-"+r.id===window.location.hash);
      if(target)choose(target.region);
    }).catch(()=>{if(!ctrl.signal.aborted)set({rows:null,partner:null});});
    return ()=>ctrl.abort();
  },[]);
  useEffect(()=>{
    const id=window.location.hash.slice(1);
    if(id.startsWith("d-"))document.getElementById(id)?.scrollIntoView();
  },[report,region]);
  const rows=report?.rows?.filter(r=>r.region===region);
  const amounts=rows ? totals(rows).map(n=>money.format(n)) : [];
  const valid=[income,cost].every(s=>/^\d{1,10}$/.test(s));
  return <Space>
    <small>{f.tag}</small><h1>{f.title}</h1><p>{f.notice}</p>
    <section>
      <h2>{f.camp}</h2>
      {!report?<p>{f.loading}</p>:report.partner?
        <a href={report.partner} onClick={()=>record("partner")} target="_blank" rel="noopener noreferrer">{f.partner} ↗</a>:
        <><p>{f.waiting}</p><button disabled>{f.noPay}</button></>}
    </section>
    <section>
      <h2>{f.status}</h2>
      <label>{f.area}<select value={region} onChange={e=>{choose(e.target.value);record("region",{region:e.target.value});}}>
        {regions.map(r=><option key={r}>{r}</option>)}</select></label>
      {!report?<p>{f.loading}</p>:!rows?<p>{f.unavailable}</p>:!rows.length?<p>{f.empty}</p>:<>
        <p>{t("summary",{area:region,income:amounts[0],cost:amounts[1],balance:amounts[2]})}</p>
        <dl>{amounts.map((value,i)=><div key={i}><dt>{f.total[i]}</dt><dd>{value}</dd></div>)}</dl>
        <h2>{f.history}</h2>
        {rows.map(r=><article id={"d-"+r.id} key={r.id}>
          <small>{r.occurred} · {f.classes[r.category]}</small>
          <h2>{money.format(r.amount)}</h2><p>{r.description}</p>
          <p>{f.evidence} · {r.media==="image/jpeg"?f.image:f.video} · {r.decided_at.slice(0,10)}</p>
          <a href={"#d-"+r.id}>{f.link} ↗</a>
        </article>)}
        <a href="/api/dana">{f.publicLink}</a>
      </>}
      <p>{f.staffOnly} {f.unlinked}</p>
      <Link href="/">{f.more} →</Link>
    </section>
    <section><h2>{f.test}</h2><p>{f.simulation}</p>
      <div className={css.row}>
        <label>{f.simIn}<input inputMode="numeric" maxLength={10} value={income} onChange={e=>setIncome(e.target.value)}/></label>
        <label>{f.simOut}<input inputMode="numeric" maxLength={10} value={cost} onChange={e=>setCost(e.target.value)}/></label>
      </div>
      <output>{!valid?f.invalid:Number(cost)>Number(income)?f.overspend:f.balance+" · "+money.format(Number(income)-Number(cost))}</output>
    </section>
    <footer><Link href="/donasi/admin">{f.admin} →</Link></footer>
  </Space>;
}
