"use client";
/** Tampilan pembaca: dipakai pratinjau di Ruang tulis dan halaman /baca/tulisan. Iklan UMKM mitra tampil tenang (ditandai,
 *  bukan pop-up, bisa disembunyikan) dan hanya bila aturan penulis mengizinkan. Ada tombol laporan ke moderator/pengembang. */
import { useEffect, useRef, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { BadgeCheck, Flag, X } from "lucide-react";
import { FONTS, type FontKey } from "@/lib/tulisan/schema";
import PostBody from "./PostBody";
import k from "./kit.module.css";

export type PostLike = { title: string; synopsis?: string | null; cover?: string | null; coverAlt?: string | null; coverCredit?: string | null; content: JSONContent; font: FontKey; adsMode?: string; words?: number; published?: string | null };
type Ad = { id: number; name: string; tagline: string | null; url: string | null; image_url: string | null };

/** Iklan tampil bila: penulis belum terverifikasi (iklan platform), atau penulis terverifikasi memilih personal/donasi. */
export const showsAds = (adsMode?: string) => adsMode !== "none";

function AdSlot({ ads, slot, onSeen, preview }: { ads: Ad[]; slot: number; onSeen?: () => void; preview?: boolean }) {
  const [hidden, setHidden] = useState(false);
  const seen = useRef(false);
  const ref = useRef<HTMLDivElement>(null);
  const ad = ads.length ? ads[slot % ads.length] : null;
  useEffect(() => {
    if (!onSeen || !ref.current || seen.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen.current) { seen.current = true; onSeen(); io.disconnect(); } }, { threshold: .6 });
    io.observe(ref.current); return () => io.disconnect();
  }, [onSeen]);
  if (hidden) return null;
  const inner = <>
    {ad?.image_url ? <img src={ad.image_url} alt="" loading="lazy"/> : <span className={k.adMark} aria-hidden="true">UMKM</span>}
    <span><small>Iklan · UMKM mitra{preview ? " (pratinjau)" : ""}</small>{ad ? <><b>{ad.name}</b>{ad.tagline && <> · {ad.tagline}</>}</> : "Ruang ini disediakan untuk UMKM mitra ANKARA. Belum ada mitra yang tayang."}</span>
  </>;
  return <div ref={ref} style={{ position: "relative" }}>
    {ad?.url ? <a className={k.ad} href={ad.url} target="_blank" rel="sponsored noopener noreferrer">{inner}</a> : <div className={k.ad}>{inner}</div>}
    <button type="button" className={k.adX} aria-label="Sembunyikan iklan ini" onClick={() => setHidden(true)}><X size={16}/></button>
  </div>;
}

function Body({ content, font, size, ads, onSeen, preview }: { content: JSONContent; font: FontKey; size: number; ads: Ad[] | null; onSeen?: () => void; preview?: boolean }) {
  const nodes = content.content ?? [];
  if (!ads || nodes.length < 8) return <>{<PostBody content={content} font={font} size={size}/>}{ads && <AdSlot ads={ads} slot={0} onSeen={onSeen} preview={preview}/>}</>;
  const half = Math.floor(nodes.length / 2);
  return <>
    <PostBody content={{ type: "doc", content: nodes.slice(0, half) }} font={font} size={size}/>
    <AdSlot ads={ads} slot={0} onSeen={onSeen} preview={preview}/>
    <PostBody content={{ type: "doc", content: nodes.slice(half) }} font={font} size={size}/>
    <AdSlot ads={ads} slot={1} preview={preview}/>
  </>;
}

function Head({ p, author, verified, avatar }: { p: PostLike; author: string; verified: boolean; avatar?: string | null }) {
  return <>
    {p.cover && <figure style={{ margin: "0 0 18px" }}><div className={k.cover}><img src={p.cover} alt={p.coverAlt ?? ""}/></div>{p.coverCredit && <figcaption className={k.status}>{p.coverCredit}</figcaption>}</figure>}
    <h1 className={k.title} style={{ fontFamily: FONTS[p.font] }}>{p.title || "Tanpa judul"}</h1>
    {p.synopsis && <p className={k.synopsis} style={{ fontFamily: FONTS[p.font], marginTop: 10 }}>{p.synopsis}</p>}
    <div className={k.byline}>
      <span className={k.av}>{avatar ? <img src={avatar} alt=""/> : author.slice(0, 1).toUpperCase()}</span>
      <span><b>{author}</b> {verified && <span className={k.badge} title="Penulis terverifikasi ANKARA"><BadgeCheck size={12}/>Terverifikasi</span>}<br/>
        {p.published ? new Date(p.published).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) + " · " : ""}±{Math.max(1, Math.round((p.words ?? 200) / 200))} mnt baca</span>
    </div>
  </>;
}

export function PostPreview({ doc, author, verified, size, words }: { doc: { title: string; synopsis: string; synMode: string; cover: string; coverAlt: string; coverCredit: string; content: JSONContent; font: FontKey; adsMode: string }; author: string; verified: boolean; size: number; words: number }) {
  const p: PostLike = { ...doc, synopsis: doc.synMode === "sembunyi" ? "" : doc.synopsis };
  return <article className={k.reader}>
    <p className={k.note}>Pratinjau sudut pandang pembaca. Begini tulisanmu tampil di Ruang baca setelah disetujui moderator.</p>
    <Head p={{ ...p, words }} author={author} verified={verified}/>
    <Body content={doc.content} font={doc.font} size={size} ads={showsAds(verified ? doc.adsMode : "platform") ? [] : null} preview/>
  </article>;
}

const REASONS: [string, string][] = [["hoaks", "Hoaks / informasi keliru"], ["kebencian", "Ujaran kebencian / SARA"], ["plagiat", "Plagiat / melanggar hak cipta"], ["data-pribadi", "Membuka data pribadi"], ["iklan", "Iklan menyesatkan"], ["teknis", "Masalah teknis (tampilan, rumus, grafik)"], ["lainnya", "Lainnya"]];
export function PostReader({ id, post, author }: { id: string; post: PostLike; author: { name: string; avatar: string | null; verified: boolean } }) {
  const [size, setSize] = useState(19), [width, setWidth] = useState(740);
  const [font, setFont] = useState<FontKey>(post.font);
  const [ads, setAds] = useState<Ad[] | null>(null);
  const [open, setOpen] = useState(false);
  const [rep, setRep] = useState({ reason: "hoaks", note: "", sent: "", err: "" });
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem("ankara.baca.tampilan") || "{}"); if (v.size) queueMicrotask(() => { setSize(v.size); setWidth(v.width ?? 740); }); } catch { /* kosong */ }
    try { const k = "ankara.dibaca." + id; if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, "1"); void fetch(`/api/tulisan/${id}/baca`, { method: "POST" }); } } catch { /* privat */ }
    if (!showsAds(post.adsMode)) return;
    fetch("/api/iklan").then(r => r.json()).then(j => setAds(j.ads ?? [])).catch(() => setAds([]));
  }, [post.adsMode, id]);
  useEffect(() => { try { localStorage.setItem("ankara.baca.tampilan", JSON.stringify({ size, width })); } catch { /* penuh */ } }, [size, width]);
  useEffect(() => { const d = dlg.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  async function report() {
    const target = rep.reason === "teknis" ? "pengembang" : "moderator";
    try {
      const r = await fetch(`/api/tulisan/${id}/laporan`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ target, reason: rep.reason, note: rep.note.trim() || undefined }) });
      if (!r.ok) throw Error(r.status === 429 ? "Terlalu banyak laporan dari jaringan ini. Coba lagi nanti." : "Laporan gagal dikirim.");
      setRep({ ...rep, sent: `Terima kasih. Laporan diteruskan ke ${target}.`, err: "" });
    } catch (e) { setRep({ ...rep, err: (e as Error).message }); }
  }
  return <article className={k.reader} style={{ ["--read-width" as string]: width + "px" }}>
    <div className={k.readerTop} role="group" aria-label="Tampilan baca">
      <select className={k.select} aria-label="Huruf" value={font} onChange={e => setFont(e.target.value as FontKey)}>
        <option value="serif">Serif</option><option value="sans">Sans</option><option value="mono">Mono</option><option value="klasik">Klasik</option></select>
      <button type="button" className={k.tb} aria-label="Perkecil huruf" onClick={() => setSize(s => Math.max(15, s - 1))}>A−</button>
      <button type="button" className={k.tb} aria-label="Perbesar huruf" onClick={() => setSize(s => Math.min(26, s + 1))}>A+</button>
      <button type="button" className={k.tb} aria-label={width > 740 ? "Kolom sempit" : "Kolom lebar"} onClick={() => setWidth(w => w > 740 ? 680 : 900)}>{width > 740 ? "⇥⇤" : "⇤⇥"}</button>
    </div>
    <Head p={post} author={author.name} verified={author.verified} avatar={author.avatar}/>
    <Body content={post.content} font={font} size={size} ads={ads} onSeen={() => { void fetch(`/api/tulisan/${id}/iklan`, { method: "POST" }); }}/>
    <div className={k.reportBar}>
      <span className={k.status}>Isi tulisan adalah tanggung jawab penulis dan sudah ditinjau moderator ANKARA.</span>
      <button type="button" className={`${k.btn} ${k.ghost}`} onClick={() => { setRep({ reason: "hoaks", note: "", sent: "", err: "" }); setOpen(true); }}><Flag size={15}/>Laporkan</button>
    </div>
    <dialog ref={dlg} className={k.dlg} onClose={() => setOpen(false)} aria-labelledby="dlg-rep">
      <h3 id="dlg-rep">Laporkan tulisan</h3>
      {rep.sent ? <><p className={k.note} role="status">{rep.sent}</p><div className={k.dlgRow}><button type="button" className={k.btn} onClick={() => setOpen(false)}>Tutup</button></div></> :
        <div className={k.dlgGrid}>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 6 }}><legend className={k.status}>Alasan (masalah teknis diteruskan ke pengembang, lainnya ke moderator)</legend>
            {REASONS.map(([v, l]) => <label key={v} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14.5 }}><input type="radio" name="r" checked={rep.reason === v} onChange={() => setRep({ ...rep, reason: v })}/>{l}</label>)}</fieldset>
          <label className={k.field}>Keterangan (opsional)<textarea rows={3} maxLength={1000} value={rep.note} onChange={e => setRep({ ...rep, note: e.target.value })} placeholder="Bagian mana dan kenapa; tautan bukti bila ada"/></label>
          {rep.err && <p className={k.warn} role="alert">{rep.err}</p>}
          <div className={k.dlgRow}><button type="button" className={`${k.btn} ${k.ghost}`} onClick={() => setOpen(false)}>Batal</button><button type="button" className={k.btn} onClick={report}>Kirim laporan</button></div>
        </div>}
    </dialog>
  </article>;
}
