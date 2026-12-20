"use client";
import Published from "./Published";
import Link from "next/link";
import Space from "../guest/Space";
import {slugs,useGuest} from "../guest/session";
import {useMessages} from "../ui/locale";

export default function Library() {
  const {state} = useGuest();
  const g = useMessages().guest;
  return <Space>
    <small data-reveal>{g.topics}</small><h1>{g.library}</h1>
    <p>{g.lead}</p>
    <Link href="/profil">{state.recording ? g.on : g.off} →</Link>
    <Published/>
    {g.notes.map((n,i)=><article key={slugs[i]}>
      <small>{n.place} {state.saved.includes(slugs[i]) && "· "+g.saved}</small>
      <h2>{n.title}</h2>
      <p>{n.body}</p>
      <Link href={"/entries/"+slugs[i]}>{g.open} →</Link>
    </article>)}
  </Space>;
}
