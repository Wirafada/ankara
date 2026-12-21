"use client";
/**
 * Halaman 19 · Moderasi agen + persetujuan manusia (inti demo juri). Ini SIMULASI alur dengan data contoh:
 * agen merencanakan, memanggil tool satu per satu, lalu BERHENTI di request_approval; moderator memutuskan.
 * Moderasi sungguhan (Gemini + Supabase) ada di /kurasi.
 */
import Link from "next/link";
import { useState } from "react";
import { Check, Play, RotateCcw, SkipForward, X } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { GRADE_COLOR, GRADE_LABEL, type Grade } from "./data";
import { AGENT_PLAN, AGENT_STEPS, BASE_INDEX, DRAFTS, REJECT_REASONS, WEIGHTS } from "./more2";
import css from "./atlas.module.css";

const MAX = AGENT_STEPS.length;
const LW: Record<Grade, number> = { A: 1, B: .7, C: 0, D: 0 };
const AN: [string, string][] = [["udara", "Udara"], ["hutan", "Hutan & Gambut"], ["air", "Air & Laut"], ["satwa", "Satwa"], ["sosial", "Isu Sosial"], ["ekonomi", "Ekonomi"]];
const total = (v: Record<string, number | null>) => { let sw = 0, sv = 0; for (const [k] of AN) if (v[k] != null && WEIGHTS[k]) { sw += WEIGHTS[k]; sv += WEIGHTS[k] * (v[k] as number); } return Math.round(sv / sw); };
const color = (v: number | null) => v == null ? "var(--line)" : v >= 70 ? "#5B96D1" : v >= 60 ? "#8CC0DE" : v >= 50 ? "#F1D27A" : v >= 40 ? "#EE9A4D" : "#C9473A";
type Dec = { d: "approve"; label: Grade } | { d: "reject"; reason: string };

export default function ModView() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [step, setStep] = useState(0);
  const [dec, setDec] = useState<Record<string, Dec>>({});
  const [pick, setPick] = useState<Record<string, Grade>>({});
  const [rej, setRej] = useState<string | null>(null);
  const [report, setReport] = useState<null | "sent" | "held">(null);
  const [log, setLog] = useState<{ time: string; what: string }[]>([]);
  const now = () => new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  const note = (what: string) => setLog(l => [{ time: now(), what }, ...l].slice(0, 10));
  const cur: Record<string, number | null> = { ...BASE_INDEX };
  for (const d of DRAFTS) { const x = dec[d.id]; if (x?.d === "approve" && cur[d.key] != null) cur[d.key] = Math.round((cur[d.key] as number) - d.hit * LW[x.label]); }
  const t0 = total(BASE_INDEX), t1 = total(cur);
  const queue = step >= MAX;
  const pending = DRAFTS.filter(d => !dec[d.id]).length;

  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <p role="note" className={css.panel} style={{ padding: 12, marginBottom: 14 }}>ⓘ {t("mod.note")} <Link prefetch={false} href="/kurasi">{t("mod.real")}</Link></p>
    <div className={css.head}><div><span className={css.tag}>{t("mod.tag")}</span><h1>{t("mod.title")}</h1><p className={css.muted}>{t("mod.lead")}</p></div>
      <Link prefetch={false} className={css.pill} href="/transparansi">{t("mod.toLog")}</Link></div>
    <div className={css.cards}>{[[t("mod.k1"), String(queue ? pending + (report ? 0 : 1) : 0)], [t("mod.k2"), String(Object.values(dec).filter(x => x.d === "approve").length)],
      [t("mod.k3"), String(Object.values(dec).filter(x => x.d === "reject").length)], [t("mod.k4"), "62%"]].map(([k, v]) =>
      <div key={k} className={css.panel}><span className={css.tag}>{k}</span><b style={{ font: "700 32px var(--font-judul)" }}>{v}</b></div>)}</div>

    <div className={`${css.section} ${css.atlas}`}>
      <div style={{ display: "grid", gap: 14 }}>
        <section className={css.panel} aria-labelledby="tugas">
          <h2 id="tugas" style={{ fontSize: 22 }}>1 · {t("mod.task")}</h2>
          <p className={css.muted} style={{ margin: "6px 0 12px" }}>{t("mod.taskText")}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button type="button" className={css.pill} style={{ background: "var(--ink)", color: "var(--bg)" }} onClick={() => { setStep(MAX); setDec({}); setReport(null); note(t("mod.ranAll")); }}><Play size={16} aria-hidden="true"/>{t("mod.run")}</button>
            <button type="button" className={css.pill} disabled={step >= MAX} onClick={() => setStep(s => Math.min(MAX, s + 1))}><SkipForward size={16} aria-hidden="true"/>{t("mod.next")}</button>
            <button type="button" className={css.pill} onClick={() => { setStep(0); setDec({}); setPick({}); setReport(null); setLog([]); }}><RotateCcw size={16} aria-hidden="true"/>{t("mod.reset")}</button>
          </div>
        </section>

        <section className={css.panel} aria-labelledby="langkah" style={{ background: "#141821", color: "#E9EDF5" }}>
          <div className={css.cardTop}><h2 id="langkah" style={{ fontSize: 22, color: "#E9EDF5" }}>2 · {t("mod.plan")}</h2>
            <span role="status" className={css.badge} style={{ background: step === 0 ? "#DDD8CC" : step < MAX ? "#F3D27A" : "#F4B6C2" }}>
              {step === 0 ? t("mod.ready") : step < MAX ? t("mod.running", { n: step, max: MAX }) : t("mod.stopped")}</span></div>
          <ol style={{ listStyle: "none", padding: 0, margin: "10px 0", display: "grid", gap: 6 }}>{AGENT_PLAN.map(([text, a, b]) => {
            const done = step >= b, active = step >= a && step < b;
            return <li key={text} style={{ display: "flex", gap: 10, alignItems: "center", opacity: step ? 1 : .6 }}>
              <span style={{ width: 22, height: 22, borderRadius: 6, display: "grid", placeItems: "center", background: done ? "#A8D8B9" : active ? "#F3D27A" : "#3A4458", color: "#141821", fontWeight: 800 }}>{done ? "✓" : active ? "●" : "·"}</span>{text}</li>; })}</ol>
          <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 6, fontFamily: "ui-monospace, monospace", fontSize: 12.5 }}>
            {AGENT_STEPS.slice(0, step).map(([k, call, result, ms], i) => <li key={i} style={{ borderLeft: `3px solid ${k === "plan" ? "#A9CBEB" : k === "tool" ? "#F3D27A" : "#F4B6C2"}`, paddingLeft: 10 }}>
              <b>{i + 1}. {call}</b> <span style={{ opacity: .7 }}>· {ms}</span><br/><span style={{ opacity: .85 }}>→ {result}</span></li>)}
            {step === 0 && <li style={{ opacity: .7 }}>{t("mod.noSteps")}</li>}
          </ol>
          <p style={{ fontSize: 12.5, opacity: .75, marginTop: 10 }}>{t("mod.guard")}</p>
        </section>

        <section aria-labelledby="antrean" style={{ display: "grid", gap: 12 }}>
          <h2 id="antrean" style={{ fontSize: 22 }}>3 · {t("mod.queue")} · {queue ? pending : 0}</h2>
          {!queue && <p className={css.muted}>{t("mod.queueEmpty")}</p>}
          {queue && DRAFTS.map(d => {
            const x = dec[d.id], chosen = pick[d.id] ?? d.label, lbl = x?.d === "approve" ? x.label : chosen;
            const effect = x?.d === "reject" ? t("mod.effReject") : LW[lbl] > 0 && d.hit && BASE_INDEX[d.key] != null
              ? t("mod.effIndex", { label: lbl, aspect: d.aspect, from: BASE_INDEX[d.key] as number, to: Math.round((BASE_INDEX[d.key] as number) - d.hit * LW[lbl]) }) : t("mod.effNews", { label: lbl });
            return <article key={d.id} className={css.panel} style={{ borderLeft: `6px solid ${x ? "var(--line)" : GRADE_COLOR[lbl]}`, display: "grid", gap: 8 }}>
              <div className={css.cardTop}><span><span className={css.grade} style={{ background: GRADE_COLOR[lbl] }}>{lbl}</span> <small className={css.muted}>{d.aspect} · {d.where} · {t("mod.conf")} {d.conf}</small></span></div>
              <h3>{d.title}</h3><p className={css.muted}>{d.summary}</p>
              <ul className={css.signs}>{d.why.map(w => <li key={w}>· {w}</li>)}</ul>
              <small className={css.muted}>{d.src.map(([r, n]) => `${r}: ${n}`).join(" · ")}</small>
              <small><b>{t("mod.effect")}:</b> {effect}</small>
              {!x ? <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <span role="radiogroup" aria-label={t("mod.label")} style={{ display: "flex", gap: 4 }}>{(["A", "B", "C", "D"] as Grade[]).map(k =>
                  <button key={k} type="button" role="radio" aria-checked={k === chosen} aria-label={GRADE_LABEL[k]} onClick={() => setPick(p => ({ ...p, [d.id]: k }))}
                    style={{ width: 44, height: 44, borderRadius: 12, border: `3px solid ${k === chosen ? "var(--ink)" : "transparent"}`, background: GRADE_COLOR[k], fontWeight: 800, cursor: "pointer" }}>{k}</button>)}</span>
                <button type="button" className={css.pill} style={{ background: "#A8D8B9", color: "#1b1e24" }} onClick={() => { setDec(v => ({ ...v, [d.id]: { d: "approve", label: chosen } })); note(t("mod.logApprove", { title: d.title.slice(0, 50), label: chosen })); }}>
                  <Check size={16} aria-hidden="true"/>{t("mod.approve")}</button>
                <button type="button" className={css.pill} aria-expanded={rej === d.id} onClick={() => setRej(rej === d.id ? null : d.id)}><X size={16} aria-hidden="true"/>{t("mod.reject")}</button>
                {rej === d.id && <div style={{ display: "flex", flexWrap: "wrap", gap: 6, width: "100%" }}>{REJECT_REASONS.map(r => <button key={r} type="button" className={css.pill}
                  onClick={() => { setDec(v => ({ ...v, [d.id]: { d: "reject", reason: r } })); setRej(null); note(t("mod.logReject", { title: d.title.slice(0, 50), reason: r })); }}>{r}</button>)}</div>}
              </div> : <div className={css.cardTop}><span className={css.badge} style={{ background: x.d === "approve" ? "#A8D8B9" : "#F4B6C2" }}>
                {x.d === "approve" ? t("mod.approved", { label: x.label }) : t("mod.rejected", { reason: x.reason })}</span>
                <button type="button" className={css.pill} onClick={() => { setDec(v => { const n = { ...v }; delete n[d.id]; return n; }); note(t("mod.logUndo", { title: d.title.slice(0, 40) })); }}>{t("mod.undo")}</button></div>}
            </article>;
          })}
          {queue && <article className={css.panel} style={{ borderLeft: "6px solid #CDB8EB", display: "grid", gap: 8 }}>
            <span className={css.tag}>{t("mod.outTag")}</span><h3>{t("mod.outTitle")}</h3><p className={css.muted}>{t("mod.outBody")}</p>
            {!report ? <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className={css.pill} style={{ background: "#A8D8B9", color: "#1b1e24" }} onClick={() => { setReport("sent"); note(t("mod.logSend")); }}>{t("mod.send")}</button>
              <button type="button" className={css.pill} onClick={() => { setReport("held"); note(t("mod.logHold")); }}>{t("mod.hold")}</button></div>
              : <span className={css.badge} style={{ background: report === "sent" ? "#A8D8B9" : "#F3D27A" }}>{report === "sent" ? t("mod.sent") : t("mod.held")}</span>}
          </article>}
        </section>
      </div>

      <aside className={css.side}>
        <div className={css.panel}>
          <span className={css.tag}>{t("mod.indexTag")}</span>
          <p style={{ font: "700 44px/1.1 var(--font-judul)", margin: "6px 0" }}>{t1}<span className={css.muted} style={{ fontSize: 15 }}> / 100</span></p>
          <small style={{ color: t1 < t0 ? "#C9473A" : "var(--muted)" }}>{t1 === t0 ? t("mod.same") : `${t1 - t0 > 0 ? "+" : ""}${t1 - t0} ${t("mod.from")} ${t0}`}</small>
          {AN.map(([k, n]) => { const v = cur[k], b = BASE_INDEX[k]; return <div key={k} style={{ margin: "10px 0" }}>
            <div className={css.cardTop}><span>{n}</span><b>{v == null ? t("tr.noData") : v}{v != null && b != null && v !== b ? ` (${v - b})` : ""}</b></div>
            <div className={css.bar}><i style={{ width: (v ?? 0) + "%", background: color(v) }}/></div></div>; })}
          <Link prefetch={false} className={css.link} href="/transparansi#cara">{t("mod.how")}</Link>
        </div>
        <div className={css.panel}>
          <span className={css.tag}>{t("mod.sessionLog")}</span>
          {log.length ? <ol className={css.signs} style={{ marginTop: 8 }}>{log.map((l, i) => <li key={i}><small className={css.muted}>{l.time}</small> {l.what}</li>)}</ol> : <p className={css.muted}>{t("mod.noLog")}</p>}
        </div>
      </aside>
    </div>
  </main>;
}
