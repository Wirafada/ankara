"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useMessages,useT} from "../ui/locale";
import id from "../../../messages/id.json";
import Campaign,{Landscape,type Partner} from "./Campaign";
import cover from "./campaign.module.css";
import {record} from "../guest/session";
import css from "../guest/space.module.css";
import {type Entry,money,regions,totals} from "./ledger";

type Report={rows:Entry[]|null;partner:Partner|null};
/** Laporan kas kampanye wilayah (maker-checker lama, tabel ankara_funds). Ditampilkan di bawah halaman Aksi. */
export default function Ledger(){
  const messages=useMessages(),f=messages.fund,t=useT("fund");
  const [report,set]=useState<Report>();
  const [region,setRegion]=useState<string>(regions[0]);
  const [income,setIncome]=useState("100000");
  const [cost,setCost]=useState("25000");
  function choose(i:number){
    history.replaceState(null,"","#"+id.campaign.items[i].slug);window.dispatchEvent(new HashChangeEvent("hashchange"));
    setRegion(regions[i]);
  }
  useEffect(()=>{
    const ctrl=new AbortController();
    fetch("/api/dana",{signal:ctrl.signal,cache:"no-store"}).then(r=>r.json()).then((v:Report)=>{
      set(v);
    }).catch(()=>{if(!ctrl.signal.aborted)set({rows:null,partner:null});});
    return ()=>ctrl.abort();
  },[]);
  useEffect(()=>{
    function sync(){
      const hash=location.hash.slice(1);
      const i=id.campaign.items.findIndex(a=>a.slug===hash);
      const area=report?.rows?.find(r=>"d-"+r.id===hash)?.region;
      const selected=area??regions[i]??regions[0];
      setRegion(selected);
      if(!area)record("campaign",{region:selected});
    }
    if(report)sync();
    window.addEventListener("hashchange",sync);
    return ()=>window.removeEventListener("hashchange",sync);
  },[report]);
  useEffect(()=>{
    const id=window.location.hash.slice(1);
    if(id.startsWith("d-"))document.getElementById(id)?.scrollIntoView();
  },[report,region]);
  const index=regions.findIndex(r=>r===region);
  const rows=report?.rows?.filter(r=>r.region===region);
  const amounts=rows ? totals(rows).map(n=>money.format(n)) : [];
  const valid=[income,cost].every(s=>/^\d{1,10}$/.test(s));
  return <>
    <small>{f.tag}</small><h2>{messages.campaign.title}</h2><p>{messages.campaign.intro}</p>
    <div className={cover.covers} role="list" aria-label={messages.campaign.title}>{messages.campaign.items.map((it,i)=><button role="listitem" key={it.slug} className={cover.coverCard} aria-pressed={index===i} onClick={()=>choose(i)}>
      <span className={cover.coverArt}><Landscape index={i}/><em>{regions[i]}</em></span>
      <b>{it.title}</b><small>{it.lead}</small></button>)}</div>
    <Campaign key={region} index={index} choose={choose} rows={rows} loading={!report} partner={report?.partner?.region===region?report.partner:null}/>
    <section>
      <h2>{f.status}</h2>
      <label>{f.area}<select value={region} onChange={e=>{choose(e.target.selectedIndex);record("region",{region:e.target.value});}}>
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
      <p>{f.notice}</p><p>{f.staffOnly} {f.unlinked}</p>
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
  </>;
}
