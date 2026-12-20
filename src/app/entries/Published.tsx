import {useEffect,useState} from "react";
import type {Draft} from "@/lib/curation";
import t from "../../../messages/kurasi.json";
import Evidence from "../kurasi/Evidence";

export default function Published(){
 const [list,show]=useState<Draft[]|null>();
 useEffect(()=>{
  const ctl=new AbortController();
  let sequence=0;
  async function refresh(){
   const current=++sequence;
   try{
    const res=await fetch("/api/entries",{cache:"no-store",signal:ctl.signal});
    if(!res.ok)throw Error();
    const data=await res.json();
    if(current===sequence&&!ctl.signal.aborted)show(data.entries.filter((d:Draft)=>d.status==="approved"));
   }catch{if(current===sequence&&!ctl.signal.aborted)show(null);}
  }
  void refresh();
  const timer=window.setInterval(()=>{if(!document.hidden)void refresh();},60000);
  window.addEventListener("focus",refresh);
  return ()=>{clearInterval(timer);ctl.abort();window.removeEventListener("focus",refresh);};
 },[]);
 return <section><h2>{t.published}</h2>
 {list?.length?list.map(d=><article key={d.region}>
 <small>{t.version} {d.version} · {d.created_at?.slice(0,10)}</small>
 <Evidence approved r={d.report}/><p>{d.note}</p>
 </article>):<p>{list===undefined?t.busy:list===null?t.offline:t.noPublic}</p>}</section>;
}
