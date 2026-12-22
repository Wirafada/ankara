"use client";
/** Konsol pengurus donasi. Admin & pemeriksa: verifikasi, catat donasi manual, rekening/QRIS, program, rekap, riwayat, log.
 *  Penyelenggara: unggah laporan penyaluran berfoto. Aturan "pembuat ≠ pemeriksa" dan batas saldo ditegakkan database. */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Menu from "../../guest/Menu";
import { usePrefs } from "../../ui/prefs";
import "../../../../public/aset/tema/theme.css";
import base from "../../daerah/regional.module.css";
import { STATUS_LABEL, parseRupiah, rupiah, type Program, type Totals } from "@/lib/donasi";
import { shrinkPhoto } from "../kit";
import a from "../aksi.module.css";

type Tab = "donasi" | "manual" | "penyaluran" | "rekening" | "program" | "rekap" | "riwayat" | "log";
const TABS: [Tab, string][] = [["donasi", "Verifikasi"], ["manual", "Catat manual"], ["penyaluran", "Penyaluran"], ["rekening", "Rekening & QRIS"], ["program", "Program"], ["rekap", "Rekap"], ["riwayat", "Riwayat"], ["log", "Log audit"]];
type Row = Record<string, unknown> & { id: string };
async function tok() { try { const { createClient } = await import("@/lib/supabase"); return (await createClient().auth.getSession()).data.session?.access_token ?? null; } catch { return null; } }
async function call(method: "GET" | "POST", qs: string, body?: object) {
  const t = await tok(); if (!t) throw Error("Masuk akun dulu.");
  const r = await fetch("/api/donasi/kelola" + qs, { method, headers: { Authorization: "Bearer " + t, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(j.error || (r.status === 401 ? "Masuk dengan akun pengurus." : r.status === 403 ? "Peranmu tidak punya akses ke bagian ini." : "Permintaan gagal."));
  return j;
}
const num = (s: string) => { const n = parseRupiah(s); return Number.isFinite(n) ? n : NaN; };

export default function Kelola() {
  const { mode } = usePrefs();
  const [tab, setTab] = useState<Tab>("donasi");
  const [data, setData] = useState<{ me?: string; role?: string; rows?: Row[]; totals?: Record<string, Totals> | null; byMethod?: Record<string, number>; byDay?: Record<string, number> } | null>(null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [busy, setBusy] = useState(false);
  const [proof, setProof] = useState<string | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);

  const load = useCallback(async (t: Tab) => {
    setData(null);
    try { setData(t === "manual" ? {} : await call("GET", "?tab=" + t)); } catch (e) { setMsg({ err: (e as Error).message }); setData({}); }
  }, []);
  useEffect(() => { queueMicrotask(() => void load(tab)); }, [tab, load]);
  useEffect(() => { fetch("/api/donasi").then(r => r.json()).then(j => setPrograms(j.programs ?? [])).catch(() => {}); }, []);
  async function act(body: object, ok: string) {
    if (busy) return; setBusy(true); setMsg({});
    try { await call("POST", "", body); setMsg({ ok }); await load(tab); } catch (e) { setMsg({ err: (e as Error).message }); } finally { setBusy(false); }
  }
  async function showProof(id: string) { setProof(null); dlg.current?.showModal(); try { const j = await call("GET", "?tab=bukti&id=" + id); setProof(j.proof ?? "kosong"); } catch { setProof("gagal"); } }
  async function csv() {
    const t = await tok(); if (!t) return;
    const r = await fetch("/api/donasi/kelola?tab=riwayat&format=csv", { headers: { Authorization: "Bearer " + t } });
    if (!r.ok) { setMsg({ err: "Ekspor gagal." }); return; }
    const u = URL.createObjectURL(await r.blob()), el = document.createElement("a"); el.href = u; el.download = `ankara-donasi-${new Date().toISOString().slice(0, 10)}.csv`; el.click(); setTimeout(() => URL.revokeObjectURL(u), 1500);
  }
  const title = (slug: unknown) => programs.find(p => p.slug === slug)?.title ?? String(slug);

  return <main className={base.page} data-mode={mode}><Menu/>
    <div className="ankara-home"><div className={a.wrap}>
      <nav style={{ fontSize: 14 }}><Link href="/donasi">← Aksi ANKARA</Link></nav>
      <h1 style={{ marginTop: 8 }}>Konsol pengurus donasi</h1>
      <p className={a.lead}>Setiap tombol di sini tercatat di log audit. Donasi manual, penyaluran, dan rekening baru wajib dikonfirmasi pengurus lain.</p>
      <div className={a.tabs} role="tablist">{TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={a.chip} aria-pressed={tab === k} onClick={() => { setMsg({}); setTab(k); }}>{l}</button>)}</div>
      {msg.ok && <p className={a.note} role="status">{msg.ok}</p>}
      {msg.err && <p className={a.err} role="alert">{msg.err}{/Masuk/.test(msg.err) && <> <Link href="/auth/login">Masuk</Link></>}</p>}
      {!data ? <p>Memuat…</p> : <>
        {tab === "donasi" && <Verify rows={data.rows ?? []} me={data.me} title={title} busy={busy} act={act} showProof={showProof}/>}
        {tab === "manual" && <Manual programs={programs} busy={busy} act={act}/>}
        {tab === "penyaluran" && <Distribute rows={data.rows ?? []} me={data.me} role={data.role} programs={programs} title={title} busy={busy} act={act}/>}
        {tab === "rekening" && <Channels rows={data.rows ?? []} me={data.me} busy={busy} act={act}/>}
        {tab === "program" && <Programs rows={(data.rows ?? []) as unknown as Program[]} totals={data.totals ?? null} busy={busy} act={act}/>}
        {tab === "rekap" && <Recap data={data} title={title} csv={csv}/>}
        {tab === "riwayat" && <><button type="button" className={`${a.btn} ${a.ghost}`} onClick={csv}>Unduh CSV</button>
          <div className={a.tblWrap} style={{ marginTop: 10 }}><table className={a.tbl}><thead><tr><th>Kode</th><th>Program</th><th>Status</th><th>Dijanjikan</th><th>Diterima</th><th>Donatur</th><th>Waktu</th></tr></thead>
            <tbody>{(data.rows ?? []).map(r => <tr key={r.id}><td>{String(r.code)}</td><td>{title(r.program)}</td><td>{STATUS_LABEL[String(r.status)]}{r.reason ? <><br/><small>{String(r.reason)}</small></> : null}</td>
              <td>{r.kind === "dana" ? rupiah(Number(r.amount) + Number(r.unique_add)) : r.books + " buku"}</td><td>{r.received_amount ? rupiah(Number(r.received_amount)) : r.received_books !== null && r.received_books !== undefined ? r.received_books + " buku" : "—"}</td>
              <td>{String(r.donor_name ?? "—")}<br/><small>{String(r.donor_contact ?? "")}</small></td><td><small>{String(r.verified_at ?? r.created_at).slice(0, 16).replace("T", " ")}</small></td></tr>)}</tbody></table></div></>}
        {tab === "log" && <div className={a.tblWrap}><table className={a.tbl}><thead><tr><th>Waktu</th><th>Aksi</th><th>Objek</th><th>Rincian</th></tr></thead>
          <tbody>{(data.rows ?? []).map((r, i) => <tr key={i}><td><small>{String(r.at).slice(0, 19).replace("T", " ")}</small></td><td>{String(r.action)}</td><td>{String(r.entity)} · {String(r.entity_id).slice(0, 12)}</td><td><small>{JSON.stringify(r.detail)}</small></td></tr>)}</tbody></table></div>}
      </>}
      <dialog ref={dlg} className={a.dlg} aria-label="Bukti transfer"><div className={a.row} style={{ justifyContent: "space-between" }}><b>Bukti</b><button type="button" className={`${a.btn} ${a.ghost}`} onClick={() => dlg.current?.close()}>Tutup</button></div>
        {proof === null ? <p>Memuat…</p> : proof.startsWith("data:image") ? <img src={proof} alt="Bukti transfer" style={{ maxWidth: "100%", marginTop: 10 }}/> : <p>Tidak ada bukti.</p>}</dialog>
    </div></div>
  </main>;
}

type Act = (body: object, ok: string) => Promise<void>;
function Verify({ rows, me, title, busy, act, showProof }: { rows: Row[]; me?: string; title: (s: unknown) => string; busy: boolean; act: Act; showProof: (id: string) => void }) {
  const [got, setGot] = useState<Record<string, string>>({}), [why, setWhy] = useState<Record<string, string>>({});
  if (!rows.length) return <p className={a.note}>Tidak ada donasi yang menunggu.</p>;
  return <div style={{ display: "grid", gap: 12 }}>{rows.map(r => {
    const expect = r.kind === "dana" ? Number(r.amount) + Number(r.unique_add) : Number(r.books);
    const v = got[r.id] ?? (r.kind === "dana" ? expect.toLocaleString("id-ID") : String(expect));
    const n = r.kind === "dana" ? num(v) : Number(v);
    const mine = r.source === "manual" && r.created_by === me;
    return <article key={r.id} className={a.sheet} style={{ gap: 8 }}>
      <div className={a.row} style={{ justifyContent: "space-between" }}><b>{String(r.code)} · {title(r.program)}</b><span className={a.chip} style={{ cursor: "default" }}>{STATUS_LABEL[String(r.status)]} · {String(r.source)} · {String(r.method)}</span></div>
      <div className={a.line}><span>Harus diterima</span><b>{r.kind === "dana" ? `${rupiah(expect)} (${rupiah(Number(r.amount))} + kode ${r.unique_add})` : `${expect} buku`}</b></div>
      <div className={a.line}><span>Donatur</span><span>{String(r.donor_name ?? "Anonim")} · {String(r.donor_contact ?? "tanpa kontak")}{r.show_name ? " · tampil publik" : ""}</span></div>
      {!!r.book_note && <div className={a.line}><span>Catatan</span><span>{String(r.book_note)}</span></div>}
      <div className={a.line}><span>Dibuat</span><span>{String(r.created_at).slice(0, 16).replace("T", " ")}</span></div>
      {mine ? <p className={a.warn}>Kamu yang mencatat donasi ini. Verifikasi harus dilakukan pengurus lain.</p> : <>
        <div className={a.row}>
          {!!r.hasProof && <button type="button" className={`${a.btn} ${a.ghost}`} onClick={() => showProof(r.id)}>Lihat bukti</button>}
          <label className={a.field} style={{ flex: 1, minWidth: 180 }}>{r.kind === "dana" ? "Nominal yang benar-benar masuk (sesuai mutasi)" : "Jumlah buku yang diterima"}
            <input inputMode="numeric" value={v} aria-invalid={!(n > 0 || (r.kind === "buku" && n === 0))} onChange={e => setGot({ ...got, [r.id]: e.target.value })}/></label>
        </div>
        {Number.isFinite(n) && n !== expect && <p className={a.warn}>Berbeda dari yang dijanjikan ({r.kind === "dana" ? rupiah(expect) : expect + " buku"}). Pastikan mutasi sudah dicek; nilai yang dicatat adalah yang benar-benar masuk.</p>}
        <label className={a.field}>Alasan (wajib bila menolak)<input value={why[r.id] ?? ""} maxLength={300} onChange={e => setWhy({ ...why, [r.id]: e.target.value })} placeholder="mis. tidak ada mutasi sesuai nominal"/></label>
        <div className={a.row}>
          <button type="button" className={`${a.btn} ${a.btnGreen}`} disabled={busy || !(Number.isFinite(n) && (n > 0 || (r.kind === "buku" && n >= 0)))} onClick={() => { if (confirm(`Verifikasi ${r.code}: ${r.kind === "dana" ? rupiah(n) : n + " buku"} diterima? Tidak bisa diubah setelahnya.`)) void act({ action: "verify", id: r.id, decision: "terverifikasi", ...(r.kind === "dana" ? { amount: n } : { books: n }), reason: why[r.id] || undefined }, `${r.code} terverifikasi.`); }}>Verifikasi</button>
          <button type="button" className={`${a.btn} ${a.ghost}`} disabled={busy || (why[r.id] ?? "").trim().length < 5} onClick={() => void act({ action: "verify", id: r.id, decision: "ditolak", reason: why[r.id] }, `${r.code} ditolak.`)}>Tolak</button>
        </div></>}
    </article>; })}</div>;
}

function Manual({ programs, busy, act }: { programs: Program[]; busy: boolean; act: Act }) {
  const [f, setF] = useState({ program: "", kind: "dana", amount: "", books: "", method: "tunai", donorName: "", donorContact: "", showName: false, message: "", reference: "" });
  const [proof, setProof] = useState(""), [err, setErr] = useState("");
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  async function submit() {
    const amount = num(f.amount), books = Number(f.books);
    if (!f.program) return setErr("Pilih program.");
    if (f.kind === "dana" && !(amount > 0)) return setErr("Isi nominal yang benar.");
    if (f.kind === "buku" && !(books > 0)) return setErr("Isi jumlah buku.");
    if (f.reference.trim().length < 4) return setErr("Isi referensi (no. kuitansi / berita acara / mutasi).");
    setErr("");
    await act({ action: "manual", program: f.program, kind: f.kind, amount: f.kind === "dana" ? amount : undefined, books: f.kind === "buku" ? books : undefined, method: f.kind === "buku" ? "barang" : f.method,
      donorName: f.donorName || undefined, donorContact: f.donorContact || undefined, showName: f.showName, message: f.message || undefined, reference: f.reference, proof: proof || undefined }, "Tercatat. Minta pengurus lain memverifikasi di tab Verifikasi.");
    setF({ ...f, amount: "", books: "", donorName: "", donorContact: "", message: "", reference: "" }); setProof("");
  }
  return <section className={a.sheet} style={{ maxWidth: 720 }}>
    <p className={a.note}>Untuk donasi tunai, transfer yang masuk tanpa janji online, atau buku yang diantar langsung. Catatan ini <b>belum dihitung</b> sampai diverifikasi pengurus lain.</p>
    <label className={a.field}>Program<select value={f.program} onChange={e => set({ program: e.target.value })}><option value="">Pilih</option>{programs.map(p => <option key={p.slug} value={p.slug}>{p.title}</option>)}</select></label>
    <div className={a.chips}>{["dana", "buku"].map(k => <button key={k} type="button" className={a.chip} aria-pressed={f.kind === k} onClick={() => set({ kind: k })}>{k === "dana" ? "Uang" : "Buku"}</button>)}</div>
    {f.kind === "dana" ? <><label className={a.field}>Nominal (rupiah)<input inputMode="numeric" value={f.amount} onChange={e => set({ amount: e.target.value })}/></label>
      <label className={a.field}>Cara terima<select value={f.method} onChange={e => set({ method: e.target.value })}><option value="tunai">Tunai</option><option value="bank">Transfer bank</option><option value="qris">QRIS</option></select></label></>
      : <label className={a.field}>Jumlah buku<input inputMode="numeric" value={f.books} onChange={e => set({ books: e.target.value.replace(/\D/g, "") })}/></label>}
    <label className={a.field}>Referensi bukti (no. kuitansi / berita acara / baris mutasi)<input value={f.reference} maxLength={120} onChange={e => set({ reference: e.target.value })}/></label>
    <label className={a.field}>Nama donatur (opsional)<input value={f.donorName} maxLength={80} onChange={e => set({ donorName: e.target.value })}/></label>
    <label className={a.field}>Kontak (opsional)<input value={f.donorContact} maxLength={120} onChange={e => set({ donorContact: e.target.value })}/></label>
    <label style={{ display: "flex", gap: 8, fontSize: 14 }}><input type="checkbox" checked={f.showName} onChange={e => set({ showName: e.target.checked })}/>Donatur setuju namanya tampil publik</label>
    <label className={a.field}>Foto kuitansi/bukti (opsional)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => { const x = e.target.files?.[0]; if (!x) return; try { setProof(await shrinkPhoto(x, 1600, 1_400_000)); } catch (z) { setErr((z as Error).message); } }}/></label>
    {err && <p className={a.err} role="alert">{err}</p>}
    <button type="button" className={`${a.btn} ${a.btnGreen}`} disabled={busy} onClick={submit}>Simpan catatan</button>
  </section>;
}

function Distribute({ rows, me, role, programs, title, busy, act }: { rows: Row[]; me?: string; role?: string; programs: Program[]; title: (s: unknown) => string; busy: boolean; act: Act }) {
  const [f, setF] = useState({ program: "", title: "", occurred: new Date().toISOString().slice(0, 10), amount: "", books: "", recipient: "", location: "", description: "" });
  const [photos, setPhotos] = useState<{ src: string; caption: string }[]>([]);
  const [agree, setAgree] = useState(false), [err, setErr] = useState(""), [why, setWhy] = useState<Record<string, string>>({});
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  const reviewer = role === "admin" || role === "reviewer";
  async function submit() {
    const amount = f.amount ? num(f.amount) : 0, books = Number(f.books || 0);
    if (!f.program || f.title.trim().length < 5 || f.recipient.trim().length < 3 || f.location.trim().length < 3 || f.description.trim().length < 20) return setErr("Lengkapi program, judul, penerima, lokasi, dan uraian (min. 20 huruf).");
    if (!(amount >= 0) || !(books >= 0) || (amount === 0 && books === 0)) return setErr("Isi nominal atau jumlah buku yang disalurkan.");
    if (!photos.length) return setErr("Unggah minimal satu foto.");
    if (!agree) return setErr("Centang pernyataan privasi foto.");
    setErr("");
    await act({ action: "distribution_create", ...f, amount, books, photos }, "Laporan terkirim. Menunggu persetujuan pemeriksa.");
    setPhotos([]); setAgree(false);
  }
  return <div style={{ display: "grid", gap: 18 }}>
    <section className={a.sheet}>
      <h2 style={{ margin: 0, fontSize: 20 }}>Unggah laporan penyaluran</h2>
      <p className={a.lead} style={{ margin: 0 }}>Foto saat dana dicairkan, barang dibeli, dan bantuan diserahkan. Sertakan foto nota bila ada.</p>
      <label className={a.field}>Program<select value={f.program} onChange={e => set({ program: e.target.value })}><option value="">Pilih</option>{programs.map(p => <option key={p.slug} value={p.slug}>{p.title}</option>)}</select></label>
      <label className={a.field}>Judul kegiatan<input value={f.title} maxLength={140} onChange={e => set({ title: e.target.value })} placeholder="mis. Pembelian 40 buku cerita untuk Taman Baca Sinar"/></label>
      <div className={a.row}><label className={a.field} style={{ flex: 1 }}>Tanggal<input type="date" value={f.occurred} max={new Date().toISOString().slice(0, 10)} onChange={e => set({ occurred: e.target.value })}/></label>
        <label className={a.field} style={{ flex: 1 }}>Dana disalurkan (Rp)<input inputMode="numeric" value={f.amount} onChange={e => set({ amount: e.target.value })} placeholder="0"/></label>
        <label className={a.field} style={{ flex: 1 }}>Buku disalurkan<input inputMode="numeric" value={f.books} onChange={e => set({ books: e.target.value.replace(/\D/g, "") })} placeholder="0"/></label></div>
      <label className={a.field}>Penerima (lembaga/komunitas, bukan nama pribadi)<input value={f.recipient} maxLength={140} onChange={e => set({ recipient: e.target.value })}/></label>
      <label className={a.field}>Lokasi umum (desa/kecamatan, kabupaten)<input value={f.location} maxLength={140} onChange={e => set({ location: e.target.value })}/></label>
      <label className={a.field}>Uraian (rincian penggunaan, jumlah barang, harga satuan)<textarea rows={4} maxLength={2000} value={f.description} onChange={e => set({ description: e.target.value })}/></label>
      <label className={a.field}>Foto (1–8, diperkecil otomatis agar muat dikirim)<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={async e => {
        const files = Array.from(e.target.files ?? []).slice(0, 8 - photos.length); e.target.value = "";
        try { const out = await Promise.all(files.map(x => shrinkPhoto(x, 1280, 350_000))); setPhotos(p => [...p, ...out.map(src => ({ src, caption: "" }))]); } catch (z) { setErr((z as Error).message); }
      }}/></label>
      {!!photos.length && <div className={a.photos}>{photos.map((p, i) => <figure key={i}><img src={p.src} alt=""/><input className={a.field} style={{ padding: 8, borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--ink)" }} placeholder="Keterangan foto" value={p.caption} maxLength={160} onChange={e => setPhotos(photos.map((x, j) => j === i ? { ...x, caption: e.target.value } : x))}/>
        <button type="button" className={`${a.btn} ${a.ghost}`} onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>Hapus</button></figure>)}</div>}
      <label style={{ display: "flex", gap: 10, fontSize: 14 }}><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} style={{ width: 20, height: 20 }}/>Wajah anak dan penerima sudah disamarkan atau ada izin tertulis; tidak ada nomor rekening, NIK, atau alamat rumah di foto.</label>
      {err && <p className={a.err} role="alert">{err}</p>}
      <button type="button" className={`${a.btn} ${a.btnGreen}`} disabled={busy} onClick={submit}>Kirim laporan</button>
    </section>
    <section><h2 style={{ fontSize: 20 }}>{reviewer ? "Semua laporan" : "Laporanku"}</h2>
      <div style={{ display: "grid", gap: 10 }}>{rows.map(r => <article key={r.id} className={a.sheet} style={{ gap: 8 }}>
        <div className={a.row} style={{ justifyContent: "space-between" }}><b>{String(r.title)}</b><span className={a.chip} style={{ cursor: "default" }}>{String(r.status)}</span></div>
        <small className={a.lead} style={{ margin: 0 }}>{title(r.program)} · {String(r.occurred)} · {rupiah(Number(r.amount))}{Number(r.books) ? ` · ${r.books} buku` : ""} → {String(r.recipient)} ({String(r.location)})</small>
        <p style={{ margin: 0 }}>{String(r.description)}</p>
        <div className={a.photos}>{(r.photos as { src: string; caption: string }[]).map((p, i) => <figure key={i}><img src={p.src} alt={p.caption}/><figcaption>{p.caption}</figcaption></figure>)}</div>
        {!!r.reason && <small>Catatan pemeriksa: {String(r.reason)}</small>}
        {reviewer && r.status === "menunggu" && (r.created_by === me ? <p className={a.warn}>Kamu pengunggahnya; persetujuan oleh pemeriksa lain.</p> : <>
          <label className={a.field}>Catatan pemeriksaan (wajib)<input value={why[r.id] ?? ""} maxLength={300} onChange={e => setWhy({ ...why, [r.id]: e.target.value })} placeholder="mis. foto & nota cocok, nominal sesuai"/></label>
          <div className={a.row}><button type="button" className={`${a.btn} ${a.btnGreen}`} disabled={busy || (why[r.id] ?? "").trim().length < 5} onClick={() => void act({ action: "distribution_review", id: r.id, decision: "disetujui", reason: why[r.id] }, "Penyaluran disetujui dan tampil publik.")}>Setujui & tampilkan</button>
            <button type="button" className={`${a.btn} ${a.ghost}`} disabled={busy || (why[r.id] ?? "").trim().length < 5} onClick={() => void act({ action: "distribution_review", id: r.id, decision: "ditolak", reason: why[r.id] }, "Laporan dikembalikan.")}>Tolak</button></div></>)}
      </article>)}{!rows.length && <p className={a.lead}>Belum ada laporan.</p>}</div></section>
  </div>;
}

function Channels({ rows, me, busy, act }: { rows: Row[]; me?: string; busy: boolean; act: Act }) {
  const [f, setF] = useState({ kind: "bank", label: "", bank_name: "", account_name: "", account_number: "", partner_url: "", note: "" });
  const [qris, setQris] = useState(""), [err, setErr] = useState("");
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  return <div style={{ display: "grid", gap: 18 }}>
    <p className={a.note}>Rekening/QRIS baru berstatus <b>draf</b> dan baru tampil ke donatur setelah <b>diaktifkan pengurus lain</b>. Ini mencegah nomor rekening diganti diam-diam. Gunakan rekening atas nama lembaga/tim, bukan rekening pribadi.</p>
    <div style={{ display: "grid", gap: 10 }}>{rows.map(r => <article key={r.id} className={a.sheet} style={{ gap: 6 }}>
      <div className={a.row} style={{ justifyContent: "space-between" }}><b>{String(r.label)}</b><span className={a.chip} style={{ cursor: "default" }}>{String(r.status)}</span></div>
      <small>{String(r.kind)} · {String(r.bank_name ?? "")} {String(r.account_number ?? "")} · a.n. {String(r.account_name ?? "")}{r.partner_url ? " · " + String(r.partner_url) : ""}</small>
      {!!r.qris_image && <img className={a.qris} src={String(r.qris_image)} alt="QRIS"/>}
      <div className={a.row}>
        {r.status === "draf" && (r.created_by === me ? <small className={a.lead}>Menunggu diaktifkan pengurus lain.</small> : <button type="button" className={`${a.btn} ${a.btnGreen}`} disabled={busy} onClick={() => { if (confirm(`Aktifkan ${r.label}? Pastikan nomor/QRIS sudah dicek langsung ke bank atau merchant.`)) void act({ action: "channel_activate", id: r.id }, "Diaktifkan."); }}>Aktifkan (sudah saya cek)</button>)}
        {r.status === "aktif" && <button type="button" className={`${a.btn} ${a.ghost}`} disabled={busy} onClick={() => { if (confirm("Nonaktifkan? Donatur tidak bisa memilihnya lagi.")) void act({ action: "channel_disable", id: r.id }, "Dinonaktifkan."); }}>Nonaktifkan</button>}
      </div></article>)}{!rows.length && <p className={a.lead}>Belum ada rekening.</p>}</div>
    <section className={a.sheet} style={{ maxWidth: 640 }}>
      <h2 style={{ margin: 0, fontSize: 20 }}>Tambah metode</h2>
      <div className={a.chips}>{[["bank", "Rekening bank"], ["qris", "QRIS"], ["mitra", "Mitra penggalang"]].map(([k, l]) => <button key={k} type="button" className={a.chip} aria-pressed={f.kind === k} onClick={() => set({ kind: k })}>{l}</button>)}</div>
      <label className={a.field}>Label tampil<input value={f.label} maxLength={80} onChange={e => set({ label: e.target.value })} placeholder="mis. BSI · Tim ANKARA"/></label>
      {f.kind === "bank" && <><label className={a.field}>Nama bank<input value={f.bank_name} onChange={e => set({ bank_name: e.target.value })}/></label>
        <label className={a.field}>Nomor rekening<input inputMode="numeric" value={f.account_number} onChange={e => set({ account_number: e.target.value.replace(/[^0-9 -]/g, "") })}/></label></>}
      {f.kind !== "mitra" && <label className={a.field}>Nama pemilik / merchant<input value={f.account_name} onChange={e => set({ account_name: e.target.value })}/></label>}
      {f.kind === "qris" && <label className={a.field}>Gambar QRIS resmi<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e => { const x = e.target.files?.[0]; if (!x) return; try { setQris(await shrinkPhoto(x, 1000, 900_000)); } catch (z) { setErr((z as Error).message); } }}/></label>}
      {f.kind === "mitra" && <label className={a.field}>Tautan halaman mitra (https)<input value={f.partner_url} onChange={e => set({ partner_url: e.target.value })}/></label>}
      <label className={a.field}>Catatan untuk donatur (opsional)<input value={f.note} maxLength={300} onChange={e => set({ note: e.target.value })}/></label>
      {err && <p className={a.err}>{err}</p>}
      <button type="button" className={`${a.btn} ${a.btnGreen}`} disabled={busy} onClick={() => void act({ action: "channel_create", kind: f.kind, label: f.label, bank_name: f.bank_name || undefined, account_name: f.account_name || undefined, account_number: f.account_number || undefined, qris_image: qris || undefined, partner_url: f.partner_url || undefined, note: f.note || undefined }, "Disimpan sebagai draf. Minta pengurus lain mengaktifkan.")}>Simpan sebagai draf</button>
    </section>
  </div>;
}

function Programs({ rows, totals, busy, act }: { rows: Program[]; totals: Record<string, Totals> | null; busy: boolean; act: Act }) {
  const [edit, setEdit] = useState<Record<string, Partial<Program>>>({});
  return <div style={{ display: "grid", gap: 10 }}>{rows.map(p => { const e = { ...p, ...edit[p.slug] }, t = totals?.[p.slug]; return <article key={p.slug} className={a.sheet} style={{ gap: 8 }}>
    <b>{p.title} <small className={a.lead}>({p.kind} · {p.region})</small></b>
    {t && <small>Terverifikasi {rupiah(t.money)} · {t.books} buku · disalurkan {rupiah(t.outMoney)} / {t.outBooks} buku · {t.pending} menunggu</small>}
    <div className={a.row}>
      <label className={a.field}>Status<select value={e.status} onChange={x => setEdit({ ...edit, [p.slug]: { ...edit[p.slug], status: x.target.value as Program["status"] } })}><option value="pratinjau">Pratinjau (tidak menerima donasi)</option><option value="buka">Buka</option><option value="tutup">Tutup</option></select></label>
      {p.kind !== "buku" && <label className={a.field}>Target dana (Rp)<input inputMode="numeric" value={e.target_amount ?? ""} onChange={x => setEdit({ ...edit, [p.slug]: { ...edit[p.slug], target_amount: x.target.value ? num(x.target.value) : null } })}/></label>}
      {p.kind !== "dana" && <label className={a.field}>Target buku<input inputMode="numeric" value={e.target_books ?? ""} onChange={x => setEdit({ ...edit, [p.slug]: { ...edit[p.slug], target_books: x.target.value ? Number(x.target.value.replace(/\D/g, "")) : null } })}/></label>}
    </div>
    {p.kind !== "dana" && <label className={a.field}>Titik kumpul buku (alamat resmi)<input value={e.book_dropoff ?? ""} maxLength={300} onChange={x => setEdit({ ...edit, [p.slug]: { ...edit[p.slug], book_dropoff: x.target.value } })}/></label>}
    <button type="button" className={`${a.btn} ${a.btnGreen}`} style={{ justifySelf: "start" }} disabled={busy || !edit[p.slug]} onClick={() => void act({ action: "program_update", slug: p.slug, status: e.status, target_amount: Number.isFinite(e.target_amount) ? e.target_amount : null, target_books: e.target_books || null, book_dropoff: e.book_dropoff || null }, "Program diperbarui.")}>Simpan</button>
  </article>; })}</div>;
}

function Recap({ data, title, csv }: { data: { totals?: Record<string, Totals> | null; byMethod?: Record<string, number>; byDay?: Record<string, number> }; title: (s: unknown) => string; csv: () => void }) {
  if (!data.totals) return <p className={a.warn}>Rekap tidak bisa dihitung lengkap (data terpotong atau saldo tidak konsisten). Angka sengaja tidak ditampilkan; periksa log audit.</p>;
  const rows = Object.entries(data.totals);
  const sum = rows.reduce((s, [, t]) => ({ m: s.m + t.money, o: s.o + t.outMoney, b: s.b + t.books, ob: s.ob + t.outBooks }), { m: 0, o: 0, b: 0, ob: 0 });
  return <div style={{ display: "grid", gap: 16 }}>
    <div className={a.tblWrap}><table className={a.tbl}><thead><tr><th>Program</th><th>Terverifikasi</th><th>Disalurkan</th><th>Saldo</th><th>Buku masuk / keluar</th><th>Donatur</th><th>Menunggu</th></tr></thead>
      <tbody>{rows.map(([k, t]) => <tr key={k}><td>{title(k)}</td><td>{rupiah(t.money)}</td><td>{rupiah(t.outMoney)}</td><td><b>{rupiah(t.money - t.outMoney)}</b></td><td>{t.books} / {t.outBooks}</td><td>{t.donors}</td><td>{t.pending}</td></tr>)}
        <tr><td><b>Total</b></td><td><b>{rupiah(sum.m)}</b></td><td><b>{rupiah(sum.o)}</b></td><td><b>{rupiah(sum.m - sum.o)}</b></td><td><b>{sum.b} / {sum.ob}</b></td><td/><td/></tr></tbody></table></div>
    <div className={a.row} style={{ alignItems: "flex-start", gap: 16 }}>
      <div className={a.sheet} style={{ flex: 1, minWidth: 240 }}><b>Per metode</b>{Object.entries(data.byMethod ?? {}).map(([k, v]) => <div key={k} className={a.line}><span>{k}</span><b>{rupiah(v)}</b></div>)}</div>
      <div className={a.sheet} style={{ flex: 2, minWidth: 280 }}><b>Per hari verifikasi</b>{Object.entries(data.byDay ?? {}).sort().reverse().slice(0, 14).map(([k, v]) => <div key={k} className={a.line}><span>{k}</span><b>{rupiah(v)}</b></div>)}</div>
    </div>
    <button type="button" className={`${a.btn} ${a.ghost}`} style={{ justifySelf: "start" }} onClick={csv}>Unduh CSV riwayat untuk rekonsiliasi</button>
  </div>;
}
