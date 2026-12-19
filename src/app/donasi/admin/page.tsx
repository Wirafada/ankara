"use client";
import {createClient} from "@supabase/supabase-js";
import {useState} from "react";
import Link from "next/link";
import messages from "../../../../messages/id.json";
import Space from "../../guest/Space";
import css from "../../guest/space.module.css";
import {type Review,regions,money} from "../ledger";

const f=messages.fund;
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
function client(){
  if(!url||!anon)throw Error();
  return createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
}
type Session={client:ReturnType<typeof client>;token:string;admin:boolean;rows:Review[]};

async function request(token:string,action:string,body=new FormData()){
  body.set("action",action);
  const r=await fetch("/api/dana",{method:"POST",headers:{Authorization:"Bearer "+token},body,cache:"no-store"});
  if(!r.ok)throw Error();
  return r;
}
export default function Staff(){
  const [session,set]=useState<Session>();
  const [busy,lock]=useState(false);
  const [status,note]=useState("");
  async function submit(form:HTMLFormElement,action:string){
    if(busy)return;
    lock(true);note("");
    const body=new FormData(form);
    try{
      if(!session){
        const auth=client();
        const {data,error}=await auth.auth.signInWithPassword({email:String(body.get("email")),password:String(body.get("password"))});
        form.reset();
        if(error||!data.session)throw Error();
        const token=data.session.access_token;
        const dataSet=await (await request(token,"list")).json();
        set({client:auth,token,...dataSet});
      }else{
        await request(session.token,action,body);
        form.reset();note(f.done);
        const dataSet=await (await request(session.token,"list")).json();
        set({...session,...dataSet});
      }
    }catch{note(session?f.error:f.noAccess);}
    finally{lock(false);}
  }
  async function download(id:string){
    if(!session||busy)return;
    lock(true);
    try{
      const body=new FormData();body.set("id",id);
      const response=await request(session.token,"proof",body);
      const a=document.createElement("a");
      a.href=URL.createObjectURL(await response.blob());
      a.download=id+(session.rows.find(r=>r.id===id)?.media==="video/mp4"?".mp4":".jpg");
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);note(f.downloaded);
    }catch{note(f.error);}finally{lock(false);}
  }
  return <Space>
    <Link href="/donasi">← {f.back}</Link><h1>{f.admin}</h1>
    <p>{f.restricted} {f.authNotice}</p>
    <p role="status">{busy?f.loading:status}</p>
    {!session ? <section>
      {!url||!anon?<p>{f.noAccess}</p>:<form onSubmit={e=>{e.preventDefault();void submit(e.currentTarget,"login");}}>
        <label>{f.email}<input name="email" type="email" autoComplete="username" required/></label>
        <label>{f.password}<input name="password" type="password" autoComplete="current-password" required/></label>
        <button disabled={busy}>{f.login}</button>
      </form>}
    </section>:<>
      <footer><b>{session.admin?f.operator:f.reviewer}</b><button disabled={busy} onClick={()=>{
        void session.client.auth.signOut({scope:"local"});set(undefined);note("");
      }}>{f.signout}</button></footer>
      {session.admin&&<section><h2>{f.upload}</h2><p>{f.private}</p>
        <form onSubmit={e=>{e.preventDefault();void submit(e.currentTarget,"submit");}}>
          <label>{f.area}<select name="region">{regions.map(r=><option key={r}>{r}</option>)}</select></label>
          <label>{f.category}<select name="category">{f.classes.map((k,i)=><option key={k} value={i}>{k}</option>)}</select></label>
          <label>{f.date}<input required type="date" name="occurred"/></label>
          <label>{f.amount}<input required type="number" min="1" max="1000000000" step="1" name="amount"/></label>
          <label>{f.ref}<input required minLength={4} maxLength={64} name="reference" placeholder={f.help}/></label>
          <label>{f.notes}<textarea required minLength={8} maxLength={320} name="description"/></label>
          <label>{f.proof}<input required type="file" accept="image/jpeg,video/mp4" name="proof"
            onChange={e=>e.target.setCustomValidity((e.target.files?.[0]?.size??0)>3145728?f.proof:"")}/></label>
          <button disabled={busy} className={css.primary}>{f.upload}</button>
        </form>
      </section>}
      <section><h2>{f.review}</h2><p>{f.aiNote}</p>
        {!session.rows.length&&<p>{f.none}</p>}
        {session.rows.map(r=><article key={r.id}>
          <small>{r.region} · {r.occurred} · {r.reference}</small>
          <h2>{f.classes[r.category]} · {money.format(r.amount)}</h2>
          <p>{r.description}</p><p>{r.suggestion===null?f.manual:f.ai+" · "+f.checks[r.suggestion]}</p>
          {!session.admin&&<>
            <p>{f.proofHint}</p>
            <button disabled={busy} onClick={()=>void download(r.id)}>{f.download}</button>
            <form onSubmit={e=>{
              e.preventDefault();
              const button=(e.nativeEvent as SubmitEvent).submitter;
              if(button instanceof HTMLButtonElement)void submit(e.currentTarget,button.value);
            }}>
              <input type="hidden" name="id" value={r.id}/>
              <label>{f.reason}<input name="reason" minLength={5} maxLength={300} required/></label>
              <label><input name="checked" type="checkbox" required/> {f.confirm}</label>
              <footer>
                <button disabled={busy} value="rejected">{f.reject}</button>
                <button disabled={busy} value="approved">{f.approve}</button>
              </footer>
            </form>
          </>}
        </article>)}
      </section>
    </>}
  </Space>;
}
