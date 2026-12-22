"use client";
import {track} from "../ui/history";
import {useEffect,useState} from "react";
import Image from "next/image";
import Menu from "../guest/Menu";
import {usePrefs} from "../ui/prefs";
import "../../../public/aset/tema/theme.css";
import page from "../atlas/atlas.module.css";
import {update,useGuest,record,type Draft} from "../guest/session";
import {useMessages} from "../ui/locale";
import w from "../atlas/read.module.css";
import {AlignLeft,Download,Eye,Heading,ImagePlus,PenLine,Save,ShieldCheck,Sparkles,Trash2,WandSparkles} from "lucide-react";
import {useT} from "../ui/locale";

const blank:Draft={title:"",body:"",genre:0,image:"",credit:"",alt:""};
async function resize(file:File) {
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5242880) throw Error();
  const bmp=await createImageBitmap(file);
  try {
    if(bmp.width*bmp.height>16000000) throw Error();
    const canvas=document.createElement("canvas");
    const ratio=Math.min(1,1200/Math.max(bmp.width,bmp.height));
    canvas.width=Math.max(1,Math.round(bmp.width*ratio));
    canvas.height=Math.max(1,Math.round(bmp.height*ratio));
    const ctx=canvas.getContext("2d")!;
    ctx.fillStyle="white";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bmp,0,0,canvas.width,canvas.height);
    const result=canvas.toDataURL("image/jpeg",.82);
    if(result.length>1500000) throw Error();
    return result;
  } finally { bmp.close(); }
}

function Editor() {
  const g = useMessages().guest;
  const at = useT("atlas");
  const {state}=useGuest();
  const [d,set]=useState(state.draft??blank);
  const [preview,toggle]=useState(false);
  const [busy,wait]=useState(false);
  const [status,note]=useState("");
  const dirty=JSON.stringify(d)!==JSON.stringify(state.draft??blank);
  useEffect(()=>{
    function warn(e:BeforeUnloadEvent){e.preventDefault();}
    if(dirty) window.addEventListener("beforeunload",warn);
    return ()=>window.removeEventListener("beforeunload",warn);
  },[dirty]);
  function change(patch:Partial<Draft>) {
    set(prev=>({...prev,...patch}));
    note("");
  }
  const words=d.body.trim()?d.body.trim().split(/\s+/).length:0;
  const long=d.body.split(/(?<=[.!?])\s+/).filter(x=>x.split(/\s+/).length>35).length;
  const bareNums=(d.body.match(/\d[\d.,]*\s?(%|persen|ha|ton|jiwa|kasus|titik)/gi)??[]).length;
  return <div className={w.write}>
    <section className={w.sheet} aria-label={g.write}>
      <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
                <label className={w.field} style={{marginLeft:"auto"}}><span className="sr-only" style={{position:"absolute",width:1,height:1,overflow:"hidden"}}>{g.format}</span>
          <select aria-label={g.format} value={d.genre} onChange={e=>change({genre:Number(e.target.value)})}>{g.genres.map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>
      </div>
      {!d.image ? (!preview && <label className={w.coverDrop}><ImagePlus size={28} aria-hidden="true"/>{at("write.cover")}<small style={{fontWeight:400}}>{at("write.coverHint")}</small>
        <input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" aria-label={g.image} onChange={async e=>{
          const file=e.target.files?.[0]; e.target.value=""; if(!file)return; wait(true);
          try{change({image:await resize(file),credit:"",alt:""});}catch{note(g.bad);}finally{wait(false);}
        }}/></label>) : <div className={w.coverImg}><Image unoptimized width={1200} height={600} alt={d.alt} src={d.image}/></div>}
      {d.image && !preview && <div style={{display:"grid",gridTemplateColumns:"1fr 1fr auto",gap:8,alignItems:"end"}}>
        <label className={w.field}>{g.alt}<input maxLength={160} value={d.alt} onChange={e=>change({alt:e.target.value})}/></label>
        <label className={w.field}>{g.credit}<input maxLength={240} value={d.credit} onChange={e=>change({credit:e.target.value})}/></label>
        <button className={`${w.btn} ${w.btnGhost}`} disabled={busy} onClick={()=>change({image:"",alt:"",credit:""})}>{g.deleteImage}</button></div>}
      {d.image && preview && <small className={w.engine}>{d.credit}</small>}
      {preview ? <><small>{g.genres[d.genre]} · {state.alias || g.anon}</small><h1 className={w.titleIn}>{d.title||at("write.untitled")}</h1><div className={w.prose}>{d.body.split(/\n{2,}/).map((p,i)=><p key={i}>{p}</p>)}</div></>
       : <><input className={w.titleIn} aria-label={g.title} maxLength={140} placeholder={at("write.titlePh")} value={d.title} onChange={e=>change({title:e.target.value})}/>
          <textarea className={w.bodyIn} aria-label={g.body} maxLength={20000} placeholder={at("write.bodyPh")} value={d.body} onChange={e=>change({body:e.target.value})}/></>}
      <div className={w.stats}><span>{at("write.words",{n:words})}</span><span>{at("write.minutes",{n:Math.max(1,Math.round(words/200))})}</span><span role="status">{status || (dirty?g.pending:"")}</span></div>
      <div className={w.bar}>
        <button className={`${w.btn} ${w.btnGhost}`} disabled={busy} onClick={()=>toggle(!preview)}>{preview?<><PenLine size={16} aria-hidden="true"/>{g.edit}</>:<><Eye size={16} aria-hidden="true"/>{g.preview}</>}</button>
        <button className={w.btn} disabled={busy||!dirty} onClick={()=>{
          if(update({draft:d},{kind:"draft"})){note(g.success);void track("contribution",{ref:"draft:"+(d.title.trim()||"tanpa-judul"),title:d.title.trim()||g.write,url:"/tulis",meta:{type:"draft"}});}
        }}><Save size={16} aria-hidden="true"/>{g.saveDraft}</button>
        <button className={`${w.btn} ${w.btnGhost}`} disabled={busy} onClick={()=>{
          const link=document.createElement("a");
          link.download="ankara-draft.json";
          link.href=URL.createObjectURL(new Blob([JSON.stringify({...d,genre:g.genres[d.genre],author:state.alias})],{type:"application/json"}));
          link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);record("download");
        }}><Download size={16} aria-hidden="true"/>{g.export}</button>
        <button className={`${w.btn} ${w.btnGhost}`} disabled={busy} onClick={()=>{
          if(confirm(g.deleteConfirm)&&update({draft:undefined},{kind:"discard"})){change(blank);toggle(false);}
        }}><Trash2 size={16} aria-hidden="true"/>{g.deleteDraft}</button>
      </div>
    </section>
    <Helper title={d.title} body={d.body} long={long} bareNums={bareNums} apply={(patch)=>change(patch)}/>
  </div>;
}

/** Asisten tulis: saran dari Gemini (/api/tulis), tidak pernah menimpa tulisan tanpa klik "Terapkan". */
function Helper({title,body,long,bareNums,apply}:{title:string;body:string;long:number;bareNums:number;apply:(p:Partial<Draft>)=>void}){
  const at=useT("atlas");
  const [busy,setBusy]=useState("");
  const [out,setOut]=useState<{action:string;text:string|null;engine:string}|null>(null);
  const actions:[string,typeof Heading][]=[["judul",Heading],["rapikan",WandSparkles],["ringkas",AlignLeft],["klaim",ShieldCheck]];
  async function ask(action:string){
    setBusy(action);setOut(null);
    try{const res=await fetch("/api/tulis",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action,title,body:body.slice(0,20000)})});
      const j=await res.json();setOut({action,text:j.text??null,engine:j.engine??"local"});}
    catch{setOut({action,text:null,engine:"error"});}finally{setBusy("");}
  }
  return <aside className={w.helper} aria-label={at("write.helper")}>
    <div className={w.orb} style={{width:44,height:44}} aria-hidden="true"/>
    <h2>{at("write.helper")}</h2><p className={w.engine} style={{textTransform:"none",letterSpacing:0,fontWeight:400}}>{at("write.helperLead")}</p>
    <div className={w.helperBtns}>{actions.map(([k,Icon])=><button key={k} disabled={!body.trim()||!!busy} onClick={()=>ask(k)}><Icon size={18} aria-hidden="true"/>{busy===k?at("write.working"):at("write.a_"+k)}</button>)}</div>
    {!body.trim()&&<small className={w.engine} style={{textTransform:"none",letterSpacing:0}}>{at("write.needBody")}</small>}
    {(long>0||bareNums>0)&&<div style={{display:"grid",gap:6}}>
      {long>0&&<p className={w.flag}>{at("write.longFlag",{n:long})}</p>}
      {bareNums>0&&<p className={w.flag}>{at("write.numFlag",{n:bareNums})}</p>}</div>}
    {out&&<div style={{display:"grid",gap:8}}>
      <span className={w.engine}><Sparkles size={13} aria-hidden="true"/>{out.engine==="ai"?at("write.byAi"):at("write.noAi")}</span>
      {out.text&&<div className={w.helperOut}>{out.text}</div>}
      {out.text&&<div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        <button className={`${w.btn} ${w.btnGhost}`} onClick={()=>navigator.clipboard?.writeText(out.text!)}>{at("write.copy")}</button>
        {out.action==="rapikan"&&<button className={w.btn} onClick={()=>apply({body:out.text!})}>{at("write.apply")}</button>}
        {out.action==="judul"&&<button className={w.btn} onClick={()=>apply({title:out.text!.split("\n")[0].replace(/^[-*\d.\s]+/,"").slice(0,140)})}>{at("write.useFirst")}</button>}
      </div>}
    </div>}
    <p className={w.note}>{at("write.reviewNote")}</p>
  </aside>;
}

export default function Write(){
  const g = useMessages().guest;
  const at = useT("atlas");
  const {ready}=useGuest();
  const {mode}=usePrefs();
  return <main className={page.page} data-mode={mode}><Menu/>
    <span className={page.tag}>{at("write.tag")}</span><h1>{g.write}</h1><p className={page.muted} style={{maxWidth:"62ch",marginTop:6}}>{g.draftInfo}</p>
    {ready?<Editor/>:<p>{g.loading}</p>}</main>;
}
