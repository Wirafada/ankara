"use client";
/** Status donasi untuk donatur: cara bayar (nominal persis + kode unik, salin nomor rekening, QRIS), unggah bukti, linimasa verifikasi.
 *  Butuh kode + token rahasia (tersimpan otomatis di perangkat yang membuat janji). */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Upload } from "lucide-react";
import Menu from "../../guest/Menu";
import { usePrefs } from "../../ui/prefs";
import "../../../../public/aset/tema/theme.css";
import base from "../../daerah/regional.module.css";
import { STATUS_LABEL, rupiah } from "@/lib/donasi";
import { MINE, shrinkPhoto } from "../kit";
import a from "../aksi.module.css";

type Res = { donation: { code: string; program: string; kind: string; amount: number | null; unique_add: number; total: number | null; books: number | null; method: string; donor_name: string | null; status: string; received_amount: number | null; received_books: number | null; reason: string | null; created_at: string; verified_at: string | null; expires_at: string | null; hasProof: boolean };
  channel: { kind: string; label: string; bank_name: string | null; account_name: string | null; account_number: string | null; qris_image: string | null; partner_url: string | null; note: string | null; status: string } | null; program: { title: string; book_dropoff: string | null } | null };
type Mine = { code: string; t: string; at: number; program: string };

function CopyBox({ label, value, display }: { label: string; value: string; display?: string }) {
  const [ok, setOk] = useState(false);
  return <div className={a.copy}><span><small className={a.lead} style={{ margin: 0 }}>{label}</small><br/><b>{display ?? value}</b></span>
    <button type="button" className={`${a.btn} ${a.ghost}`} onClick={async () => { try { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1500); } catch { /* izin */ } }}>{ok ? <><Check size={16}/>Disalin</> : <><Copy size={16}/>Salin</>}</button></div>;
}

export default function Status() {
  const { mode } = usePrefs();
  const [q, setQ] = useState<{ kode: string; t: string; baru: boolean } | null>(null);
  const [mine, setMine] = useState<Mine[]>([]);
  const [res, setRes] = useState<Res | null | undefined>();
  const [up, setUp] = useState<{ busy?: boolean; msg?: string; err?: string }>({});
  useEffect(() => {
    queueMicrotask(() => {
      const u = new URLSearchParams(location.search);
      try { setMine(JSON.parse(localStorage.getItem(MINE) || "[]")); } catch { /* kosong */ }
      const kode = u.get("kode") ?? "", t = u.get("t") ?? "";
      if (kode && t) setQ({ kode, t, baru: u.get("baru") === "1" }); else setRes(null);
    });
  }, []);
  const load = useCallback(async () => {
    if (!q) return;
    const r = await fetch(`/api/donasi/status?kode=${q.kode}&t=${encodeURIComponent(q.t)}`, { cache: "no-store" });
    setRes(r.ok ? await r.json() : null);
  }, [q]);
  useEffect(() => { queueMicrotask(() => void load()); }, [load]);

  async function upload(f: File) {
    if (!q) return;
    setUp({ busy: true });
    try {
      const proof = await shrinkPhoto(f, 1600, 1_400_000);
      const r = await fetch("/api/donasi/bukti", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kode: q.kode, t: q.t, proof }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error || "Gagal mengunggah bukti.");
      setUp({ msg: "Bukti terkirim. Pengurus akan mencocokkan dengan mutasi rekening." }); void load();
    } catch (e) { setUp({ err: (e as Error).message }); }
  }

  const d = res?.donation, c = res?.channel;
  const steps = d ? [
    ["Janji dibuat", new Date(d.created_at).toLocaleString("id-ID"), true],
    [d.kind === "dana" ? "Bukti transfer diunggah" : "Buku dikirim ke titik kumpul", d.hasProof ? "sudah" : "menunggu", d.hasProof || d.status === "terverifikasi"],
    [d.status === "ditolak" ? "Ditolak pengurus" : "Diverifikasi pengurus", d.status === "terverifikasi" ? new Date(d.verified_at!).toLocaleString("id-ID") + (d.received_amount ? ` · diterima ${rupiah(d.received_amount)}` : d.received_books !== null ? ` · ${d.received_books} buku diterima` : "") : d.status === "ditolak" ? (d.reason ?? "") : "menunggu", d.status === "terverifikasi"],
    ["Disalurkan & dilaporkan", "lihat Laporan penyaluran program", false],
  ] as [string, string, boolean][] : [];
  const late = d?.expires_at && new Date(d.expires_at) < new Date();

  return <main className={base.page} data-mode={mode}><Menu/>
    <div className="ankara-home"><div className={a.wrap} style={{ maxWidth: 760 }}>
      <nav style={{ fontSize: 14, marginBottom: 12 }}><Link href="/donasi">← Aksi ANKARA</Link></nav>
      {res === undefined && <p>Memuat status…</p>}
      {res === null && <section className={a.sheet}>
        <h1 style={{ margin: 0, fontSize: 26 }}>Status donasi</h1>
        {q ? <p className={a.warn}>Kode atau token tidak cocok. Buka tautan status dari perangkat yang membuat janji.</p> : null}
        {mine.length ? <><p className={a.lead}>Donasi yang dibuat di perangkat ini:</p>
          <div className={a.methods}>{mine.map(m => <a key={m.code} className={a.method} href={`/donasi/status?kode=${m.code}&t=${encodeURIComponent(m.t)}`}><span className={a.mIcon}>#</span><span><b>{m.code}</b><br/><small>{new Date(m.at).toLocaleString("id-ID")} · {m.program}</small></span><span/></a>)}</div></>
          : <p className={a.lead}>Belum ada donasi dari perangkat ini. Status hanya bisa dibuka dengan tautan rahasia yang muncul saat janji dibuat.</p>}
      </section>}
      {d && <section className={a.sheet} aria-live="polite">
        {q?.baru && d.status === "menunggu_bayar" && <div className={a.success}><div className={a.check}><Check size={40}/></div><h1 style={{ margin: 0, fontSize: 26 }}>Janji donasi dibuat</h1><p className={a.lead} style={{ margin: 0 }}>Simpan halaman ini. Tautannya rahasia dan sudah tersimpan di perangkat ini.</p></div>}
        <div className={a.row} style={{ justifyContent: "space-between" }}><b style={{ fontSize: 20 }}>{d.code}</b><span className={a.chip} style={{ cursor: "default" }}>{STATUS_LABEL[d.status]}</span></div>
        <div className={a.line}><span>Program</span><b>{res!.program?.title}</b></div>

        {d.kind === "dana" && ["menunggu_bayar", "menunggu_verifikasi", "kedaluwarsa"].includes(d.status) && c && <>
          {c.status !== "aktif" && <p className={a.warn}>Metode ini sudah dinonaktifkan pengurus. Jangan transfer; buat janji baru.</p>}
          {c.status === "aktif" && c.kind === "bank" && <>
            <p>Transfer <b>persis</b> sejumlah ini (termasuk kode unik) supaya cepat dicocokkan:</p>
            <CopyBox label={`Total transfer (donasi ${rupiah(d.amount!)} + kode unik ${d.unique_add})`} value={String(d.total)} display={rupiah(d.total!)}/>
            <CopyBox label={`${c.bank_name} · a.n. ${c.account_name}`} value={(c.account_number ?? "").replace(/\D/g, "")} display={c.account_number ?? ""}/>
          </>}
          {c.status === "aktif" && c.kind === "qris" && <><p>Pindai QRIS berikut dan bayar <b>{rupiah(d.amount!)}</b>:</p><img className={a.qris} src={c.qris_image!} alt={`QRIS ${c.account_name}`}/></>}
          {c.status === "aktif" && c.kind === "mitra" && <p>Selesaikan pembayaran di halaman mitra: <a href={c.partner_url!} target="_blank" rel="noopener noreferrer">{c.label} ↗</a>. Lalu unggah bukti di bawah.</p>}
          {c.note && <small className={a.lead}>{c.note}</small>}
          {d.expires_at && d.status === "menunggu_bayar" && <small className={a.lead}>Batas waktu: {new Date(d.expires_at).toLocaleString("id-ID")}{late ? " (sudah lewat: buat janji baru bila belum transfer)" : ""}</small>}
          <label className={`${a.btn} ${a.btnGreen}`} style={{ position: "relative" }} aria-disabled={up.busy}><Upload size={18}/>{up.busy ? "Mengunggah…" : d.hasProof ? "Ganti bukti transfer" : "Unggah bukti transfer"}
            <input type="file" accept="image/jpeg,image/png,image/webp" disabled={up.busy} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }}/></label>
          <small className={a.lead}>Tutupi saldo dan nomor rekeningmu sebelum mengunggah bila tidak ingin terlihat pengurus.</small>
        </>}
        {d.kind === "buku" && !["terverifikasi", "ditolak"].includes(d.status) && <p className={a.note}>Kirim/antar <b>{d.books} buku</b> ke titik kumpul: <b>{res!.program?.book_dropoff ?? "akan diumumkan pengurus di halaman ini"}</b>. Tulis kode <b>{d.code}</b> di paket. Pengurus mencatat jumlah buku yang benar-benar diterima.</p>}
        {up.msg && <p className={a.note} role="status">{up.msg}</p>}
        {up.err && <p className={a.err} role="alert">{up.err}</p>}

        <ol className={a.timeline}>{steps.map(([t, s, done]) => <li key={t} data-done={done}><span className={a.dot}>{done ? <Check size={14}/> : "·"}</span><span><b>{t}</b><br/><small className={a.lead}>{s}</small></span></li>)}</ol>
        <p className={a.row}><Link href="/donasi/penyaluran">Laporan penyaluran →</Link><button type="button" className={`${a.btn} ${a.ghost}`} onClick={() => void load()}>Muat ulang status</button></p>
      </section>}
    </div></div>
  </main>;
}
