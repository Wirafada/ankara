"use client";
/** Transparansi penyaluran: semua laporan yang disetujui, bisa disaring per program. */
import Link from "next/link";
import { useEffect, useState } from "react";
import Menu from "../../guest/Menu";
import { usePrefs } from "../../ui/prefs";
import "../../../../public/aset/tema/theme.css";
import base from "../../daerah/regional.module.css";
import { rupiah } from "@/lib/donasi";
import { EMPTY, usePublic } from "../kit";
import Gallery from "./Gallery";
import a from "../aksi.module.css";

export default function Penyaluran() {
  const { mode } = usePrefs();
  const d = usePublic();
  const [program, setProgram] = useState("");
  useEffect(() => { queueMicrotask(() => setProgram(new URLSearchParams(location.search).get("program") ?? "")); }, []);
  const t = program && d ? d.totals[program] ?? EMPTY : null;
  return <main className={base.page} data-mode={mode}><Menu/>
    <div className="ankara-home"><div className={a.wrap}>
      <nav style={{ fontSize: 14 }}><Link href="/donasi">← Aksi ANKARA</Link></nav>
      <h1 style={{ marginTop: 10 }}>Laporan penyaluran</h1>
      <p className={a.lead}>Setiap laporan diunggah penyelenggara (foto, penerima, lokasi umum, nota) lalu disetujui pemeriksa yang berbeda. Sistem menolak penyaluran yang melebihi dana atau buku yang sudah diterima.</p>
      <div className={a.chips} role="group" aria-label="Program">
        <button type="button" className={a.chip} aria-pressed={!program} onClick={() => setProgram("")}>Semua</button>
        {d?.programs.map(p => <button key={p.slug} type="button" className={a.chip} aria-pressed={program === p.slug} onClick={() => setProgram(p.slug)}>{p.title}</button>)}
      </div>
      {t && <div className={a.stats} style={{ marginTop: 16, padding: 0 }}>
        <div className={a.stat}><b>{rupiah(t.money)}</b><small>dana terverifikasi</small></div>
        <div className={a.stat}><b>{rupiah(t.outMoney)}</b><small>disalurkan</small></div>
        <div className={a.stat}><b>{rupiah(t.money - t.outMoney)}</b><small>saldo belum disalurkan</small></div>
        <div className={a.stat}><b>{t.books - t.outBooks} / {t.books}</b><small>buku belum / sudah diterima</small></div>
      </div>}
      <div style={{ marginTop: 20 }}><Gallery key={program} program={program || undefined}/></div>
    </div></div>
  </main>;
}
