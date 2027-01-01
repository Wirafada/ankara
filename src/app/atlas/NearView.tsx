"use client";
/**
 * Halaman 12 · Di sekitarmu (desain "Sekitar"): lokasi → provinsi terdekat (dihitung di perangkat, koordinat tidak disimpan),
 * enam bidang provinsimu, kejadian terdekat, provinsi populer, papan peringkat, laporan warga terbaru + kirim laporan anonim.
 */
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ArrowRight, EyeOff, LocateFixed, Send } from "lucide-react";
import Menu from "../guest/Menu";
import { getPrefs, usePrefs } from "../ui/prefs";
import { liveOf, useLive } from "./live";
import { useT } from "../ui/locale";
import { track } from "../ui/history";
import "../../../public/aset/tema/theme.css";
import { ASPECTS, GRADE_COLOR, STATUS_COLOR, bySlug, health, level, provinces } from "./data";
import { CAPITALS, FEED, nearestProvince } from "./more";
import { AspectIcon, Sample, Status } from "./ui";
import css from "./atlas.module.css";

type Report = { id: string; at: number; province: string; aspect: string; msg: string; anon: boolean; name: string };
const RKEY = "ankara.reports.v1", REV = "ankara-reports";
const readReports = (): Report[] => { try { return JSON.parse(localStorage.getItem(RKEY) || "[]"); } catch { return []; } };
let cache: Report[] | null = null;
const reports = {
  get: () => (cache ??= readReports()),
  server: () => [] as Report[],
  sub: (cb: () => void) => { const f = () => { cache = null; cb(); }; addEventListener(REV, f); addEventListener("storage", f); return () => { removeEventListener(REV, f); removeEventListener("storage", f); }; },
};
function addReport(r: Report) {
  try { localStorage.setItem(RKEY, JSON.stringify([r, ...readReports()].slice(0, 50))); } catch { /* penuh */ }
  dispatchEvent(new Event(REV));
}

/** Provinsi yang paling sering kamu buka (riwayat di perangkat) + bawaan bila belum ada. */
function popular(): string[] {
  const count: Record<string, number> = {};
  try {
    for (const it of JSON.parse(localStorage.getItem("ankara.history.v1") || "[]") as { ref: string }[]) {
      const m = /^region:(.+)$/.exec(it.ref ?? ""); if (m && bySlug(m[1])) count[m[1]] = (count[m[1]] ?? 0) + 1;
    }
  } catch { /* abaikan */ }
  const mine = Object.entries(count).sort((a, b) => b[1] - a[1]).map(([s]) => s);
  return [...new Set([...mine, "dki-jakarta", "jawa-barat", "jawa-timur", "kalimantan-tengah", "bali", "sumatera-utara", "papua"])].slice(0, 7);
}

export default function NearView() {
  const live = useLive();
  const t = useT("atlas");
  const prefs = usePrefs();
  const [slug, setSlug] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "locating" | "found" | "denied" | "manual">("idle");
  const [km, setKm] = useState<number | null>(null);
  const [tab, setTab] = useState(0);
  const [pop, setPop] = useState<string[]>([]);
  const mine = useSyncExternalStore(reports.sub, reports.get, reports.server);
  useEffect(() => { queueMicrotask(() => setPop(popular())); }, [slug]);
  useEffect(() => { if (slug) void track("view", { ref: "region:" + slug, title: bySlug(slug)!.name, url: "/daerah/" + slug, meta: { type: "region", from: "near" } }); }, [slug]);

  const locate = () => {
    if (!getPrefs().location) { setState("denied"); return; }
    if (!("geolocation" in navigator)) { setState("denied"); return; }
    setState("locating");
    navigator.geolocation.getCurrentPosition(g => {
      const r = nearestProvince(g.coords.latitude, g.coords.longitude);
      setSlug(r.slug); setKm(r.km); setState("found");
    }, () => setState("denied"), { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  };
  const P = slug ? bySlug(slug)! : null;
  const avg = P ? Math.round(ASPECTS.reduce((s, a) => s + health(P.slug, a.key), 0) / ASPECTS.length) : 0;
  const near = useMemo(() => {
    if (!P) return [];
    return ASPECTS.flatMap(a => a.events.filter(([s]) => !liveOf(s, a.key)).map(([s, text]) => ({ a, p: bySlug(s)!, text })))
      .map(e => ({ ...e, d: Math.hypot(e.p.cx - P.cx, e.p.cy - P.cy) * 5.3 }))
      .sort((x, y) => x.d - y.d).slice(0, 4);
  }, [P, live]); // eslint-disable-line react-hooks/exhaustive-deps -- `live` berubah saat skor langsung tiba
  const ranked = provinces.map(p => ({ p, v: Math.round(ASPECTS.reduce((s, a) => s + health(p.slug, a.key), 0) / ASPECTS.length), d: (p.slug.length * 7 % 15) - 7 }));
  const board = (tab === 0 ? [...ranked].sort((a, b) => b.v - a.v) : tab === 1 ? [...ranked].sort((a, b) => a.v - b.v) : [...ranked].sort((a, b) => Math.abs(b.d) - Math.abs(a.d))).slice(0, 5);

  // Form laporan
  const [msg, setMsg] = useState(""); const [asp, setAsp] = useState("hutan"); const [anon, setAnon] = useState<boolean | null>(null);
  const isAnon = anon ?? prefs.anon;
  const [rProv, setRProv] = useState<string>("");
  const [sent, setSent] = useState<"" | "server" | "local" | "short">("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const where = rProv || slug || "";
    if (!msg.trim() || !where || busy) return;
    if (msg.trim().length < 10) { setSent("short"); return; }
    // Akun masuk: laporan dikirim ke antrean moderator (/api/citizen-reports). Tamu: hanya tersimpan di perangkat.
    let server = false;
    setBusy(true);
    try {
      const { createClient } = await import("@/lib/supabase");
      const token = (await createClient().auth.getSession()).data.session?.access_token;
      if (token) {
        const f = new FormData(); f.set("region_id", where); f.set("text", `[${asp}] ${msg.trim().slice(0, 1990)}`);
        server = (await fetch("/api/citizen-reports", { method: "POST", headers: { Authorization: "Bearer " + token }, body: f })).ok;
      }
    } catch { /* tetap simpan lokal */ }
    setBusy(false);
    const r: Report = { id: crypto.randomUUID(), at: Date.now(), province: where, aspect: asp, msg: msg.trim().slice(0, 500), anon: isAnon, name: isAnon ? "" : "" };
    addReport(r);
    void track("contribution", { ref: "report:" + r.id, title: r.msg.slice(0, 80), url: "/sekitar#lapor", meta: { type: "report", province: where, aspect: asp, anon: isAnon } });
    setMsg(""); setSent(server ? "server" : "local");
  };
  const feed = [
    ...mine.map(r => ({ key: r.id, who: r.anon ? t("near.anon") : t("near.you"), anon: r.anon, when: t("near.pending"), msg: r.msg, grade: "C" as const, province: r.province, own: true })),
    ...FEED.map((f, i) => ({ key: "f" + i, who: f.anon ? t("near.anon") : f.who, anon: f.anon, when: f.when, msg: f.msg + " " + t("sample"), grade: f.grade, province: f.province, own: false })),
  ];

  return <main data-mode={prefs.mode} className={css.page}>
    <Menu/>
    <header className={css.hero} style={{ background: "linear-gradient(150deg,#141A3A,#2E3F86)", minHeight: 300 }}>
      <svg viewBox="0 0 960 370" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ opacity: .45 }}>
        {provinces.map(p => <path key={p.slug} d={p.d} fill={p.slug === slug ? "#F7E733" : "rgba(232,201,139,.35)"} stroke="#141A3A" strokeWidth=".8"/>)}
        {P && <circle cx={P.cx} cy={P.cy} r="10" fill="none" stroke="#F7E733" strokeWidth="3"><animate attributeName="r" values="6;16;6" dur="2s" repeatCount="indefinite"/></circle>}
      </svg>
      <span className={css.tag} style={{ color: "#fff", opacity: .85 }}>{t("near.tag")}</span>
      <h1>{P ? t("near.found", { name: P.name }) : t("near.title")}</h1>
      <p>{P ? t("near.foundLead") : t("near.lead")}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <button type="button" className={css.pill} onClick={locate} disabled={state === "locating"}><LocateFixed size={18} aria-hidden="true"/>{state === "locating" ? t("near.locating") : t("near.useLocation")}</button>
        <label className={css.pill} style={{ cursor: "default" }}>{t("near.pick")}
          <select value={slug ?? ""} onChange={e => { setSlug(e.target.value || null); setKm(null); setState("manual"); }} style={{ font: "inherit", border: 0, background: "none", color: "inherit", minHeight: 40 }}>
            <option value="">—</option>
            {provinces.slice().sort((a, b) => a.name.localeCompare(b.name)).map(p => <option key={p.slug} value={p.slug}>{p.name}</option>)}
          </select></label>
      </div>
      <small role="status" style={{ opacity: .9 }}>
        {state === "denied" ? (prefs.location ? t("near.denied") : t("near.off")) : state === "found" && km != null ? t("near.nearCity", { city: CAPITALS[slug!][0], km }) : t("near.privacy")}
      </small>
    </header>

    {P && <section className={css.section} aria-labelledby="bidangmu">
      <div className={css.head}><div><span className={css.tag}>{t("near.yourFields")}</span><h2 id="bidangmu">{P.name} · {avg}/100 <Sample/></h2></div>
        <Link prefetch={false} className={css.link} href={"/daerah/" + P.slug}>{t("openProfile")} <ArrowRight size={16} aria-hidden="true"/></Link></div>
      <div className={css.cards}>{ASPECTS.map(a => { const v = health(P.slug, a.key), lv = level(100 - v); return <Link prefetch={false} key={a.key} href={"/bidang/" + a.key} className={css.card}>
        <div className={css.cardTop}><span className={css.icon} style={{ background: `linear-gradient(150deg,${a.scene[0]},${a.scene[1]})` }}><AspectIcon k={a.key} color="#fff"/></span><Status level={lv}/></div>
        <h3>{a.label}</h3><div className={css.score}><b>{v}</b><span className={css.muted}>/ 100</span></div>
        {!liveOf(P.slug, a.key) && <p className={css.muted}>{a.rows(100 - v)[0].join(": ")}</p>}</Link>; })}</div>
      <div className={css.two} style={{ marginTop: 14 }}>
        <div className={css.panel}><span className={css.tag}>{t("near.closest")}</span>
          <ul className={css.signs} style={{ marginTop: 8 }}>{near.map(e => <li key={e.a.key + e.p.slug}><AspectIcon k={e.a.key} size={18}/><span><b>{e.p.name}</b> · {e.text}<br/>
            <small className={css.muted}>{e.d < 15 ? t("near.here") : `± ${Math.round(e.d / 10) * 10} km`} · {t("sample")}</small></span></li>)}</ul></div>
        <div className={css.panel}><span className={css.tag}>{t("near.tips")}</span>
          <ul className={css.signs} style={{ marginTop: 8 }}>
            <li>😷 {t("near.tipAir", { status: t(`status.${level(100 - health(P.slug, "cuaca"))}`).toLowerCase() })}</li>
            <li>🔥 {t("near.tipFire")}</li><li>📰 {t("near.tipNews")}</li></ul></div>
      </div>
    </section>}

    <section className={css.section} aria-labelledby="populer">
      <div className={css.head}><div><span className={css.tag}>{t("near.popularTag")}</span><h2 id="populer">{t("near.popularTitle")}</h2><p className={css.muted}>{t("near.popularLead")}</p></div></div>
      <div className={`${css.tabs} ${css.wrap}`}>{pop.map(s => { const p = bySlug(s)!; const v = Math.round(ASPECTS.reduce((a, x) => a + health(s, x.key), 0) / ASPECTS.length);
        return <button key={s} type="button" className={css.pill} aria-pressed={slug === s} onClick={() => { setSlug(s); setKm(null); setState("manual"); }}>
          <span className={css.grade} style={{ background: STATUS_COLOR[level(100 - v)] }}>{p.name.split(" ").map(w => w[0]).join("").slice(0, 2)}</span>{p.name} · {v}</button>; })}</div>
    </section>

    <div className={`${css.section} ${css.atlas}`}>
      <section className={css.panel} aria-labelledby="papan">
        <span className={css.tag}>{t("near.boardTag")}</span><h2 id="papan" style={{ margin: "4px 0 10px" }}>{t("near.boardTitle")} <Sample/></h2>
        <div className={css.tabs} role="group">{[t("near.best"), t("near.worst"), t("near.moved")].map((l, i) => <button key={l} type="button" className={css.pill} aria-pressed={tab === i} onClick={() => setTab(i)}>{l}</button>)}</div>
        <ol className={css.rank}>{board.map(({ p, v, d }, i) => <li key={p.slug}><Link prefetch={false} href={"/daerah/" + p.slug}>
          <span className={css.muted}>{i + 1}</span><span>{p.name}<div className={css.bar} style={{ marginTop: 4 }}><i style={{ width: v + "%", background: STATUS_COLOR[level(100 - v)] }}/></div></span>
          <b>{tab === 2 ? (d > 0 ? "▲ " : "▼ ") + Math.abs(d) : v}</b></Link></li>)}</ol>
      </section>

      <section id="lapor" className={css.panel} aria-labelledby="lapor-judul">
        <span className={css.tag}>{t("near.reportTag")}</span><h2 id="lapor-judul" style={{ margin: "4px 0 10px" }}>{t("near.reportTitle")}</h2>
        <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
          <label style={{ display: "grid", gap: 4 }}><small className={css.muted}>{t("near.reportWhat")}</small>
            <textarea value={msg} onChange={e => { setMsg(e.target.value); setSent(""); }} rows={3} maxLength={500} required
              style={{ font: "inherit", borderRadius: 14, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--ink)", padding: 12 }}/></label>
          <div className={css.two}>
            <label style={{ display: "grid", gap: 4 }}><small className={css.muted}>{t("aspect")}</small>
              <select value={asp} onChange={e => setAsp(e.target.value)} className={css.pill} style={{ width: "100%" }}>{ASPECTS.map(a => <option key={a.key} value={a.key}>{a.label}</option>)}</select></label>
            <label style={{ display: "grid", gap: 4 }}><small className={css.muted}>{t("econ.province")}</small>
              <select value={rProv || slug || ""} onChange={e => setRProv(e.target.value)} className={css.pill} style={{ width: "100%" }} required>
                <option value="">—</option>{provinces.slice().sort((a, b) => a.name.localeCompare(b.name)).map(p => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>
          </div>
          <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44 }}>
            <input type="checkbox" checked={isAnon} onChange={e => setAnon(e.target.checked)} style={{ width: 22, height: 22 }}/>
            <EyeOff size={18} aria-hidden="true"/>{t("near.anonLabel")}</label>
          <small className={css.muted}>{t("near.anonNote")}</small>
          <button type="submit" disabled={busy} aria-busy={busy} className={css.pill} style={{ justifySelf: "start", background: "var(--ink)", color: "var(--bg)" }}><Send size={16} aria-hidden="true"/>{t("near.send")}</button>
          {sent && <p role="status" className={css.badge} style={{ background: sent === "short" ? STATUS_COLOR[3] : STATUS_COLOR[1] }}>{sent === "short" ? t("near.tooShort") : sent === "server" ? t("near.sentServer") : t("near.sentLocal")}</p>}
        </form>
      </section>
    </div>

    <section className={css.section} aria-labelledby="umpan">
      <div className={css.head}><div><span className={css.tag}>{t("near.feedTag")}</span><h2 id="umpan">{t("near.feedTitle")}</h2></div></div>
      <ul className={css.news}>{feed.slice(0, 10).map(f => <li key={f.key}><div className={css.panel} style={{ display: "flex", gap: 12, padding: 14 }}>
        <span className={css.grade} style={{ background: GRADE_COLOR[f.grade], width: 34, height: 34, borderRadius: "50%" }}>{f.anon ? <EyeOff size={15} aria-hidden="true"/> : f.who.slice(0, 2).toUpperCase()}</span>
        <span><b>{f.who}</b> <small className={css.muted}>· {f.when} · {bySlug(f.province)?.name}</small><br/>{f.msg}<br/>
          <small className={css.muted}>{t("near.label")} {f.grade}{f.own ? " · " + t("near.awaiting") : ""}</small></span></div></li>)}</ul>
    </section>
  </main>;
}
