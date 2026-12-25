import Link from "next/link";

/** Halaman 404 ANKARA: tetap memberi jalan pulang, tanpa memuat data apa pun. */
export default function NotFound() {
  return <main style={{ minHeight: "60vh", display: "grid", placeItems: "center", padding: "48px max(4vw,(100vw - 1140px)/2)" }}>
    <section style={{ maxWidth: 560, display: "grid", gap: 14, textAlign: "center" }}>
      <small style={{ letterSpacing: ".12em", fontWeight: 700 }}>404</small>
      <h1 style={{ margin: 0 }}>Halaman ini tidak ditemukan</h1>
      <p style={{ margin: 0 }}>Tautannya mungkin salah ketik, sudah dipindahkan, atau datanya belum terbit.</p>
      <nav aria-label="Pilihan lanjut" style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
        <Link href="/" style={{ minHeight: 44, display: "inline-flex", alignItems: "center", padding: "0 18px", borderRadius: 99, border: "1px solid currentColor" }}>Ke Beranda</Link>
        <Link href="/peta" style={{ minHeight: 44, display: "inline-flex", alignItems: "center", padding: "0 18px" }}>Buka peta</Link>
        <Link href="/baca" style={{ minHeight: 44, display: "inline-flex", alignItems: "center", padding: "0 18px" }}>Ruang baca</Link>
      </nav>
    </section>
  </main>;
}
