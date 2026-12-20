"use client";
import Link from "next/link";
import {useState} from "react";
import {endSession,slugs,update,useGuest} from "../guest/session";
import {localeNames,locales,setLocale,useLocale,useMessages,type Locale} from "../ui/locale";
import {accounts,accountsEnabled,displayName,useAccount} from "../ui/account";
import pf from "./profil.module.css";
import Space from "../guest/Space";
import css from "../guest/space.module.css";

export default function Profile() {
  const {state:s} = useGuest();
  const m = useMessages(), g = m.guest, a = m.account;
  const locale = useLocale();
  const {user} = useAccount();
  const name = user ? displayName(user) : s.alias.trim() || g.name;
  const [filter,filterBy] = useState("all");
  const items = s.events.map((item,index)=>({item,index})).filter(({item})=>
    filter==="all" || (filter==="books" && item.kind==="read"));
  return <Space>
    <div className={pf.hero} data-reveal>
      <span className={pf.avatar} aria-hidden="true">{name.trim().charAt(0).toUpperCase() || "A"}</span>
      <div><small>{user ? a.card : g.profile}</small><h1>{name}</h1>
        {user && <p>{a.signedIn} {user.email}</p>}</div>
    </div>
    <section className={pf.card}>
      <h2>{a.card}</h2>
      {user ? <>
        <dl className={pf.facts}>
          <div><dt>{a.role}</dt><dd>{a.reader}</dd></div>
          {user.created_at && <div><dt>{a.since}</dt><dd>{new Date(user.created_at).toLocaleDateString(locale==="en"?"en-GB":"id-ID")}</dd></div>}
        </dl>
        <button onClick={()=>void accounts()?.auth.signOut()}>{a.signOut}</button>
      </> : <>
        <p>{accountsEnabled ? a.guestCard : a.off}</p>
        {accountsEnabled && <div className={css.row}>
          <Link className={pf.primary} href="/auth/login">{a.submitLogin}</Link>
          <Link href="/auth/signup">{a.signup} →</Link>
        </div>}
      </>}
    </section>
    <section className={pf.card}>
      <h2>{a.prefs}</h2>
      <label>{a.language}<select value={locale} onChange={e=>setLocale(e.target.value as Locale)}>
        {locales.map(l=><option key={l} value={l}>{localeNames[l]}</option>)}</select></label>
      <label>{a.theme}<select value={s.theme} onChange={e=>update({theme:e.target.value as typeof s.theme})}>
        {Object.entries(m.regional.modes).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    </section>
    <p>{g.privacy}</p>
    <section>
      <label>{g.alias}<input autoComplete="off" maxLength={36} value={s.alias}
        onChange={e=>update({alias:e.target.value})}/></label>
      <label><input type="checkbox" checked={s.recording}
        onChange={e=>update({recording:e.target.checked})}/> {g.record}</label>
      <p>{s.recording ? g.on : g.off} · {g.description} {g.limit}</p>
    </section>
    <section>
      <h2>{g.history}</h2>
      <nav aria-label={g.filter}>{(["all","books","saved"] as const).map(k=>
        <button key={k} aria-pressed={filter===k} onClick={()=>filterBy(k)}>{g[k]}</button>)}</nav>
      {filter==="saved" ? <ul>
        {!s.saved.length && <li>{g.empty}</li>}
        {s.saved.map(id=><li className={css.row} key={id}>
          <Link href={"/entries/"+id}>{g.notes[slugs.indexOf(id)].title}</Link>
          <button onClick={()=>update({saved:s.saved.filter(x=>x!==id)},{kind:"unbookmark",article:id})}>{g.unsave}</button>
        </li>)}</ul> : <>
        {!items.length && <p>{g.empty}</p>}
        <ol>{items.map(({item,index})=><li className={css.row} key={item.at+"-"+index}>
          <div>{g.actions[item.kind]} {item.region}
            {item.article && <div><Link href={"/entries/"+item.article}>
              {g.notes[slugs.indexOf(item.article)].title}</Link></div>}
            <div><time>{new Date(item.at).toLocaleString(locale==="en"?"en-GB":"id-ID")}</time></div>
          </div>
          <button onClick={()=>update({events:s.events.filter((_,i)=>i!==index)})}>{g.remove}</button>
        </li>)}</ol>
        <button disabled={!s.events.length} onClick={()=>{if(confirm(g.confirm))update({events:[]});}}>{g.clear}</button>
      </>}
    </section>
    <footer><button onClick={()=>{if(confirm(g.reset))endSession();}}>{g.end}</button></footer>
  </Space>;
}
