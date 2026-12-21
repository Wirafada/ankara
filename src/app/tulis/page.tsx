"use client";
import {track} from "../ui/history";
import {useEffect,useState} from "react";
import Image from "next/image";
import Space from "../guest/Space";
import {update,useGuest,record,type Draft} from "../guest/session";
import {useMessages} from "../ui/locale";
import css from "../guest/space.module.css";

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
  return <>
    <h1>{g.write}</h1><p>{g.draftInfo}</p>
    <section>
      {!preview && <>
        <label>{g.format}<select value={d.genre} onChange={e=>change({genre:Number(e.target.value)})}>
          {g.genres.map((v,i)=><option key={v} value={i}>{v}</option>)}
        </select></label>
        <label>{g.title}<input maxLength={140} value={d.title} onChange={e=>change({title:e.target.value})}/></label>
        <label>{g.body}<textarea maxLength={20000} value={d.body} onChange={e=>change({body:e.target.value})}/></label>
        <label>{g.image}<input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{
          const file=e.target.files?.[0];
          e.target.value="";
          if(!file)return;
          wait(true);
          try{change({image:await resize(file),credit:"",alt:""});}catch{note(g.bad);}finally{wait(false);}
        }}/></label>
      </>}
      {preview && <><small>{g.genres[d.genre]} · {state.alias || g.anon}</small><h2>{d.title}</h2></>}
      {d.image && <>
        <Image unoptimized width={800} height={480} alt={d.alt} src={d.image}/>
        {preview ? <p>{d.credit}</p> : <>
          <label>{g.alt}<input maxLength={160} value={d.alt} onChange={e=>change({alt:e.target.value})}/></label>
          <label>{g.credit}<input maxLength={240} value={d.credit} onChange={e=>change({credit:e.target.value})}/></label>
          <button disabled={busy} onClick={()=>change({image:"",alt:"",credit:""})}>{g.deleteImage}</button>
        </>}
      </>}
      {preview && <p className={css.prose}>{d.body}</p>}
      <p role="status">{status || (dirty?g.pending:"")}</p>
      <footer>
        <button disabled={busy} onClick={()=>toggle(!preview)}>{preview?g.edit:g.preview}</button>
        <button className={css.primary} disabled={busy||!dirty} onClick={()=>{
          if(update({draft:d},{kind:"draft"})){note(g.success);void track("contribution",{ref:"draft:"+(d.title.trim()||"tanpa-judul"),title:d.title.trim()||g.write,url:"/tulis",meta:{type:"draft"}});}
        }}>{g.saveDraft}</button>
        <button disabled={busy} onClick={()=>{
          const link=document.createElement("a");
          link.download="ankara-draft.json";
          link.href=URL.createObjectURL(new Blob([JSON.stringify({...d,genre:g.genres[d.genre],author:state.alias})],{type:"application/json"}));
          link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);record("download");
        }}>{g.export}</button>
        <button disabled={busy} onClick={()=>{
          if(confirm(g.deleteConfirm)&&update({draft:undefined},{kind:"discard"})){change(blank);toggle(false);}
        }}>{g.deleteDraft}</button>
      </footer>
    </section>
  </>;
}

export default function Write(){
  const g = useMessages().guest;
  const {ready}=useGuest();
  return <Space>{ready?<Editor/>:g.loading}</Space>;
}
