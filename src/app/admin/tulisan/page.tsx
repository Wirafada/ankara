"use client";
/** Meja moderasi Ruang tulis (moderator/admin): setujui atau kembalikan tulisan, tangani laporan pembaca, verifikasi penulis. */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Menu from "../../guest/Menu";
import { usePrefs } from "../../ui/prefs";
import "../../../../public/aset/tema/theme.css";
import page from "../../atlas/atlas.module.css";
import k from "../../tulis/kit/kit.module.css";

type Post = { id: string; author_id: string; title: string; synopsis: string | null; status: string; words: number; ads_mode: string; updated_at: string; review_note: string | null };
type Report = { id: number; post_id: string; target: string; reason: string; note: string | null; created_at: string };
type Author = { id: string; display_name: string | null; verified_writer: boolean };
async function tok() { const { createClient } = await import("@/lib/supabase"); return (await createClient().auth.getSession()).data.session?.access_token ?? null; }

export default function Moderasi() {
  const { mode } = usePrefs();
  const [data, setData] = useState<{ posts: Post[]; reports: Report[]; authors: Author[] } | null | "denied">(null);
  const [note, setNote] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const t = await tok().catch(() => null);
    if (!t) return setData("denied");
    const r = await fetch("/api/admin/tulisan", { headers: { Authorization: "Bearer " + t }, cache: "no-store" });
    setData(r.ok ? await r.json() : "denied");
  }, []);
  useEffect(() => { queueMicrotask(() => void load()); }, [load]);
  async function act(body: object, done: string) {
    const t = await tok(); if (!t) return;
    const r = await fetch("/api/admin/tulisan", { method: "POST", headers: { Authorization: "Bearer " + t, "content-type": "application/json" }, body: JSON.stringify(body) });
    setMsg(r.ok ? done : "Gagal. Coba lagi."); void load();
  }
  const who = (id: string) => data && data !== "denied" ? data.authors.find(a => a.id === id) : undefined;
  return <main className={page.page} data-mode={mode}><Menu/>
    <span className={page.tag}>Moderasi</span><h1>Ruang tulis</h1>
    <p className={page.muted}>Gerbang persetujuan manusia: tulisan hanya tampil di Ruang baca setelah disetujui di sini.</p>
    {msg && <p className={k.note} role="status">{msg}</p>}
    {data === null ? <p>Memuat…</p> : data === "denied" ? <p>Halaman ini khusus moderator dan admin. Masuk dengan akun yang berperan moderator.</p> : <>
      <section className={page.section}><h2>Menunggu tinjauan ({data.posts.filter(p => p.status === "review").length})</h2>
        <div style={{ display: "grid", gap: 12 }}>{data.posts.filter(p => p.status === "review").map(p => { const a = who(p.author_id); return <div key={p.id} className={page.panel} style={{ display: "grid", gap: 8 }}>
          <b style={{ fontSize: 18 }}>{p.title}</b>
          <small className={k.status}>{a?.display_name || "Tanpa nama"} {a?.verified_writer ? "· ✅ terverifikasi" : "· belum terverifikasi"} · {p.words} kata · iklan: {p.ads_mode} · {new Date(p.updated_at).toLocaleString("id-ID")}</small>
          {p.synopsis && <p>{p.synopsis}</p>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <Link className={`${k.btn} ${k.ghost}`} href={"/baca/tulisan?id=" + p.id} target="_blank">Buka pratinjau</Link>
            <input className={k.select} style={{ flex: 1, minWidth: 200 }} placeholder="Catatan untuk penulis (wajib bila dikembalikan)" value={note[p.id] ?? ""} onChange={e => setNote({ ...note, [p.id]: e.target.value })}/>
            <button className={`${k.btn} ${k.ghost}`} disabled={!note[p.id]?.trim()} onClick={() => act({ action: "reject", id: p.id, note: note[p.id] }, "Dikembalikan ke penulis.")}>Kembalikan</button>
            <button className={k.btn} onClick={() => act({ action: "publish", id: p.id, note: note[p.id] || undefined }, "Diterbitkan.")}>Terbitkan</button>
            {a && <button className={k.chip} aria-pressed={a.verified_writer} onClick={() => act({ action: "verify", author: a.id, value: !a.verified_writer }, a.verified_writer ? "Verifikasi dicabut." : "Penulis diverifikasi.")}>{a.verified_writer ? "Cabut verifikasi" : "Verifikasi penulis"}</button>}
          </div></div>; })}
          {!data.posts.some(p => p.status === "review") && <p className={page.muted}>Tidak ada antrean.</p>}</div></section>
      <section className={page.section}><h2>Laporan pembaca ({data.reports.length})</h2>
        <div style={{ display: "grid", gap: 8 }}>{data.reports.map(r => <div key={r.id} className={page.panel} style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <span className={k.badge}>{r.target === "pengembang" ? "🛠 pengembang" : "🛡 moderator"}</span><b>{r.reason}</b><span style={{ flex: 1 }}>{r.note}</span>
          <Link href={"/baca/tulisan?id=" + r.post_id} target="_blank">Lihat tulisan</Link>
          <button className={k.chip} onClick={() => act({ action: "report", report: r.id, status: "ditangani" }, "Laporan ditandai ditangani.")}>Ditangani</button>
          <button className={k.chip} onClick={() => act({ action: "report", report: r.id, status: "ditolak" }, "Laporan ditolak.")}>Tolak</button>
        </div>)}{!data.reports.length && <p className={page.muted}>Belum ada laporan baru.</p>}</div></section>
      <section className={page.section}><h2>Sudah terbit</h2>
        <ul>{data.posts.filter(p => p.status === "published").map(p => <li key={p.id}><Link href={"/baca/tulisan?id=" + p.id}>{p.title}</Link> · {who(p.author_id)?.display_name}</li>)}</ul></section>
    </>}
  </main>;
}
