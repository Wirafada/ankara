"use client";
/** Galeri laporan penyaluran yang disetujui pemeriksa. Klik kartu → semua foto, penerima, lokasi umum, nominal/buku. */
import { useEffect, useRef, useState } from "react";
import { rupiah } from "@/lib/donasi";
import a from "../aksi.module.css";

type Row = { id: string; program: string; title: string; occurred: string; amount: number; books: number; recipient: string; location: string; description: string; photos: { src: string; caption: string }[]; photoCount?: number; decided_at: string };
export default function Gallery({ limit, program }: { limit?: number; program?: string }) {
  const [rows, set] = useState<Row[] | null | undefined>();
  const [open, setOpen] = useState<Row | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    fetch("/api/donasi/penyaluran" + (program ? "?program=" + program : "")).then(r => r.json()).then(j => set(j.rows)).catch(() => set(null));
  }, [program]);
  async function show(r: Row) {
    setOpen(r); dlg.current?.showModal();
    const j = await fetch("/api/donasi/penyaluran?id=" + r.id).then(x => x.json()).catch(() => null);
    if (j?.rows?.[0]) setOpen(j.rows[0]);
  }
  if (rows === undefined) return <p className={a.lead}>Memuat laporan…</p>;
  if (rows === null) return <p className={a.warn}>Laporan penyaluran belum bisa dimuat.</p>;
  if (!rows.length) return <p className={a.note}>Belum ada penyaluran yang disetujui. Laporan tampil di sini setelah penyelenggara mengunggah foto dan pemeriksa mencocokkannya dengan dana yang terverifikasi.</p>;
  return <>
    <div className={a.gallery}>{rows.slice(0, limit ?? rows.length).map(r => <button key={r.id} type="button" className={a.shot} onClick={() => show(r)}>
      {r.photos[0] && <img src={r.photos[0].src} alt={r.photos[0].caption || r.title} loading="lazy"/>}
      <div><small>{new Date(r.occurred).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} · {r.location}</small><b>{r.title}</b>
        <small>{r.amount ? rupiah(r.amount) : ""}{r.amount && r.books ? " · " : ""}{r.books ? r.books + " buku" : ""} → {r.recipient}{(r.photoCount ?? 1) > 1 ? ` · ${r.photoCount} foto` : ""}</small></div>
    </button>)}</div>
    <dialog ref={dlg} className={a.dlg} onClose={() => setOpen(null)} aria-labelledby="dlg-salur">
      {open && <div style={{ display: "grid", gap: 12 }}>
        <div className={a.row} style={{ justifyContent: "space-between" }}><h3 id="dlg-salur" style={{ margin: 0 }}>{open.title}</h3><button type="button" className={`${a.btn} ${a.ghost}`} onClick={() => dlg.current?.close()}>Tutup</button></div>
        <small className={a.lead}>{open.occurred} · {open.location} · penerima: {open.recipient}</small>
        <div className={a.row}><span className={a.chip} style={{ cursor: "default" }}>{rupiah(open.amount)}</span>{open.books > 0 && <span className={a.chip} style={{ cursor: "default" }}>{open.books} buku</span>}<span className={a.chip} style={{ cursor: "default" }}>✓ disetujui pemeriksa {open.decided_at?.slice(0, 10)}</span></div>
        <p style={{ whiteSpace: "pre-wrap" }}>{open.description}</p>
        <div className={a.photos}>{open.photos.map((p, i) => <figure key={i}><img src={p.src} alt={p.caption || `Foto ${i + 1}`}/>{p.caption && <figcaption>{p.caption}</figcaption>}</figure>)}</div>
      </div>}
    </dialog>
  </>;
}
