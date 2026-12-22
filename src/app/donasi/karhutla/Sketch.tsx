"use client";
import { BottomNav } from "../../guest/Menu";
import BackButton from "../../ui/BackButton";
import { useMessages } from "../../ui/locale";
import {setPrefs,usePrefs} from "../../ui/prefs";
import {useEffect,useRef,useState} from "react";
import {useGuest,update} from "../../guest/session";
import db from "../../../../messages/karhutla.json";
import j from "../../../../messages/jawa.json";
import "./sketch.css";
import "./jawa.css";

type Locale=keyof typeof db;
type Copy=typeof db.id;
const rupiah=(n:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
function Forest(){
 return <svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stopColor="#699e9b"/><stop offset=".54" stopColor="#ffd498"/><stop offset="1" stopColor="#ec9164"/></linearGradient>
 <g id="pine"><path d="M0 0l-12 38 5-3-12 28 9-3-16 32 24-5v21h4V87l24 5-16-32 9 3L7 35l5 3Z"/></g></defs>
 <path fill="url(#sky)" d="M0 0h800v400H0z"/><circle fill="#ffedb6" cx="530" cy="148" r="65"/>
 <path d="M0 107L131 66l185 114 96-52 87 53 198-81 103 28v272H0Z" fill="#6a8980"/>
 <path d="M0 183Q95 96 320 218T800 154v246H0Z" fill="#467671"/>
 <path d="M400 91q10-7 21 4 6-12 19-11m-76 25q8-4 15 3 6-9 14-8" stroke="#21453e" fill="none" strokeWidth="3"/>
 {[0,1,2].map(n=><g key={n} fill={["#31605a","#1e4744","#0d302e"][n]}>
 {Array.from({length:62},(_,k)=>{
 const h=1+n*.58+((k*41+n*29)%27)/62+Math.pow((k-31)/31,2)*1.5;
 return <use key={k} href="#pine" transform={`translate(${k*13} ${250+n*86-h*81}) scale(${h})`}/>;})}
 </g>)}
 <g transform="translate(617 124)" fill="#152f30"><path d="M-51 14L0-10 51 14H35V48H-35V14Z"/><path stroke="#152f30" strokeWidth="6" fill="none" d="M-47 47H47M-28 47l-13 147M28 47l13 147M-27 49l61 75h-68l64-75"/><path fill="#ffd587" d="M-28 20h14v17h-14zm21 0H7v17H-7zm21 0h14v17H14z"/></g>
 </svg>;
}
function Support({t}:{t:Copy}){
 const ref=useRef<HTMLDialogElement>(null);
 const [step,set]=useState(""),[amount,change]=useState("25000"),[time,tick]=useState(0);
 const valid=/^[1-9]\d{3,7}$/.test(amount)&&Number(amount)<=10000000;
 useEffect(()=>{
   if(step!=="ad")return;
   const timer=setInterval(()=>tick(v=>Math.min(5,v+1)),1000);
   const end=setTimeout(()=>{set("done");clearInterval(timer);},5000);
   return ()=>{clearInterval(timer);clearTimeout(end);};
 },[step]);
 function show(next:string){tick(0);set(next);ref.current?.showModal();}
 return <>
 <div className="actions"><button className="go" onClick={()=>show("choose")}>{t.pledge} →</button>
 <button onClick={()=>show("ad")}>▷ {t.ad}</button></div>
 <dialog ref={ref} aria-label={t.demo} onClose={()=>set("")}>
 <small>ANKARA · DEMO</small>
 {step==="choose"?<>
 <h2>{t.amount}</h2>
 <div className="wrap">{[10000,25000,50000].map(n=><button key={n} aria-pressed={String(n)===amount} onClick={()=>change(String(n))}>{rupiah(n)}</button>)}</div>
 <label>{t.custom}<input inputMode="numeric" value={amount} maxLength={8} onChange={e=>change(e.target.value)}/></label>
 {!valid&&<p role="alert">{t.invalid}</p>}
 <h3>{t.methods}</h3><div className="methods">{["QRIS",t.wallet,t.bank,t.card].map(m=><button key={m} disabled={!valid} onClick={()=>set("done")}>{m}</button>)}</div></>:step==="ad"?<>
 <h2>{t.adtext}</h2><Forest/><progress max="5" value={time}/><button onClick={()=>set("done")}>{t.skip}</button></>:<h2 role="status">{t.thanks}</h2>}
 <p>{t.stop}</p><button onClick={()=>ref.current?.close()}>{t.close}</button>
 </dialog></>;
}
type Note={id:number;name:string;text:string;liked:boolean};
function Wall({t,locale}:{t:Copy;locale:Locale}){
 const [notes,save]=useState<Note[]>([]),[text,type]=useState(""),[anon,hide]=useState(true),[name,alias]=useState(""),[edit,select]=useState(0),[del,ask]=useState(0),[filter,search]=useState(""),[liked,like]=useState(false),[copied,copy]=useState("");
 const seq=useRef(1),box=useRef<HTMLTextAreaElement>(null);
 const lang=["id","en","ja"].indexOf(locale);
 const q=filter.trim().toLowerCase();
 const words=j.words.filter(row=>row.some(v=>v.toLowerCase().includes(q)));
 function reset(){type("");hide(true);alias("");select(0);ask(0);copy("");}
 function insert(v:string){
   const el=box.current!;
   const start=el.selectionStart,end=el.selectionEnd;
   const before=text.slice(0,start);
   const head=v?before+v:start!==end?before:Array.from(typeof Intl.Segmenter==="function"?new Intl.Segmenter().segment(before):Array.from(before,segment=>({segment}))).slice(0,-1).map(s=>s.segment).join("");
   const next=head+text.slice(end);
   if(next.length>280)return;
   type(next);requestAnimationFrame(()=>el.setSelectionRange(head.length,head.length));
 }
 return <section className="card" id="support">
 <h2>{t.prayer} · {notes.length+1}</h2><p>{t.private}</p>
 <details><summary>{t.library} · ꦗꦮ</summary>
 <p>{t.hint}</p>
 <input type="search" aria-label={t.find} placeholder={t.find} value={filter} onChange={e=>search(e.target.value)}/>
 <div className="wrap keys">{[...j.letters,...j.marks,...j.swara,...j.digits].filter(a=>a.some(v=>v.includes(q))).map(([l,v])=><button key={l} onClick={()=>insert(v)}><span lang="jv-Java">{v}</span> {l}</button>)}
 <button onClick={()=>insert("")}>⌫</button><button onClick={()=>insert(" ")}>␣</button></div>
 {words.map(([latin,g,...meaning])=><button className="phrase" key={latin} onClick={()=>insert(g)}><span lang="jv-Java">{g}</span> {latin} · {meaning[lang]}</button>)}
 {!words.length&&<p>{t.none}</p>}
 </details>
 <details><summary>{t.slang}</summary><div className="wrap">{j.phrases.map(r=><button key={r[0]} onClick={()=>insert(r[lang])}>{r[lang]}</button>)}</div></details>
 <form onSubmit={e=>{
  e.preventDefault();
  if(!text.trim()||(!anon&&!name.trim())||(!edit&&notes.length>=20))return;
  const data={name:anon?"":name.trim(),text:text.trim()};
  save(edit?notes.map(n=>n.id===edit?{...n,...data}:n):[{...data,id:seq.current++,liked:false},...notes]);reset();
 }}>
 <label>{t.write}<textarea ref={box} maxLength={280} value={text} onChange={e=>type(e.target.value)}/></label>
 <div className="between"><label><input type="checkbox" checked={anon} onChange={e=>{hide(e.target.checked);alias("");}}/> {t.anonymous}</label><span>{text.length}/280</span></div>
 {!anon&&<label>{t.alias}<input maxLength={32} value={name} onChange={e=>alias(e.target.value)}/></label>}
 {notes.length>=20&&!edit&&<p>{t.limit}</p>}
 <button className="go" disabled={!text.trim()||(!anon&&!name.trim())||(!edit&&notes.length>=20)}>{edit?t.save:t.send}</button>
 {!!edit&&<button type="button" onClick={reset}>{t.cancel}</button>}
 </form>
 <output>{copied}</output>
 {[...notes,{id:0,name:"",text:t.seed,liked}].map(n=><article key={n.id}>
 <b>{n.name||t.who}</b> · {n.id?"Demo":t.sample}
 <p dir="auto">{n.text}</p>
 <div className="wrap">
 <button aria-pressed={n.liked} onClick={()=>n.id?save(notes.map(v=>v.id===n.id?{...v,liked:!v.liked}:v)):like(!liked)}>♡ {t.amen} · {Number(n.liked)}</button>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(n.text);copy(t.copied);}catch{copy(n.text);}}}>{t.copy}</button>
 {!!n.id&&<><button onClick={()=>{ask(0);select(n.id);type(n.text);alias(n.name);hide(!n.name);box.current?.focus();}}>{t.edit}</button>
 <button onClick={()=>ask(n.id)}>{t.delete}</button></>}
 </div>
 {!!del&&del===n.id&&<div role="alert"><p>{t.confirm}</p><button onClick={()=>{save(notes.filter(v=>v.id!==del));if(edit===del)reset();ask(0);copy("");}}>{t.delete}</button><button onClick={()=>ask(0)}>{t.cancel}</button></div>}
 </article>)}
 </section>;
}
export default function Sketch({offline=false}:{offline?:boolean}){
 const {shell}=useMessages();
 const [locale,language]=useState<Locale>("id"),[formal,tone]=useState(false),[dark,theme]=useState<boolean|null>(null),[saved,mark]=useState(false),[share,notice]=useState("");
 const raw=db[locale],t=formal?{...raw,write:raw.writeFormal,thanks:raw.thanksFormal}:raw;
 const {mode:pref}=usePrefs();
 const mode=offline?(dark===null?"sistem":dark?"gelap":"terang"):pref;
 return <main className="sketch" data-mode={mode} lang={locale} onPointerMove={e=>{
 if(e.pointerType!=="mouse"||!matchMedia("(hover: hover) and (pointer: fine)").matches||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 const el=e.currentTarget;el.style.setProperty("--px",e.clientX+"px");el.style.setProperty("--py",e.clientY+"px");
 }}>
 <div className="frame">
 <header className="between"><span className="wrap" style={{alignItems:"center"}}><BackButton label={shell.back}/><b>ANKARA</b></span><div className="wrap">
 <select aria-label="Language" value={locale} onChange={e=>language(e.target.value as Locale)}>{(Object.keys(db) as Locale[]).map(l=><option key={l} value={l}>{db[l].lang}</option>)}</select>
 <select aria-label={t.tone} value={Number(formal)} onChange={e=>tone(e.target.value==="1")}><option value="0">{t.casual}</option><option value="1">{t.formal}</option></select>
 <button aria-label={t.theme} onClick={()=>{const next=!(mode==="gelap"||(mode==="sistem"&&matchMedia("(prefers-color-scheme:dark)").matches));if(offline)theme(next);else setPrefs({mode:next?"gelap":"terang"});}}>{mode==="gelap"?t.day:mode==="terang"?t.night:t.theme}</button></div></header>
 <div className="banner">{t.demo}</div>
 <div className="layout">
 <div className="cover"><Forest/><div><small>{t.place} · {t.art}</small><h1>{t.title}</h1></div></div>
 <aside className="card">
 <small>{t.raised}</small><h2>{rupiah(18400000)}</h2><progress aria-label={t.goal} value={184} max={500}/>
 <p>{t.goal} · {rupiah(50000000)}</p>
 <div className="stats">{[t.gifts,t.news,t.out].map((v,i)=><div key={v}><b>{[264,1,2][i]}</b>{v}</div>)}</div>
 <Support t={t}/>
 <div className="wrap"><button aria-pressed={saved} onClick={()=>mark(!saved)}>{saved?"♥ "+t.saved:"♡ "+t.save}</button>
 <button onClick={async()=>{const msg=t.title+" · "+t.demo+(offline?"":" "+location.origin+location.pathname);try{if(navigator.share)await navigator.share({text:msg});else{await navigator.clipboard.writeText(msg);notice(t.copied);}}catch(e){if((e as Error).name!=="AbortError")notice(msg);}}}>{t.share}</button></div><output>{share}</output>
 </aside>
 <div className="body">
 <section className="card"><small>{t.org}</small><h2>{t.story}</h2><p>{t.body}</p>
 <details><summary>{t.detail}</summary>{[t.parts,t.train,t.left].map((v,i)=><div key={v} className="between">{v}<b>{rupiah([5000000,2400000,11000000][i])}</b></div>)}</details>
 <details><summary>{t.news} · 1</summary><p>{t.update}</p></details></section>
 <Wall t={t} locale={locale}/></div></div>
 {!offline&&<><a href="/donasi">← {t.back}</a><BottomNav/></>}
 </div></main>;
}
