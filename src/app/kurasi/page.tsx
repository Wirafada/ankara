"use client";

import {useState} from "react";
import Link from "next/link";
import {createClient, type SupabaseClient} from "@supabase/supabase-js";
import {areas,type Draft} from "@/lib/curation";
import Space from "../guest/Space";
import Evidence from "./Evidence";
import t from "../../../messages/kurasi.json";
import css from "../guest/space.module.css";

const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
type Board={editor:boolean;current:Draft[];events:Pick<Draft,"region"|"version"|"status"|"reason"|"created_at">[]};
type Session={client:SupabaseClient;token:string};
async function request(token:string,path:string,data?:object){
 const res=await fetch(path,{method:data?"POST":"GET",cache:"no-store",headers:{Authorization:"Bearer "+token,
  "Content-Type":"application/json"},body:data?JSON.stringify(data):undefined});
 if(!res.ok)throw Error(res.status===409?t.conflict:[401,403].includes(res.status)?t.authFail:t.bad);
 return res.json();
}
export default function Desk(){
 const [session,set]=useState<Session>();
 const [board,show]=useState<Board>();
 const [busy,lock]=useState(false);
 const [status,note]=useState("");
 const [region,choose]=useState<string>(areas[0]);
 const current=board?.current.find(e=>e.region===region);
 const version=current?.version??0;
 async function act(form?:HTMLFormElement,action?:string){
  if(busy)return;
  lock(true);note("");
  try{
   let s=session;
   if(!s){
    if(!url||!key||!form)return;
    const data=new FormData(form);
    const auth=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    const result=await auth.auth.signInWithPassword({email:String(data.get("email")),password:String(data.get("password"))});
    form.reset();
    if(!result.data.session)throw Error(t.authFail);
    s={client:auth,token:result.data.session.access_token};
   }else if(form&&action){
    const fd=new FormData(form);
    const memo=String(fd.get("memo")).trim();
    if(memo.length<5)throw Error(t.bad);
    if(board?.editor)await request(s.token,"/api/agent/curate",{region,version,note:memo,period:"2024"});
    else await request(s.token,"/api/approvals",{region,version,action,reason:memo,checked:fd.has("checked")});
    form.reset();note(t.saved);
   }
   const next=await request(s.token,"/api/approvals");
   show(next);set(s);
  }catch(e){
   if(e instanceof Error&&e.message===t.authFail){show(undefined);set(undefined);}
   note(e instanceof Error&&[t.conflict,t.authFail].includes(e.message)?e.message:t.bad);
  }finally{lock(false);}
 }
 return <Space><small>{t.title}</small><h1>{t.title}</h1><p>{t.scope}</p>
 <nav><Link href="/chat">{t.ask}</Link><Link href="/entries">{t.view}</Link></nav>
 <div role="status">{busy?t.busy:status}</div>
 {!url||!key?<section>{t.off}</section>:!session||!board?<section>
 <form onSubmit={e=>{e.preventDefault();void act(e.currentTarget);}}>
 <label>{t.email}<input name="email" type="email" autoComplete="username" required/></label>
 <label>{t.password}<input name="password" type="password" autoComplete="current-password" required/></label>
 <button disabled={busy}>{t.sign}</button></form></section>:<>
 <div className={css.row}><b>{board.editor?t.author:t.reviewer}</b>
 <button disabled={busy} onClick={()=>void act()}>{t.refresh}</button>
 <button disabled={busy} onClick={()=>{void session.client.auth.signOut({scope:"local"});set(undefined);show(undefined);note("");}}>{t.out}</button></div>
 <section><label>{t.region}<select value={region} disabled={busy} onChange={e=>{choose(e.target.value);note("");}}>
 {areas.slice(0,2).map(v=><option key={v}>{v}</option>)}</select></label>
 <p>{t.review}</p>
 {current?<><b>{t.version} {version} · {t[current.status]}</b>
 <Evidence rejected={current.status==="rejected"} r={current.report} approved={current.status==="approved"}/><p>{current.note}</p></>:<p>{t.empty}</p>}
 {(board.editor||current?.status==="pending")&&<form key={region+version} onSubmit={e=>{
 e.preventDefault();const btn=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;
 if(btn)void act(e.currentTarget,btn.value);
 }}>
 <label>{board.editor?t.note:t.reason}<textarea name="memo" required minLength={5} maxLength={280} defaultValue={board.editor?current?.note:""}/></label>
 {board.editor?<button disabled={busy} value="submit">{t.submit}</button>:<>
 <label><input type="checkbox" name="checked" required/> {t.check}</label>
 <button disabled={busy} value="approved">{t.approve}</button><button disabled={busy} value="rejected">{t.reject}</button></>}
 </form>}</section>
 <section><h2>{t.log}</h2>{board.events.filter(e=>e.region===region).map(e=>
 <p key={e.version+e.status}>{t.version} {e.version} · {t[e.status]} · {e.created_at?.slice(0,10)} {e.reason}</p>)}</section>
 </>}
 </Space>;
}
