"use client";
/** Aksi ANKARA: program donasi uang & buku, rekap terverifikasi, cara dana dijaga, penyaluran berfoto, pendukung terbaru,
 *  lalu laporan kas kampanye wilayah (sistem lama) di bawahnya. Semua angka berasal dari catatan yang sudah diverifikasi. */
import Link from "next/link";
import { ArrowRight, BookOpen, Camera, HandCoins, ShieldCheck, Users } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import "../../../public/aset/tema/theme.css";
import base from "../daerah/regional.module.css";
import space from "../guest/space.module.css";
import { rupiah } from "@/lib/donasi";
import { BookArt, Bar, EMPTY, ProgramArt, STATUS_PROG, usePublic } from "./kit";
import LedgerComponent from "./LedgerView";
import Gallery from "./penyaluran/Gallery";
import a from "./aksi.module.css";

export default function Aksi() {
  const { mode } = usePrefs();
  const d = usePublic();
  const all = d ? Object.values(d.totals).reduce((s, t) => ({ money: s.money + t.money, books: s.books + t.books, donors: s.donors + t.donors, out: s.out + t.outMoney }), { money: 0, books: 0, donors: 0, out: 0 }) : null;
  const open = d?.programs.some(p => p.status === "buka") && (d?.channels.length ?? 0) > 0;
  return <main className={base.page} data-mode={mode}>
    <Menu/>
    <div className="ankara-home"><div className={a.wrap}>
      <section className={a.hero}>
        <BookArt/>
        <div className={a.heroBody}>
          <small style={{ fontWeight: 800, letterSpacing: ".1em", textTransform: "uppercase" }}>Aksi ANKARA</small>
          <h1>Ubah angka jadi aksi yang bisa diperiksa.</h1>
          <p>Donasi uang dan buku untuk program lingkungan dan taman baca. Setiap rupiah dicocokkan dengan mutasi rekening oleh dua orang berbeda, dan setiap penyaluran tampil lengkap dengan foto dari penyelenggara.</p>
          <div className={a.row}><Link className={`${a.btn} ${a.btnGreen}`} href="/donasi/beri">Donasi sekarang <ArrowRight size={18}/></Link><Link className={`${a.btn} ${a.ghost}`} style={{ color: "#fff", borderColor: "#fff8" }} href="/donasi/penyaluran">Lihat penyaluran</Link></div>
        </div>
      </section>
      <div className={a.stats} aria-live="polite">
        {[[HandCoins, all ? rupiah(all.money) : "…", "dana terverifikasi"], [Camera, all ? rupiah(all.out) : "…", "sudah disalurkan"], [BookOpen, all ? all.books.toLocaleString("id-ID") : "…", "buku diterima"], [Users, all ? all.donors.toLocaleString("id-ID") : "…", "donatur"]].map(([I, v, l]) => {
          const Icon = I as typeof HandCoins;
          return <div key={l as string} className={a.stat}><Icon size={18} color="#1F7A4D"/><b>{v as string}</b><small>{l as string}</small></div>;
        })}
      </div>
      {d === null && <p className={a.warn} style={{ marginTop: 16 }}>Data donasi belum bisa dimuat. Angka tidak ditampilkan supaya tidak menyesatkan.</p>}
      {d && !open && <p className={a.note} style={{ marginTop: 16 }}>Pembayaran belum dibuka: program masih <b>pratinjau</b> atau rekening resmi belum diaktifkan oleh dua pengurus. Kamu tetap bisa melihat program dan laporan.</p>}

      <section className={a.sec} aria-labelledby="program">
        <h2 id="program">Program</h2><p className={a.lead}>Pilih program. Angka di kartu hanya dari donasi yang sudah diverifikasi.</p>
        <div className={a.grid}>{(d?.programs ?? []).map(p => { const t = d!.totals[p.slug] ?? EMPTY; return <article key={p.slug} className={a.card}>
          <div className={a.art}><ProgramArt p={p}/><span className={`${a.badge} ${p.status === "buka" ? a.badgeOpen : ""}`}>{STATUS_PROG[p.status]} · {p.region}</span></div>
          <div className={a.cardBody}>
            <h3>{p.title}</h3><p>{p.lead}</p>
            {p.kind !== "buku" && <><Bar value={t.money} max={p.target_amount} label={`Progres dana ${p.title}`}/><small><b>{rupiah(t.money)}</b>{p.target_amount ? ` dari ${rupiah(p.target_amount)}` : " terkumpul"} · {t.donors} donatur</small></>}
            {p.kind !== "dana" && <><Bar value={t.books} max={p.target_books} label={`Progres buku ${p.title}`}/><small><b>{t.books.toLocaleString("id-ID")} buku</b>{p.target_books ? ` dari ${p.target_books.toLocaleString("id-ID")}` : " diterima"}</small></>}
            <small>Disalurkan: {rupiah(t.outMoney)}{p.kind !== "dana" ? ` · ${t.outBooks} buku` : ""}{t.pending ? ` · ${t.pending} menunggu verifikasi` : ""}</small>
            <div className={a.row} style={{ marginTop: 4 }}>
              <Link className={`${a.btn} ${a.btnGreen}`} href={"/donasi/beri?program=" + p.slug} aria-disabled={p.status !== "buka"}>{p.kind === "buku" ? "Sumbang buku" : "Donasi"}</Link>
              <Link className={`${a.btn} ${a.ghost}`} href={"/donasi/penyaluran?program=" + p.slug}>Laporan</Link>
            </div>
          </div></article>; })}</div>
      </section>

      <section className={a.sec} aria-labelledby="jaga">
        <h2 id="jaga"><ShieldCheck size={22} style={{ verticalAlign: "-3px" }}/> Bagaimana donasimu dijaga</h2>
        <ol className={a.steps}>
          <li><b>Janji donasi</b><small>Kamu mendapat kode AK-XXXXXX dan nominal transfer dengan kode unik 3 digit.</small></li>
          <li><b>Transfer & bukti</b><small>Hanya ke rekening/QRIS resmi yang diaktifkan dua pengurus berbeda. Unggah bukti di halaman status.</small></li>
          <li><b>Verifikasi</b><small>Pengurus mencocokkan mutasi. Catatan manual wajib diverifikasi orang lain. Semua tercatat di log audit.</small></li>
          <li><b>Penyaluran berfoto</b><small>Penyelenggara mengunggah foto & nota; pemeriksa menyetujui. Tidak bisa melebihi dana yang terverifikasi.</small></li>
        </ol>
      </section>

      <section className={a.sec} aria-labelledby="salur">
        <h2 id="salur">Penyaluran terbaru</h2><p className={a.lead}>Foto dari penyelenggara saat dana dicairkan dan bantuan diserahkan.</p>
        <Gallery limit={3}/>
        <p style={{ marginTop: 10 }}><Link href="/donasi/penyaluran">Semua laporan penyaluran →</Link></p>
      </section>

      {!!d?.recent.length && <section className={a.sec} aria-labelledby="pendukung">
        <h2 id="pendukung">Pendukung terbaru</h2>
        <div className={a.people}>{d.recent.map((r, i) => <div key={i} className={a.person}><span className={a.av} aria-hidden="true">{r.name.slice(0, 1)}</span>
          <span><b>{r.name}</b> · {r.kind === "buku" ? `${r.books ?? ""} buku` : "donasi"} · {d.programs.find(p => p.slug === r.program)?.title}{r.message && <><br/><i>“{r.message}”</i></>}</span></div>)}</div>
      </section>}

      <section className={a.sec}><p className={a.row} style={{ gap: 14 }}><Link href="/donasi/status">Cek status donasi →</Link><Link href="/penghargaan">Papan penghargaan →</Link><Link href="/donasi/kelola">Konsol pengurus →</Link></p></section>
    </div></div>
    <div className={space.space} style={{ marginTop: 40 }}><LedgerComponent/></div>
  </main>;
}
