"use client";
/** Penghargaan: papan peringkat dari data nyata (/api/papan → fungsi ankara_board, migrasi 008).
 *  Tiap papan punya rumus sendiri; papan keseluruhan menggabungkan persentil tiap genre agar satu genre (mis. dana besar) tidak mendominasi. */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, BookOpen, Crown, HandCoins, Megaphone, PenLine, Sparkles, Users } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import "../../../public/aset/tema/theme.css";
import css from "./atlas.module.css";

type Key = "keseluruhan" | "dana" | "buku" | "tulis" | "iklan" | "baca" | "kontribusi";
type Row = { name: string; avatar: string | null; verified: boolean; score: number; parts: Record<string, number> };
const BOARDS: { key: Key; name: string; icon: typeof Crown; unit: (n: number) => string; rule: string; from: string }[] = [
  { key: "keseluruhan", name: "Keseluruhan", icon: Crown, unit: n => `${Math.round(n)} poin`, from: "gabungan semua papan",
    rule: "Untuk tiap genre, posisimu dihitung sebagai persentil (0–1) di antara semua peserta genre itu, lalu dijumlah berbobot ×1000: dana 20%, buku 15%, tulis 20%, iklan 10%, baca 15%, kontribusi data 20%. Persentil dipakai agar nominal donasi besar tidak mengalahkan semua kegiatan lain." },
  { key: "dana", name: "Donasi dana", icon: HandCoins, unit: n => "Rp" + Math.round(n).toLocaleString("id-ID"), from: "donasi uang yang sudah diverifikasi pengurus",
    rule: "Jumlah rupiah yang benar-benar diterima (sesuai mutasi), bukan yang dijanjikan. Janji yang belum dibayar atau ditolak tidak dihitung. Hanya donasi dari akun yang masuk saat berdonasi." },
  { key: "buku", name: "Sumbangan buku", icon: BookOpen, unit: n => `${n} buku`, from: "buku yang diterima di titik kumpul",
    rule: "Jumlah buku yang dicatat pengurus saat paket diterima. Buku rusak atau tidak layak tidak dihitung." },
  { key: "tulis", name: "Penulis", icon: PenLine, unit: n => `${Math.round(n)} poin`, from: "tulisan yang terbit di ruang tulis",
    rule: "50 poin per tulisan yang lolos moderasi + 1 poin per pembaca unik tulisannya. Tulisan yang ditarik atau ditolak tidak dihitung." },
  { key: "iklan", name: "Mitra UMKM", icon: Megaphone, unit: n => `${n} tayang`, from: "tayangan iklan UMKM di tulisan",
    rule: "Jumlah tayang iklan UMKM yang ditampilkan di tulisan penulis tersebut. Setiap pembaca dihitung sekali per tulisan per hari." },
  { key: "baca", name: "Pembaca", icon: Sparkles, unit: n => `${n} bacaan`, from: "riwayat baca akun",
    rule: "Satu poin per artikel/tulisan berbeda yang dibuka, maksimal 30 per hari, supaya membuka-buka halaman tanpa membaca tidak mengangkat peringkat." },
  { key: "kontribusi", name: "Kontributor data", icon: Users, unit: n => `${n} kontribusi`, from: "kiriman data & laporan yang disetujui",
    rule: "Satu poin per kiriman data, berita kurasi, atau laporan warga yang disetujui moderator, maksimal 10 per hari." },
];
const PERIODS = [["7", "7 hari"], ["30", "30 hari"], ["semua", "Sepanjang waktu"]] as const;
const PRIV = [["nama", "Tampilkan nama", "Nama profilmu tampil di papan."], ["anonim", "Anonim", "Tampil sebagai \"Anonim #XXXX\"."], ["sembunyi", "Sembunyikan", "Tidak tampil di papan publik; poin tetap tercatat."]] as const;
const MEDAL = ["#D4A24C", "#A7A29A", "#B8743A"];
/** Data contoh HANYA untuk melihat desain papan: dibuat di peramban, tidak disimpan ke database, selalu diberi label. */
const SAMPLE_BASE: Record<Key, number[]> = {
  keseluruhan: [912, 845, 790, 702, 655, 590, 541, 488, 430, 377, 318, 260],
  dana: [2500000, 1750000, 1000000, 850000, 500000, 350000, 250000, 200000, 150000, 100000, 75000, 50000],
  buku: [64, 41, 30, 25, 18, 15, 12, 10, 8, 6, 4, 2],
  tulis: [742, 615, 498, 433, 380, 312, 260, 201, 164, 120, 96, 61],
  iklan: [3210, 2480, 1904, 1530, 1102, 870, 640, 512, 388, 240, 150, 92],
  baca: [412, 388, 341, 300, 276, 240, 199, 172, 140, 98, 64, 30],
  kontribusi: [118, 96, 84, 70, 61, 52, 44, 37, 29, 21, 14, 8],
};
const sample = (k: Key): Row[] => SAMPLE_BASE[k].map((score, i) => ({ name: `Peserta contoh ${String.fromCharCode(65 + i)}`, avatar: null, verified: k === "tulis" && i < 3, score, parts: {} }));
async function token() { try { const { createClient } = await import("@/lib/supabase"); return (await createClient().auth.getSession()).data.session?.access_token ?? null; } catch { return null; } }

function Avatar({ r, size = 44 }: { r: Row; size?: number }) {
  return r.avatar ? <img src={r.avatar} alt="" width={size} height={size} style={{ borderRadius: "50%", objectFit: "cover" }}/>
    : <span aria-hidden style={{ width: size, height: size, borderRadius: "50%", display: "grid", placeItems: "center", background: "var(--line)", fontWeight: 700 }}>{(r.name.trim().split(/\s+/).pop() ?? "?").slice(0, 1).toUpperCase()}</span>;
}

export default function AwardView() {
  const { mode } = usePrefs();
  const [board, setBoard] = useState<Key>("keseluruhan");
  const [period, setPeriod] = useState<string>("30");
  const [rows, setRows] = useState<Row[] | null | undefined>();
  const [me, setMe] = useState<{ leaderboard_name: string; score: number; parts: Record<string, number> } | null>(null);
  const [saving, setSaving] = useState(false), [msg, setMsg] = useState("");
  const [demo, setDemo] = useState(false);
  const b = BOARDS.find(x => x.key === board)!;

  useEffect(() => {
    let live = true;
    queueMicrotask(() => setRows(undefined));
    fetch(`/api/papan?board=${board}&period=${period}`).then(r => r.ok ? r.json() : null).then(j => { if (live) setRows(j?.rows ?? null); }).catch(() => live && setRows(null));
    return () => { live = false; };
  }, [board, period]);
  const loadMe = useCallback(async () => {
    const t = await token(); if (!t) return;
    const r = await fetch("/api/papan?saya=1", { headers: { Authorization: "Bearer " + t }, cache: "no-store" });
    if (r.ok) setMe(await r.json());
  }, []);
  useEffect(() => { queueMicrotask(() => void loadMe()); }, [loadMe]);
  async function setPriv(v: string) {
    const t = await token(); if (!t) return;
    setSaving(true); setMsg("");
    const r = await fetch("/api/papan", { method: "POST", headers: { Authorization: "Bearer " + t, "content-type": "application/json" }, body: JSON.stringify({ leaderboard_name: v }) });
    setSaving(false); setMsg(r.ok ? "Tersimpan. Papan publik diperbarui dalam ±2 menit." : "Gagal menyimpan.");
    if (r.ok) void loadMe();
  }

  const shown = demo ? sample(board) : rows;
  const top = shown?.slice(0, 3) ?? [], rest = shown?.slice(3) ?? [];
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <header className={css.hero} style={{ background: "linear-gradient(150deg,#1F3F6E,#2C5E9E)", minHeight: 220 }}>
      <span className={css.tag} style={{ color: "#fff", opacity: .85 }}>PENGHARGAAN ANKARA</span>
      <h1>{b.name}</h1><p>{b.rule}</p>
    </header>

    <div className={css.cards} role="tablist" aria-label="Pilih papan" style={{ marginTop: 14 }}>
      {BOARDS.map(x => { const I = x.icon; return <button key={x.key} type="button" role="tab" aria-selected={x.key === board} onClick={() => setBoard(x.key)} className={css.card}
        style={x.key === board ? { outline: "2px solid var(--accent, #2C5E9E)" } : undefined}><I size={18}/><b>{x.name}</b><small className={css.muted}>{x.from}</small></button>; })}
    </div>
    <div role="radiogroup" aria-label="Periode" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
      {PERIODS.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={period === k} onClick={() => setPeriod(k)} className={css.card} style={{ minHeight: 44, padding: "6px 14px", ...(period === k ? { outline: "2px solid var(--accent, #2C5E9E)" } : {}) }}>{l}</button>)}
      <button type="button" aria-pressed={demo} onClick={() => setDemo(v => !v)} className={css.card} style={{ minHeight: 44, padding: "6px 14px", marginLeft: "auto", ...(demo ? { outline: "2px dashed #D0812B" } : {}) }}>{demo ? "Sembunyikan data contoh" : "Lihat dengan data contoh"}</button>
    </div>
    {demo && <p role="status" style={{ marginTop: 12, padding: "10px 14px", borderRadius: 12, border: "1.5px dashed #D0812B", background: "color-mix(in srgb,#D0812B 12%,transparent)", color: "var(--ink)", fontWeight: 600 }}>
      DATA CONTOH untuk melihat desain papan. Nama dan angka di bawah bukan peringkat nyata, tidak tersimpan di database, dan hilang saat tombol dimatikan.</p>}

    {!demo && rows === undefined && <p className={css.section}>Memuat papan…</p>}
    {!demo && rows === null && <p className={`${css.section} ${css.panel}`}>Papan belum bisa dimuat. Coba lagi beberapa saat lagi.</p>}
    {!demo && rows && !rows.length && <section className={`${css.section} ${css.panel}`}><h2>Belum ada peringkat</h2><p className={css.muted}>Papan ini terisi setelah ada {b.from} dalam periode ini. Tekan tombol “Lihat dengan data contoh” untuk melihat tampilannya.</p>
      <p><Link href={board === "dana" || board === "buku" ? "/donasi" : board === "tulis" || board === "iklan" ? "/tulis" : board === "baca" ? "/baca" : "/kontribusi"}>Mulai ikut serta →</Link></p></section>}

    {!!top.length && <section className={css.section} aria-label="Tiga teratas" style={{ display: "grid", gridTemplateColumns: `repeat(${top.length},minmax(0,1fr))`, gap: 14, alignItems: "end" }}>
      {top.map((r, i) => <article key={i} className={css.panel} style={{ display: "grid", justifyItems: "center", gap: 6, textAlign: "center", minHeight: [230, 200, 180][i] }}>
        <span className={css.inkNum} style={{ background: MEDAL[i] }}>{i + 1}</span>
        <Avatar r={r} size={56}/><b>{r.name}{r.verified && <BadgeCheck size={15} aria-label="penulis terverifikasi" style={{ verticalAlign: "-2px", marginLeft: 4 }}/>}</b>
        <b style={{ font: "700 22px var(--font-judul)" }}>{b.unit(r.score)}</b></article>)}
    </section>}
    {!!rest.length && <section className={`${css.section} ${css.panel}`} aria-label="Peringkat berikutnya">
      <ol className={css.rank} start={4}>{rest.map((r, j) => <li key={j}><div style={{ display: "grid", gridTemplateColumns: "28px 44px 1fr auto", gap: 10, alignItems: "center", minHeight: 52 }}>
        <span className={css.muted}>{j + 4}</span><Avatar r={r}/><b>{r.name}</b><b>{b.unit(r.score)}</b></div></li>)}</ol>
    </section>}

    <section className={`${css.section} ${css.two}`}>
      <div className={css.panel}><h2 style={{ marginBottom: 10 }}>Cara menghitung</h2>
        {BOARDS.map(x => <div key={x.key} style={{ margin: "10px 0" }}><b>{x.name}</b><p className={css.muted} style={{ margin: "4px 0" }}>{x.rule}</p></div>)}
        <p className={css.hint}>Semua angka berasal dari catatan yang sudah diverifikasi. Akun yang terbukti memanipulasi (akun ganda, bacaan otomatis) dikeluarkan dari papan.</p></div>
      <div className={css.panel}><h2 style={{ marginBottom: 6 }}>Identitasmu di papan</h2>
        {!me ? <p className={css.muted}><Link href="/auth/login">Masuk</Link> untuk melihat poinmu dan mengatur tampil sebagai nama, anonim, atau disembunyikan.</p> : <>
          <p className={css.muted}>Skor keseluruhanmu: <b>{Math.round(me.score)} poin</b>{Object.keys(me.parts).length ? " · " + Object.entries(me.parts).map(([k, v]) => `${BOARDS.find(x => x.key === k)?.name ?? k}: ${BOARDS.find(x => x.key === k)?.unit(Number(v)) ?? v}`).join(" · ") : ""}</p>
          <div role="radiogroup" aria-label="Privasi papan" style={{ display: "grid", gap: 8 }}>
            {PRIV.map(([k, l, d]) => <button key={k} type="button" role="radio" aria-checked={me.leaderboard_name === k} disabled={saving} onClick={() => void setPriv(k)} className={css.card}
              style={me.leaderboard_name === k ? { outline: "2px solid var(--accent, #2C5E9E)" } : undefined}><b>{l}</b><small className={css.muted}>{d}</small></button>)}</div>
          {msg && <p className={css.hint} role="status">{msg}</p>}</>}
      </div>
    </section>
  </main>;
}
