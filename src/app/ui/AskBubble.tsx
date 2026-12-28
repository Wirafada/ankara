"use client";
import { track } from "./history";

import Link from "./NavLink";
import { passQuestion } from "./question";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Maximize2, MessageSquarePlus, X } from "lucide-react";
import { numberLocale, useLocale, useMessages, useT } from "./locale";
import css from "./bubble.module.css";
import { GRADE_COLOR } from "../atlas/data";

type Row = { id: number; region: string; indicator: string; period: string; value: number; unit: string; url: string };
type Result = { kind: string; records: Row[] } | null;
type Src = { n: number; title: string; url: string; label: "A" | "B" | "C" | "D"; kind: string; id?: string; source?: string };
type Reply = { engine: string; text: string | null; sources: Src[] } | null;
type Msg = { from: "me"; text: string } | { from: "bot"; text?: string; result?: Result; reply?: Reply; failed?: boolean; limited?: boolean };

const SIZE = 60, EDGE = 16, key = "ankara.bubble", CHAT = "ankara.bubble.chat.v1", KEEP = 40;

/** Percakapan gelembung disimpan di perangkat ini saja; pesan gagal tidak ikut disimpan. */
function loadChat(): Msg[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(CHAT) ?? "[]");
    if (!Array.isArray(list)) return [];
    return list.filter((m): m is Msg => !!m && typeof m === "object" &&
      ((m.from === "me" && typeof m.text === "string") || (m.from === "bot" && !m.failed && !m.limited && (m.result == null || (typeof m.result === "object" && Array.isArray(m.result?.records))) && (m.reply == null || (typeof m.reply === "object" && Array.isArray(m.reply.sources)))))).slice(-KEEP);
  } catch { return []; }
}

/**
 * Tanya ANKARA mengapung: tombol yang bisa digeser dan menempel ke sisi layar, panel obrolan ringan.
 * Bukti dicari di server (/api/agent/ask), jadi arsip tidak ikut dimuat di setiap halaman.
 */
export default function AskBubble() {
  const path = usePathname() ?? "/";
  const b = useMessages().bot;
  const t = useT("ask");
  const at = useT("atlas");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ side: "left" | "right"; y: number } | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const start = useRef<{ px: number; py: number; moved: boolean } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let saved: { side: "left" | "right"; y: number } | null = null;
    try { saved = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { /* bawaan */ }
    const y = saved && typeof saved.y === "number" ? saved.y : 1;
    const chat = loadChat();
    queueMicrotask(() => { setPos({ side: saved?.side === "left" ? "left" : "right", y: Math.min(1, Math.max(0, y)) }); setMsgs(chat); setLoaded(true); });
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      const keep = msgs.filter(m => !(m.from === "bot" && (m.failed || m.limited))).slice(-KEEP);
      if (keep.length) localStorage.setItem(CHAT, JSON.stringify(keep)); else localStorage.removeItem(CHAT);
    } catch { /* penuh atau diblokir */ }
  }, [msgs, loaded]);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [msgs, busy]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);

  if (path.startsWith("/chat") || !pos) return null;

  const fmt = new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: 2 });
  const examples = b.examples;

  async function ask(q: string) {
    const query = q.trim().slice(0, 160);
    if (query.length<2 || busy) return;
    setMsgs(m => [...m, { from: "me", text: query }]);
    void track("ask", { ref: "", title: query, url: "/chat", meta: { type: "ask", via: "bubble" } });
    setBusy(true);
    try {
      const res = await fetch("/api/agent/ask", { method: "POST", signal: AbortSignal.timeout(25000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
      if (res.status === 429) { setMsgs(m => [...m, { from: "bot", limited: true }]); return; }
      if (!res.ok && res.status !== 400) throw Error();
      const data = res.ok ? await res.json() : { result: null };
      const reply = data.reply && Array.isArray(data.reply.sources) ? data.reply as Reply : null;
      setMsgs(m => [...m, { from: "bot", result: data.result as Result, reply, limited: data.limited === true && !data.result?.records?.length }]);
    } catch {
      setMsgs(m => [...m, { from: "bot", failed: true }]);
    } finally { setBusy(false); }
  }

  function down(e: React.PointerEvent<HTMLButtonElement>) {
    start.current = { px: e.clientX, py: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: React.PointerEvent) {
    const s = start.current;
    if (!s) return;
    if (!s.moved && Math.hypot(e.clientX - s.px, e.clientY - s.py) < 6) return;
    s.moved = true;
    setDrag({ x: e.clientX - SIZE / 2, y: e.clientY - SIZE / 2 });
  }
  function up(e: React.PointerEvent) {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (!s.moved) { setOpen(o => !o); return; }
    const top = 80, bottom = innerHeight - SIZE - (innerWidth <= 860 ? 104 : EDGE);
    const y = Math.min(1, Math.max(0, (e.clientY - SIZE / 2 - top) / Math.max(1, bottom - top)));
    const next = { side: e.clientX < innerWidth / 2 ? "left" as const : "right" as const, y };
    setPos(next); setDrag(null);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* sesi saja */ }
  }

  const style: React.CSSProperties = drag
    ? { left: drag.x, top: drag.y, transition: "none" }
    : { [pos.side]: EDGE, top: `calc(80px + ${pos.y} * (100dvh - 80px - ${SIZE}px - var(--bubble-bottom)))` };

  return <>
    <button type="button" className={css.fab} style={style} data-open={open || undefined}
      aria-expanded={open} aria-controls="tanya-ankara" aria-label={open ? b.close : b.open} title={b.drag}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setDrag(null); }}
      onClick={e=>{if(e.detail===0)setOpen(o=>!o);}}>
      <span className={css.mark} aria-hidden="true"/>
      <span className={css.spark} aria-hidden="true"/>
    </button>
    {open && <section id="tanya-ankara" role="dialog" aria-label={b.title} className={css.panel} data-side={pos.side}>
      <header className={css.head}>
        <span className={css.avatar} aria-hidden="true"/>
        <div><h2>{b.title}</h2><p>{b.sub}</p></div>
        <Link prefetch={false} href="/chat" onNavigate={()=>{
          passQuestion(draft || [...msgs].reverse().find(m=>m.from==="me")?.text || "");
          setOpen(false);
        }} className={css.icon} aria-label={b.full} title={b.full}><Maximize2 size={18} aria-hidden="true"/></Link>
        {msgs.length > 0 && <button type="button" className={css.icon} onClick={() => { setMsgs([]); setDraft(""); input.current?.focus(); }} disabled={busy} aria-label={at("ask.new")} title={at("ask.new")}><MessageSquarePlus size={18} aria-hidden="true"/></button>}
        <button type="button" className={css.icon} onClick={() => setOpen(false)} aria-label={b.close}><X size={20} aria-hidden="true"/></button>
      </header>
      <div className={css.list} ref={list} aria-live="polite">
        <p className={css.bot}>{b.hello}</p>
        {msgs.length === 0 && <div className={css.chips}>{examples.map(x =>
          <button key={x} type="button" onClick={() => void ask(x)}>{x}</button>)}</div>}
        {msgs.map((m, i) => m.from === "me"
          ? <p key={i} className={css.me}><span className={css.hide}>{b.you}: </span>{m.text}</p>
          : <div key={i} className={css.bot}>
            {m.failed ? b.error : m.limited ? b.limit : m.reply && !m.result?.records.length ? <>
              <p className={css.found}>{m.reply.text ? at("ask.byModel") : at("ask.fallback")}</p>
              {m.reply.text && <p className={css.answer}>{m.reply.text}</p>}
              <ul className={css.sources}>{m.reply.sources.slice(0, 4).map(s => <li key={s.n}>
                <a href={s.id ? "/baca/" + s.id : s.url} target={s.id ? undefined : "_blank"} rel="noopener noreferrer">
                  <span className={css.grade} style={{ background: GRADE_COLOR[s.label] }}>{s.n}</span>
                  <span><b>{s.title}</b><small>{s.kind === "data" ? at("ask.official") : s.source} · {s.label}</small></span>
                </a></li>)}</ul>
            </> : !m.result ? t("unsupported") : !m.result.records.length ? t("missing") : <>
              <p className={css.found}>{t("found", { count: m.result.records.length })}</p>
              <ul className={css.records}>{m.result.records.slice(0, 6).map(r => <li key={r.id}>
                <small>{r.region} · {r.period}</small>
                <b>{fmt.format(r.value)} <span>{r.unit}</span></b>
                <small>{r.indicator} · <a href={r.url} target="_blank" rel="noopener noreferrer">{t("source")} ↗</a></small>
              </li>)}</ul>
              <p className={css.note}>{t(m.result.kind)}</p>
            </>}
          </div>)}
        {busy && <p className={`${css.bot} ${css.typing}`}><span/><span/><span/><span className={css.hide}>{b.thinking}</span></p>}
      </div>
      <form className={css.form} onSubmit={e => { e.preventDefault(); if(!busy && draft.trim().length>=2){void ask(draft);setDraft("");} }}>
        <label className={css.hide} htmlFor="tanya-input">{b.placeholder}</label>
        <input ref={input} id="tanya-input" name="q" value={draft} onChange={e=>setDraft(e.target.value)} maxLength={160} placeholder={b.placeholder} autoComplete="off"/>
        <button type="submit" aria-label={b.send} disabled={busy||draft.trim().length<2}><ArrowUp size={20} aria-hidden="true"/></button>
      </form>
    </section>}
  </>;
}
