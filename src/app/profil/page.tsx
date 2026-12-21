"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { BookOpen, Camera, KeyRound, Heart, MapPin, MessageCircleQuestion, PenLine, Search, Settings, Trash2, X } from "lucide-react";
import Space from "../guest/Space";
import { endSession, update, useGuest } from "../guest/session";
import { dateLocale, useLocale, useMessages } from "../ui/locale";
import { accounts, accountsEnabled, displayName, useAccount } from "../ui/account";
import { kinds, removeAvatar, saveAvatar, toggleLike, useAvatar, useHistory, type Item, type Kind } from "../ui/history";
import { setPrefs, usePrefs } from "../ui/prefs";
import { ANKARA_AKSARA } from "../ui/aksara";
import pf from "./profil.module.css";

const tabIcon = { view: BookOpen, like: Heart, ask: MessageCircleQuestion, contribution: PenLine } as const;
const day = 86400000;

function bucket(at: number): "today" | "yesterday" | "week" | "month" | "older" {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const t0 = start.getTime();
  if (at >= t0) return "today";
  if (at >= t0 - day) return "yesterday";
  if (at >= t0 - 7 * day) return "week";
  if (at >= t0 - 30 * day) return "month";
  return "older";
}

function Avatar() {
  const me = useMessages().me;
  const url = useAvatar();
  const { user } = useAccount();
  const { state } = useGuest();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const name = user ? displayName(user) : state.alias.trim() || me.guestName;
  async function pick(file?: File) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024 || !file.type.startsWith("image/")) { setMsg(me.photoError); return; }
    setBusy(true); setMsg(me.photoBusy);
    try { await saveAvatar(file); setMsg(me.photoDone); } catch { setMsg(me.photoError); }
    setBusy(false);
  }
  return <div className={pf.avatarBox}>
    <button type="button" className={pf.avatar} onClick={() => input.current?.click()} disabled={busy}
      aria-label={url ? me.photo : me.photoAdd} title={url ? me.photo : me.photoAdd}>
      {url ? <img src={url} alt="" width={112} height={112}/> : <span aria-hidden="true">{name.trim().charAt(0).toUpperCase() || "A"}</span>}
      <i aria-hidden="true"><Camera size={18}/></i>
    </button>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { void pick(e.target.files?.[0]); e.target.value = ""; }}/>
    {url && <button type="button" className={pf.link} disabled={busy} onClick={() => void removeAvatar()}>{me.photoRemove}</button>}
    <small role="status" className={pf.status}>{msg}</small>
  </div>;
}

function Row({ item, kind, onRemove }: { item: Item; kind: Kind; onRemove: () => void }) {
  const me = useMessages().me;
  const locale = useLocale();
  const type = String(item.meta?.type ?? (item.ref.startsWith("region:") ? "region" : kind === "ask" ? "ask" : "entry"));
  const Icon = type === "region" ? MapPin : kind === "ask" ? MessageCircleQuestion : kind === "contribution" ? PenLine : kind === "like" ? Heart : BookOpen;
  const when = new Date(item.at).toLocaleString(dateLocale(locale), { dateStyle: "medium", timeStyle: "short" });
  const href = kind === "ask" ? "/chat?q=" + encodeURIComponent(item.title) : item.url ?? undefined;
  return <li className={pf.item}>
    <span className={pf.icon} aria-hidden="true"><Icon size={18}/></span>
    <div>
      {href ? <Link href={href}>{item.title}</Link> : <b>{item.title}</b>}
      <small>{me.types[type as keyof typeof me.types] ?? ""}{me.types[type as keyof typeof me.types] ? " · " : ""}<time dateTime={new Date(item.at).toISOString()}>{when}</time></small>
    </div>
    {kind === "ask" && <Link className={pf.link} href={href!}>{me.askAgain}</Link>}
    <button type="button" className={pf.remove} onClick={onRemove}
      aria-label={(kind === "like" ? me.unlike : me.remove) + ": " + item.title} title={kind === "like" ? me.unlike : me.remove}>
      {kind === "like" ? <Heart size={18} fill="currentColor"/> : <X size={18}/>}
    </button>
  </li>;
}

function Tab({ kind }: { kind: Kind }) {
  const me = useMessages().me;
  const prefs = usePrefs();
  const h = useHistory(kind);
  const [q, setQ] = useState("");
  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const seen = new Set<string>();
    return h.items.filter(i => {
      if (needle && !i.title.toLowerCase().includes(needle)) return false;
      if (kind === "view") { if (seen.has(i.ref)) return false; seen.add(i.ref); }
      return true;
    });
  }, [h.items, q, kind]);
  const groups = useMemo(() => {
    const out = new Map<ReturnType<typeof bucket>, Item[]>();
    for (const i of items) { const b = bucket(i.at); out.set(b, [...(out.get(b) ?? []), i]); }
    return [...out.entries()];
  }, [items]);
  const remove = (i: Item) => kind === "like"
    ? void toggleLike({ ref: i.ref, title: i.title }, true)
    : void h.remove(i.id);

  return <div className={pf.panel}>
    <div className={pf.tools}>
      <label className={pf.search}><Search size={16} aria-hidden="true"/>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={me.search} aria-label={me.search}/>
      </label>
      {(kind === "view" || kind === "ask") && <button type="button" className={pf.pill} aria-pressed={!prefs.history}
        onClick={() => setPrefs({ history: !prefs.history })}>{prefs.history ? me.pause : me.resume}</button>}
      <button type="button" className={pf.pill} disabled={!h.items.length}
        onClick={() => { if (confirm(me.clearConfirm)) void h.clear(); }}><Trash2 size={16} aria-hidden="true"/>{me.clear}</button>
    </div>
    {(kind === "view" || kind === "ask") && !prefs.history && <p className={pf.paused} role="status">{me.paused}</p>}
    <p className={pf.note}>{h.remote ? me.remoteNote : me.guestNote}</p>
    {h.loading ? <p className={pf.note}>{me.loading}</p>
      : !items.length ? <p className={pf.empty}>{me.empty[kind]}</p>
      : groups.map(([g, list]) => <section key={g} aria-label={me.groups[g]}>
        <h3 className={pf.group}>{me.groups[g]}</h3>
        <ul className={pf.list}>{list.map(i => <Row key={String(i.id)} item={i} kind={kind} onRemove={() => remove(i)}/>)}</ul>
      </section>)}
  </div>;
}

export default function Profile() {
  const m = useMessages(), me = m.me;
  const locale = useLocale();
  const { user } = useAccount();
  const { state: s } = useGuest();
  const [tab, setTab] = useState<Kind>("view");
  const [name, setName] = useState<string | null>(null);
  const [saved, setSaved] = useState("");
  const current = user ? displayName(user) : s.alias.trim() || me.guestName;
  const value = name ?? (user ? String(user.user_metadata?.display_name ?? "") : s.alias);

  async function saveName() {
    const v = value.trim().slice(0, 36);
    if (user) {
      const sb = accounts();
      await sb?.auth.updateUser({ data: { display_name: v } });
      await sb?.from("profiles").update({ display_name: v }).eq("id", user.id);
    } else update({ alias: v });
    setName(null); setSaved(me.nameDone);
  }

  return <Space>
    <div className={pf.wrap}>
      <header className={pf.hero} data-reveal>
        <Avatar/>
        <div className={pf.who}>
          <small>{me.eyebrow} <span className="aksara" lang="jv" aria-hidden="true">· {ANKARA_AKSARA}</span></small>
          <h1 data-no-dwi>{current}</h1>
          {user ? <p>{me.email.replace("{email}", user.email ?? "")}
            {user.created_at && <> · {me.since.replace("{date}", new Date(user.created_at).toLocaleDateString(dateLocale(locale), { month: "long", year: "numeric" }))}</>}</p>
            : null}
          <form className={pf.name} onSubmit={e => { e.preventDefault(); void saveName(); }}>
            <label>{me.name}<input value={value} maxLength={36} autoComplete="nickname" onChange={e => { setName(e.target.value); setSaved(""); }}/></label>
            <button type="submit" className={pf.pill} disabled={name === null}>{me.nameSave}</button>
            <small role="status">{saved}</small>
          </form>
          <div className={pf.actions}>
            <Link href="/pengaturan" className={pf.pill}><Settings size={16} aria-hidden="true"/>{me.settings}</Link>
            {user ? <>
              <Link href="/auth/reset" className={pf.pill}><KeyRound size={16} aria-hidden="true"/>{m.auth.change}</Link>
              <button type="button" className={pf.pill} onClick={() => void accounts()?.auth.signOut()}>{me.signOut}</button>
            </>
              : accountsEnabled && <>
                <Link href="/auth/login" className={`${pf.pill} ${pf.primary}`}>{me.signIn}</Link>
                <Link href="/auth/signup" className={pf.pill}>{me.signUp}</Link>
              </>}
          </div>
        </div>
      </header>

      <div role="tablist" aria-label={me.eyebrow} className={pf.tabs}>
        {kinds.map(k => {
          const Icon = tabIcon[k];
          return <button key={k} role="tab" id={"tab-" + k} aria-selected={tab === k} aria-controls={"panel-" + k}
            type="button" onClick={() => setTab(k)}><Icon size={17} aria-hidden="true"/>{me.tabs[k]}</button>;
        })}
      </div>
      <div role="tabpanel" id={"panel-" + tab} aria-labelledby={"tab-" + tab}>
        <Tab key={tab} kind={tab}/>
      </div>

      {!user && <footer className={pf.foot}>
        <button type="button" className={pf.link} onClick={() => { if (confirm(m.guest.reset)) endSession(); }}>{me.endGuest}</button>
      </footer>}
    </div>
  </Space>;
}
