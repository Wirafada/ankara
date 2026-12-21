"use client";
/** Halaman 07 · Suara Nusantara (desain "07 Suara Nusantara + profil"): profil penulis, tulis artikel/diskusi, umpan tulisan. */
import Link from "next/link";
import { useState } from "react";
import { Info, MessageSquare, ThumbsUp } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import { displayName, useAccount } from "../ui/account";
import { track } from "../ui/history";
import "../../../public/aset/tema/theme.css";
import { GRADE_COLOR, animalById } from "./data";
import { VOICE_BADGES, VOICE_FEED } from "./more2";
import { AnimalArt } from "./ui";
import css from "./atlas.module.css";

const field = { font: "inherit", borderRadius: 14, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--ink)", padding: 12, minHeight: 44 } as const;

export default function VoiceView() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const { user } = useAccount();
  const [as, setAs] = useState(1);
  const [kind, setKind] = useState(0);
  const [tab, setTab] = useState(0);
  const [title, setTitle] = useState(""); const [body, setBody] = useState(""); const [src, setSrc] = useState("");
  const [sent, setSent] = useState(false);
  const real = user ? displayName(user) : t("voice.guest");
  const names = [real, "Rajawali Kalteng", "Anonim · Penulis #0193"];
  const shown = names[as];
  const badges = as === 2 ? [VOICE_BADGES[3]] : [VOICE_BADGES[0], VOICE_BADGES[1], VOICE_BADGES[2]];
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    void track("contribution", { ref: "", title: title.trim().slice(0, 120), url: "/suara", meta: { type: kind ? "discussion" : "article", as: ["real", "nickname", "anon"][as], hasSource: !!src.trim() } });
    setSent(true); setTitle(""); setBody(""); setSrc("");
  };
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <p role="note" className={css.panel} style={{ display: "flex", gap: 10, padding: 12, marginBottom: 14 }}><Info size={18} aria-hidden="true" style={{ flex: "none", marginTop: 3 }}/><span><b>{t("voice.wiseTitle")}</b> {t("voice.wise")}</span></p>
    <section className={css.panel} style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ height: 110, background: "linear-gradient(150deg,#1F3F6E,#2C5E9E)", display: "flex", alignItems: "flex-end", padding: "0 20px 10px", color: "#fff" }}><span className={css.tag} style={{ color: "#fff" }}>SUARA NUSANTARA</span></div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 18, alignItems: "center", padding: "0 20px 20px" }}>
        <div style={{ marginTop: -40 }}><AnimalArt a={animalById("cendrawasih-kuning-besar")!}/></div>
        <div style={{ flex: "1 1 260px" }}><h1 style={{ fontSize: 32 }}>{shown}</h1><small className={css.muted}>{t(`voice.as${as}d`)}</small>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>{badges.map(([l, c, d]) => <span key={l} title={d} className={css.badge} style={{ background: c }}>{l}</span>)}</div></div>
        <div role="radiogroup" aria-label={t("voice.showAs")} style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{[0, 1, 2].map(i =>
          <button key={i} type="button" role="radio" aria-checked={as === i} className={css.pill} aria-pressed={as === i} onClick={() => setAs(i)}>{t(`voice.as${i}`)}</button>)}</div>
      </div>
      <div className={css.cards} style={{ padding: "0 20px 20px" }}>{[["12", "voice.s1"], ["48", "voice.s2"], ["31", "voice.s3"], ["#1", "voice.s4"]].map(([v, k]) =>
        <div key={k} className={css.panel} style={{ padding: 12 }}><b style={{ font: "700 26px var(--font-judul)" }}>{v}</b><br/><small className={css.muted}>{t(k)}</small></div>)}</div>
    </section>

    <div className={`${css.section} ${css.atlas}`}>
      <section className={css.panel} aria-labelledby="tulis">
        <h2 id="tulis" style={{ marginBottom: 10 }}>{t("voice.write")}</h2>
        <div className={css.tabs} role="tablist">{[0, 1].map(i => <button key={i} type="button" role="tab" aria-selected={kind === i} className={css.pill} aria-pressed={kind === i} onClick={() => { setKind(i); setSent(false); }}>{t(`voice.k${i}`)}</button>)}</div>
        <form onSubmit={submit} style={{ display: "grid", gap: 10, marginTop: 8 }}>
          <label style={{ display: "grid", gap: 4 }}><small className={css.muted}>{t("voice.title")}</small><input value={title} onChange={e => setTitle(e.target.value)} placeholder={t(`voice.hint${kind}`)} required style={field}/></label>
          <label style={{ display: "grid", gap: 4 }}><small className={css.muted}>{t("voice.body")}</small><textarea value={body} onChange={e => setBody(e.target.value)} rows={5} required style={field}/></label>
          <label style={{ display: "grid", gap: 4 }}><small className={css.muted}>{t("voice.src")}</small><input value={src} onChange={e => setSrc(e.target.value)} placeholder="https://…" type="url" style={field}/></label>
          {as === 2 && <small className={css.badge} style={{ background: "#D9D4C8" }}>{t("voice.anonNote")}</small>}
          <div className={css.cardTop}><small>{t("voice.postAs")} <b>{shown}</b></small><button type="submit" className={css.pill} style={{ background: "var(--ink)", color: "var(--bg)" }}>{t("voice.send")}</button></div>
          {sent && <p role="status" className={css.badge} style={{ background: "#A8D8B9" }}>{t("voice.sent")}</p>}
        </form>
        <p className={css.hint} style={{ marginTop: 10 }}>{t("voice.longer")} <Link prefetch={false} href="/tulis">{t("voice.room")}</Link></p>
      </section>
      <aside className={css.panel}>
        <h2 style={{ fontSize: 20, marginBottom: 8 }}>{t("voice.legend")}</h2>
        <ul className={css.signs}>{VOICE_BADGES.map(([l, c, d]) => <li key={l}><span className={css.badge} style={{ background: c, flex: "none" }}>{l}</span><small className={css.muted}>{d}</small></li>)}</ul>
      </aside>
    </div>

    <section className={css.section} aria-labelledby="umpan">
      <div className={css.tabs} role="tablist" aria-label={t("voice.feed")}>{[0, 1, 2].map(i => <button key={i} type="button" role="tab" aria-selected={tab === i} className={css.pill} aria-pressed={tab === i} onClick={() => setTab(i)}>{t(`voice.t${i}`)}</button>)}</div>
      <h2 id="umpan" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>{t("voice.feed")}</h2>
      <ul className={css.news} style={{ marginTop: 10 }}>{VOICE_FEED[tab].map(([g, k, title, ex, when, rep, sup, s]) => <li key={title} className={css.panel} style={{ display: "flex", gap: 12 }}>
        <span className={css.grade} style={{ background: GRADE_COLOR[g] }}>{g}</span>
        <span style={{ display: "grid", gap: 4 }}><small className={css.muted}>{k} · {shown} · {when}</small><h3>{title}</h3><p className={css.muted}>{ex} {t("sample")}</p>
          <small className={css.muted} style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}><MessageSquare size={13} aria-hidden="true"/>{rep} · <ThumbsUp size={13} aria-hidden="true"/>{sup} · {s}</small></span></li>)}</ul>
    </section>
  </main>;
}
