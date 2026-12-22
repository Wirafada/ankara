"use client";
/** Alur donasi 4 langkah: nominal/buku → data donatur → metode bayar → tinjau & buat janji.
 *  Tombol kirim dikunci saat memproses dan memakai kunci idempoten, jadi klik ganda/jaringan putus tidak membuat donasi ganda. */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Building2, Check, Handshake, QrCode, ShieldCheck } from "lucide-react";
import Menu from "../../guest/Menu";
import { usePrefs } from "../../ui/prefs";
import "../../../../public/aset/tema/theme.css";
import base from "../../daerah/regional.module.css";
import { MAX_AMOUNT, MAX_BOOKS, MIN_AMOUNT, PRESETS, parseRupiah, rupiah, type Channel } from "@/lib/donasi";
import { MINE, usePublic } from "../kit";
import a from "../aksi.module.css";

const STEPS = ["Nominal", "Data", "Metode", "Tinjau"];
const ICON = { bank: Building2, qris: QrCode, mitra: Handshake } as const;
async function bearer(): Promise<Record<string, string>> {
  try { const { createClient } = await import("@/lib/supabase"); const t = (await createClient().auth.getSession()).data.session?.access_token; return t ? { Authorization: "Bearer " + t } : {}; } catch { return {}; }
}

export default function Beri() {
  const { mode } = usePrefs();
  const router = useRouter();
  const d = usePublic();
  const [step, setStep] = useState(0);
  const [program, setProgram] = useState("");
  const [kind, setKind] = useState<"dana" | "buku">("dana");
  const [amountText, setAmountText] = useState("100.000");
  const [books, setBooks] = useState("10");
  const [bookNote, setBookNote] = useState("");
  const [name, setName] = useState(""), [contact, setContact] = useState(""), [show, setShow] = useState(true), [message, setMessage] = useState("");
  const [channel, setChannel] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const key = useRef<string | null>(null); // dibuat saat kirim pertama, dipakai ulang bila dicoba lagi

  useEffect(() => { queueMicrotask(() => { const p = new URLSearchParams(location.search).get("program"); if (p) setProgram(p); }); }, []);
  const prog = d?.programs.find(p => p.slug === program);
  useEffect(() => { if (prog) queueMicrotask(() => setKind(prog.kind === "buku" ? "buku" : "dana")); }, [prog]);
  const amount = parseRupiah(amountText), nBooks = Number(books);
  useEffect(() => { key.current = null; }, [program, kind, amount, nBooks, channel]); // isian berubah = janji baru
  const ch = d?.channels.find(c => c.id === channel);

  const problems = useMemo(() => {
    const p: Record<number, string> = {};
    if (!prog) p[0] = "Pilih program dulu.";
    else if (prog.status !== "buka") p[0] = "Program ini belum dibuka untuk donasi.";
    else if (kind === "dana" && (!Number.isInteger(amount) || amount < MIN_AMOUNT || amount > MAX_AMOUNT)) p[0] = `Nominal antara ${rupiah(MIN_AMOUNT)} dan ${rupiah(MAX_AMOUNT)}, tanpa sen.`;
    else if (kind === "buku" && (!Number.isInteger(nBooks) || nBooks < 1 || nBooks > MAX_BOOKS)) p[0] = `Jumlah buku 1–${MAX_BOOKS}.`;
    if (contact && !/^[^\s@]+@[^\s@]+\.[^\s@]+$|^\+?\d[\d\s-]{7,16}$/.test(contact)) p[1] = "Kontak harus email atau nomor HP yang valid.";
    if (show && !name.trim()) p[1] = p[1] ?? "Isi nama bila ingin ditampilkan, atau matikan pilihan tampilkan nama.";
    if (kind === "dana" && !ch) p[2] = d?.channels.length ? "Pilih metode pembayaran." : "Belum ada rekening/QRIS resmi yang aktif.";
    if (!agree) p[3] = "Centang persetujuan dulu.";
    return p;
  }, [prog, kind, amount, nBooks, contact, show, name, ch, agree, d]);
  const flow = kind === "buku" ? [0, 1, 3] : [0, 1, 2, 3];
  const at = flow.indexOf(step);
  const next = () => { if (problems[step]) { setErr(problems[step]); return; } setErr(""); setStep(flow[Math.min(at + 1, flow.length - 1)]); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const back = () => { setErr(""); setStep(flow[Math.max(at - 1, 0)]); };

  async function submit() {
    const bad = Object.values(problems)[0];
    if (bad) { setErr(bad); return; }
    if (busy) return;
    setBusy(true); setErr("");
    try {
      key.current ??= crypto.randomUUID();
      const body = { idempotency: key.current, program, kind, amount: kind === "dana" ? amount : undefined, books: kind === "buku" ? nBooks : undefined, bookNote: bookNote || undefined,
        channel: kind === "dana" ? channel : undefined, donorName: name || undefined, donorContact: contact || undefined, showName: show && !!name.trim(), message: message || undefined };
      const r = await fetch("/api/donasi", { method: "POST", headers: { "content-type": "application/json", ...(await bearer()) }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error || "Gagal membuat janji donasi. Tidak ada uang yang terpotong.");
      try { const mine = JSON.parse(localStorage.getItem(MINE) || "[]"); localStorage.setItem(MINE, JSON.stringify([{ code: j.code, t: j.token, at: Date.now(), program }, ...mine].slice(0, 30))); } catch { /* penyimpanan penuh */ }
      router.push(`/donasi/status?kode=${j.code}&t=${encodeURIComponent(j.token)}&baru=1`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return <main className={base.page} data-mode={mode}><Menu/>
    <div className="ankara-home"><div className={a.wrap}>
      <nav style={{ fontSize: 14, marginBottom: 12 }}><Link href="/donasi">← Aksi ANKARA</Link></nav>
      <div className={a.pay}>
        <section className={a.sheet} aria-labelledby="judul-bayar">
          <div className={a.progress} aria-label="Langkah">{flow.map((s, i) => <span key={s} style={{ display: "contents" }}>
            {i > 0 && <hr/>}<span data-on={i <= at}><i>{i < at ? <Check size={15}/> : i + 1}</i>{STEPS[s]}</span></span>)}</div>
          <h1 id="judul-bayar" style={{ fontSize: 28, margin: 0 }}>{["Pilih program & nominal", "Data donatur", "Metode pembayaran", "Tinjau donasi"][step]}</h1>
          {d === undefined && <p>Memuat…</p>}
          {d === null && <p className={a.warn}>Data program tidak bisa dimuat. Coba lagi nanti.</p>}

          {d && step === 0 && <>
            <div className={a.field}>Program
              <div className={a.methods} role="radiogroup" aria-label="Program">{d.programs.map(p => <button key={p.slug} type="button" role="radio" aria-checked={program === p.slug} className={a.method} onClick={() => { setProgram(p.slug); setErr(""); }} data-closed={p.status !== "buka"}>
                <span className={a.mIcon}>{p.kind === "buku" ? <BookOpen size={20}/> : <ShieldCheck size={20}/>}</span>
                <span><b>{p.title}</b><br/><small className={a.lead} style={{ margin: 0 }}>{p.region} · {p.status === "buka" ? "dibuka" : p.status === "tutup" ? "ditutup" : "pratinjau, belum menerima donasi"}</small></span><span className={a.radio}/></button>)}</div></div>
            {prog && prog.status !== "buka" && <p className={a.warn} role="status">Program ini masih {prog.status === "tutup" ? "ditutup" : "pratinjau"}: kamu bisa melihat alurnya, tetapi belum bisa membuat janji donasi sampai pengurus membukanya.</p>}
            {prog?.kind === "campuran" && <div className={a.chips} role="radiogroup" aria-label="Jenis donasi">
              <button type="button" role="radio" className={a.chip} aria-pressed={kind === "dana"} aria-checked={kind === "dana"} onClick={() => setKind("dana")}>Donasi uang (beli buku)</button>
              <button type="button" role="radio" className={a.chip} aria-pressed={kind === "buku"} aria-checked={kind === "buku"} onClick={() => setKind("buku")}>Sumbang buku fisik</button></div>}
            {kind === "dana" ? <>
              <div className={a.chips}>{PRESETS.map(v => <button key={v} type="button" className={a.chip} aria-pressed={amount === v} onClick={() => setAmountText(v.toLocaleString("id-ID"))}>{rupiah(v)}</button>)}</div>
              <label className={a.field}>Nominal lain (rupiah)
                <input className={a.big} inputMode="numeric" value={amountText} aria-invalid={!!problems[0] && step === 0} onChange={e => { const n = parseRupiah(e.target.value || "0"); setAmountText(Number.isNaN(n) ? e.target.value : n ? n.toLocaleString("id-ID") : ""); }}/></label>
              <small className={a.lead}>Minimal {rupiah(MIN_AMOUNT)}. Untuk transfer bank, sistem menambahkan kode unik 1–999 rupiah agar transfermu mudah dicocokkan.</small>
            </> : <>
              <label className={a.field}>Jumlah buku<input className={a.big} inputMode="numeric" value={books} onChange={e => setBooks(e.target.value.replace(/\D/g, "").slice(0, 4))}/></label>
              <label className={a.field}>Jenis & kondisi buku (opsional)<textarea rows={2} maxLength={300} value={bookNote} onChange={e => setBookNote(e.target.value)} placeholder="mis. 10 buku cerita anak, kondisi baik; 5 buku pelajaran SD kurikulum terbaru"/></label>
              <p className={a.note}>Buku yang diterima: layak baca, tidak robek/basah, bukan buku politik praktis. {prog?.book_dropoff ? <>Titik kumpul: <b>{prog.book_dropoff}</b>.</> : "Titik kumpul diumumkan pengurus di halaman status setelah janji dibuat."}</p>
            </>}
          </>}

          {d && step === 1 && <>
            <label className={a.field}>Nama (opsional)<input value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder="Boleh nama panggilan"/></label>
            <label style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 14.5 }}><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} style={{ width: 20, height: 20 }}/>Tampilkan namaku di daftar pendukung dan papan penghargaan</label>
            <label className={a.field}>Email atau nomor HP (opsional, untuk kabar penyaluran)<input value={contact} maxLength={120} inputMode="email" aria-invalid={!!problems[1]} onChange={e => setContact(e.target.value)} placeholder="nama@email.com / 08xx"/></label>
            <label className={a.field}>Pesan dukungan (opsional)<textarea rows={2} maxLength={280} value={message} onChange={e => setMessage(e.target.value)}/></label>
            <small className={a.lead}>Kontak hanya dilihat pengurus untuk verifikasi dan kabar penyaluran, tidak ditampilkan publik.</small>
          </>}

          {d && step === 2 && <>
            {!d.channels.length ? <p className={a.warn}>Belum ada rekening atau QRIS resmi yang aktif. Pembayaran dibuka setelah dua pengurus mengaktifkannya.</p>
              : <div className={a.methods} role="radiogroup" aria-label="Metode pembayaran">{d.channels.map((c: Channel) => { const I = ICON[c.kind]; return <button key={c.id} type="button" role="radio" aria-checked={channel === c.id} className={a.method} onClick={() => setChannel(c.id)}>
                <span className={a.mIcon}><I size={20}/></span>
                <span><b>{c.label}</b><br/><small className={a.lead} style={{ margin: 0 }}>{c.kind === "bank" ? `${c.bank_name} · a.n. ${c.account_name}` : c.kind === "qris" ? `QRIS · ${c.account_name}` : "Halaman mitra penggalang dana"}</small></span><span className={a.radio}/></button>; })}</div>}
            <p className={a.note}>Hanya bayar ke rekening yang tampil di sini. Pengurus ANKARA tidak pernah meminta transfer lewat chat pribadi.</p>
          </>}

          {d && step === 3 && prog && <>
            <div className={a.line}><span>Program</span><b>{prog.title}</b></div>
            {kind === "dana" ? <><div className={a.line}><span>Nominal</span><b>{rupiah(amount)}</b></div><div className={a.line}><span>Metode</span><b>{ch?.label}</b></div>
              {ch?.kind === "bank" && <div className={a.line}><span>Kode unik</span><b>+ Rp1–999 (ditentukan sistem)</b></div>}</>
              : <div className={a.line}><span>Buku</span><b>{nBooks} buku</b></div>}
            <div className={a.line}><span>Nama di publik</span><b>{show && name ? name : "Anonim"}</b></div>
            <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14.5 }}><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} style={{ width: 20, height: 20, marginTop: 2 }}/>
              Saya mengerti donasi baru tercatat setelah pengurus mencocokkan {kind === "dana" ? "transfer" : "buku yang diterima"}, dan penyalurannya dilaporkan dengan foto di halaman Laporan penyaluran.</label>
          </>}

          {err && <p className={a.err} role="alert">{err}</p>}
          <div className={a.row} style={{ justifyContent: "space-between" }}>
            {at > 0 ? <button type="button" className={`${a.btn} ${a.ghost}`} onClick={back} disabled={busy}><ArrowLeft size={18}/>Kembali</button> : <span/>}
            {step !== 3 ? <button type="button" className={`${a.btn} ${a.btnGreen}`} onClick={next} disabled={!d}>Lanjut<ArrowRight size={18}/></button>
              : <button type="button" className={`${a.btn} ${a.btnGreen}`} onClick={submit} disabled={busy || !!Object.keys(problems).length} aria-busy={busy}>{busy ? "Memproses…" : kind === "dana" ? "Buat janji & lihat cara bayar" : "Daftarkan sumbangan buku"}</button>}
          </div>
        </section>

        <aside className={a.summary} aria-label="Ringkasan">
          <b>Ringkasan</b>
          <div className={a.line}><span>Program</span><span>{prog?.title ?? "—"}</span></div>
          {kind === "dana" ? <div className={a.line}><span>Donasi</span><span>{Number.isFinite(amount) && amount > 0 ? rupiah(amount) : "—"}</span></div> : <div className={a.line}><span>Buku</span><span>{nBooks || "—"}</span></div>}
          {kind === "dana" && <div className={a.line}><span>Biaya platform</span><span>Rp0</span></div>}
          <div className={a.total}><span>Total</span><b>{kind === "dana" ? (Number.isFinite(amount) && amount > 0 ? rupiah(amount) : "—") : `${nBooks || 0} buku`}</b></div>
          {kind === "dana" && ch?.kind === "bank" && <small className={a.lead} style={{ margin: 0 }}>+ kode unik 1–999 rupiah ditampilkan setelah janji dibuat.</small>}
          <p className={a.note}><ShieldCheck size={15} style={{ verticalAlign: "-3px" }}/> Tidak ada pemotongan otomatis. Kamu membayar sendiri lewat rekening/QRIS resmi, lalu pengurus memverifikasi.</p>
        </aside>
      </div>
    </div></div>
  </main>;
}
