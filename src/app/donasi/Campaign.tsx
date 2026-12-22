import {track} from "../ui/history";
import {useState} from "react";
import Link from "next/link";
import {useMessages} from "../ui/locale";
import {update,useGuest} from "../guest/session";
import {regions,money,type Entry} from "./ledger";
import s from "./campaign.module.css";

export type Partner={name:string;host:string;href:string;region:string};
export function Landscape({index:i}:{index:number}){
  const sky=["#f8cf93","#a9cbeb","#a8d8b9"][i];
  return <svg viewBox="0 0 800 268" aria-hidden="true">
    <rect width="800" height="268" fill={sky}/>
    <circle cx={565-i*165} cy="104" r="69" fill="#fff2ca"/>
    <path fill="#ffffff66" d="M70 78q20-20 48-14q38-45 75 0q23-5 48 14zm450 36q14-20 44-13q44-43 72 0q26-6 50 13z"/>
    <path fill="#709693" d="M0 160L163 85 275 139 398 65 605 166 740 93 800 126V270H0Z"/>
    {i===1&&Array.from({length:26},(_,j)=><rect key={j} x={j*32} y={80+(j*37)%80} width="29" height="126" fill="#395d72"/>)}
    <path fill="#356663" d="M0 118Q201 215 473 162T800 145V268H0Z"/>
    <path fill="#acd1db" d="M495 168Q256 181 452 203T286 268H570Q709 218 497 199T495 168"/>
    <path fill="#173e40" d="M0 193Q164 186 360 268H0ZM800 157Q711 245 538 268H800Z"/>
    {[50,106,150,217,674,747,782].map((x,j)=><g key={x} transform={`translate(${x} ${221+j%4*8}) scale(${1.5-j%4*.25})`} fill="#133738">
      <path d="M-2 0V-60H2V0Z"/>{i===0?<circle cy="-61" r="24"/>:<path d="M0-92L-23-26H23Z"/>}
    </g>)}
    <path d="M331 45q10-5 18 4q7-11 17-9m17-13q7-3 12 3q5-7 11-6" fill="none" stroke="#173e40" strokeWidth="3"/>
  </svg>;
}

function Visits(){
  const c=useMessages().campaign;
  const {state}=useGuest();
  const [now]=useState(()=>Date.now());
  const day=(at:number)=>Math.floor((at+7*3600000)/86400000);
  const today=day(now),monday=today-(today+3)%7;
  const seen=new Set(state.events.filter(e=>e.kind==="campaign"&&e.at<=now+1000).map(e=>day(e.at)));
  return !state.recording?<Link href="/profil">{c.enable}</Link>:<>
    <p>{c.week}</p>
    <div className={s.week}>{c.days.map((name,i)=><div key={name}>{name}
      <span data-active={seen.has(monday+i)}>{seen.has(monday+i)?"✓":"·"}</span></div>)}</div>
    <p>{c.count} · {c.days.filter((_,i)=>seen.has(monday+i)).length} / 7</p>
  </>;
}
export default function Campaign({index,choose,rows,partner,loading}:{
 index:number;choose:(i:number)=>void;rows?:Entry[];partner?:Partner|null;loading:boolean
}){
 const {campaign:c,fund:f}=useMessages();
 const item=c.items[index],region=regions[index];
 const {state,error}=useGuest();
 const saved=state.campaigns??[],active=saved.includes(item.slug);
 const [share,setShare]=useState("");
 const [open,toggle]=useState(false);
 async function send(){
   const url=new URL("/donasi#"+item.slug,location.origin).href;
   try{
     void track("contribution",{ref:"share:"+item.slug,title:item.title,url:"/donasi#"+item.slug,meta:{type:"share",region}});
     if(navigator.share)await navigator.share({title:item.title,url});
     else {await navigator.clipboard.writeText(url);setShare(c.copied);}
   }catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setShare(url);}
 }
 return <>
  <details className={s.mine} onToggle={e=>toggle(e.currentTarget.open)}>
    <summary>{c.mine}</summary><p>{c.personal}</p>{open&&<Visits/>}
    <h2>{c.saved}</h2>{!saved.length?<p>{c.empty}</p>:c.items.map((a,i)=>saved.includes(a.slug)&&
      <button key={a.slug} onClick={()=>choose(i)}>{a.title}</button>)}
  </details>
  <div className={s.tabs}>{regions.map((r,i)=><button key={r} aria-pressed={index===i} onClick={()=>choose(i)}>{r}</button>)}</div>
  <div className={s.hero} id={item.slug}>
    <Landscape index={index}/>
    <div>
      <small>{c.preview} · {region}</small>
      <h2>{item.title}</h2>
      <p>{item.lead}</p>
      <details><summary>{c.story}</summary><p>{item.body}</p>
        <Link href={"/entries/"+item.article}>{c.storyLink} →</Link><p>{c.note}</p>
      </details>
      <details><summary>{c.organizer}</summary><p>{loading?f.loading:partner?partner.name+" · "+partner.host:c.none}</p></details>
      {[rows,rows?.filter(r=>r.category!==0)].map((list,i)=><details key={i}>
        <summary>{i?c.usage:c.news}{list&&" · "+list.length}</summary>
        <p>{loading?f.loading:!list?f.unavailable:!list.length?f.empty:c.reports+" · "+region}</p>
        {list?.map(r=><div key={r.id}><a href={"#d-"+r.id}>{r.occurred} · {f.classes[r.category]} · {money.format(r.amount)}</a><p>{r.description}</p></div>)}
      </details>)}
    </div>
  </div>
  <div className={s.bar}>
    <button aria-pressed={active} onClick={()=>{update({campaigns:active?saved.filter(v=>v!==item.slug):[...saved,item.slug]});if(!active)void track("contribution",{ref:"campaign:"+item.slug,title:item.title,url:"/donasi#"+item.slug,meta:{type:"campaign",region}});}}>{active?c.remove:c.save}</button>
    <button onClick={send}>{c.share}</button>
    <Link href="/donasi/karhutla">{c.sketch} →</Link>
    <output>{error?c.error:share}</output>
  </div>
 </>;
}
