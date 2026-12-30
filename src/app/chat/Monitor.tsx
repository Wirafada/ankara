import {useEffect,useState} from "react";
import Link from "next/link";
import {parseTask,type Report} from "@/lib/curation";
import Evidence from "../kurasi/Evidence";
import t from "../../../messages/kurasi.json";

export default function Monitor({query,run}:{query:string;run:(q:string)=>void}){
 const [report,set]=useState<Report|null>();
 const tasks=parseTask(query)?.period==="week"?t.weekTasks:t.tasks;
 useEffect(()=>{
  const ctl=new AbortController();
  fetch("/api/agent/ask",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify(parseTask(query)),signal:ctl.signal})
   .then(async r=>{if(!r.ok)throw Error();const result=await r.json();if(!ctl.signal.aborted)set(result);})
   .catch(()=>{if(!ctl.signal.aborted)set(null);});
  return ()=>ctl.abort();
 },[query]);
 return <section style={{overflowWrap:"anywhere"}}>
 <h2>{t.plan}</h2>
 {tasks.map((s,i)=><div key={s}>{i+1}. {s}</div>)}
 {report?<><Evidence r={report}/>
 {report.window&&<button onClick={()=>run("Periksa karhutla "+report.region+" 2024")}>{t.try}</button>}
 <p>{t.store}</p></>:<p>{report===null?t.bad:t.busy}</p>}
 <nav><Link href="/kurasi">{t.desk}</Link><Link href="/entries">{t.view}</Link></nav>
 </section>;
}
