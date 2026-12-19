"use client";
import Link from "next/link";
import {useState} from "react";
import {endSession,g,slugs,update,useGuest} from "../guest/session";
import Space from "../guest/Space";
import css from "../guest/space.module.css";

export default function Profile() {
  const {state:s} = useGuest();
  const [filter,filterBy] = useState("all");
  const items = s.events.map((item,index)=>({item,index})).filter(({item})=>
    filter==="all" || (filter==="books" && item.kind==="read"));
  return <Space>
    <small>{g.profile}</small><h1>{s.alias.trim() || g.name}</h1>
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
            <div><time>{new Date(item.at).toLocaleString("id-ID")}</time></div>
          </div>
          <button onClick={()=>update({events:s.events.filter((_,i)=>i!==index)})}>{g.remove}</button>
        </li>)}</ol>
        <button disabled={!s.events.length} onClick={()=>{if(confirm(g.confirm))update({events:[]});}}>{g.clear}</button>
      </>}
    </section>
    <footer><button onClick={()=>{if(confirm(g.reset))endSession();}}>{g.end}</button></footer>
  </Space>;
}
