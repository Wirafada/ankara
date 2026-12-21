"use client";
import Link from "next/link";
import {useEffect} from "react";
import {slugs,record,update,useGuest,type Slug} from "../../guest/session";
import {useMessages} from "../../ui/locale";
import {track} from "../../ui/history";
import LikeButton from "../../ui/LikeButton";
import Space from "../../guest/Space";
import air from "../../../../docs/validasi/iku.json";
import panel from "../../../../docs/validasi/panel.json";

const urls=["https://www.bps.go.id/id/publication/2025/11/28/5533ef5bf73b9dd7bc5475ee/statistik-lingkungan-hidup-indonesia-2025.html",air.source,panel.sources["kualitas air"]];
export default function Reader({slug}:{slug:Slug}) {
  const g = useMessages().guest;
  const {state,ready}=useGuest();
  const index=slugs.indexOf(slug), n=g.notes[index];
  const saved=state.saved.includes(slug);
  useEffect(()=>{ if(ready) record("read",{article:slug}); },[ready,slug]);
  useEffect(()=>{ void track("view",{ref:"entry:"+slug,title:n.title,url:"/entries/"+slug,meta:{type:"entry",place:n.place}}); },[slug,n.title,n.place]);
  return <Space>
    <Link href="/entries">← {g.back}</Link>
    <article>
      <small>{n.place}</small><h1>{n.title}</h1>
      <p>{n.body}</p><p>{n.context}</p>
      <footer>
        <a href={urls[index]} target="_blank" rel="noopener noreferrer"
          onClick={()=>record("source",{article:slug})}>{n.credit} ↗</a>
        <button aria-pressed={saved} onClick={()=>update({
          saved:saved ? state.saved.filter(x=>x!==slug) : [...state.saved,slug]
        },{kind:saved?"unbookmark":"bookmark",article:slug})}>{saved?g.unsave:g.save}</button>
        <LikeButton entry={{ref:"entry:"+slug,title:n.title,url:"/entries/"+slug,meta:{type:"entry"}}}/>
      </footer>
    </article>
  </Space>;
}
