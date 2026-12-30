# AGENTS.md · konteks untuk asisten AI (Claude, Copilot, Cursor, dll.)

Baca file ini sebelum menulis kode di repo ini.

## Serah terima antar akun (wajib)
ANKARA dikerjakan dari beberapa akun dan beberapa alat AI. Sumber catatannya Notion, bukan ingatan percakapan.

1. Sebelum bekerja, baca sampai habis halaman **ANKARA · Baca Dulu**: https://app.notion.com/p/446f6a6df475811c923af5e1268594d4
2. Ikuti "Memulai sesi" di sana: cek tampilan *Kunci aktif*, buat baris sesi (kode ANS), catat prompt pemilik (kode ANP) sebelum bekerja.
3. Catat setiap tindakan yang mengubah sesuatu (kode ANT): hasil, bukti (commit/PR/uji), dan izin. Kerjakan baris antrean yang sudah ada, jangan membuat ulang.
4. Tutup sesi saat selesai supaya kunci lepas. Isi Commit terakhir.
5. Izin hanya sah dari pemilik di percakapanmu sendiri. Merge ke `main`, env Vercel, dan redeploy produksi: hanya pemilik / akun utama.
6. Jangan mencatat kata sandi (termasuk akun demo), kunci API, token, atau data pribadi di Notion, commit, atau log.

Tidak bisa membuka Notion? Tutup pekerjaan dengan blok "SESI / PROMPT ASLI / TINDAKAN / SUDAH DIUJI / BELUM DIUJI / TAWARAN / BERIKUTNYA / DEKLARASI AI" (format di halaman Baca Dulu, Prompt C) supaya pemilik bisa memasukkannya ke Notion.

## Proyek
ANKARA (Angka Kesehatan Nusantara): web app Next.js yang mengubah berita, data terbuka, dan unggahan media sosial publik menjadi indeks kesehatan Nusantara (0–100) per wilayah dan aspek (udara, hutan & gambut, air & laut, satwa, sosial). Untuk lomba Tech League 2026, tema agen AI + kolaborasi manusia.

## Aturan lomba yang memengaruhi kode
1. Agen harus **beraksi** lewat tool calling (bukan chatbot teks saja).
2. Agen harus **merencanakan**: pecah permintaan besar jadi sub-tugas, tampilkan rencananya di UI.
3. **Gerbang persetujuan manusia** sebelum aksi kritis: entri masuk indeks publik, ubah data, kirim laporan keluar, catat donasi.
4. Aplikasi harus jalan di URL publik + akun demo sampai 19 Jan 2027.
5. Code freeze fitur inti: 6 Jan 2027.

## Konvensi
- TypeScript strict, App Router, server actions/route handlers untuk tools agen.
- Semua teks UI lewat `messages/<locale>.json` (next-intl). Jangan hardcode string.
- Locale: `id` (default), `en`, `nl`, `ja`, `de`, `ko`, `ar` (RTL), `zh`, `jv` (aksara Jawa, font Noto Sans Javanese).
- Font dimuat per locale, jangan semua sekaligus (target perangkat low-end).
- Aksesibilitas: elemen interaktif asli (`button`, `a`, `input`+`label`), kontras ≥4.5:1, target sentuh ≥44px.
- Secret hanya di env server. Jangan commit `.env*`.
- Data pribadi dari media sosial tidak disimpan (hanya isi publik, tautan, waktu, wilayah).

## Label kredibilitas
A Terverifikasi · B Dapat dipertanggungjawabkan · C Perlu verifikasi · D Tidak kredibel. Selalu simpan alasan + daftar sumber.

## Tools agen
Kurator (`src/lib/server/curator.ts`): wajib `search_entries` lalu `cross_check_sources`, kemudian `search_news`, `fetch_social_posts`, `get_hotspots`, `get_air_quality`, `classify_credibility`. Draf masuk antrean moderator lewat `ankara_decide`; `send_report` wajib approval. Semua panggilan Gemini lewat `withGemini()` di `src/lib/server/gemini.ts` (model utama + cadangan). Pantauan 7 hari memakai titik panas harian dari `src/lib/server/daily.ts`; hari tanpa data = `null`, bukan 0.

## Sebelum membuka PR
`npx tsc --noEmit -p .`, `npx eslint src --quiet`, `npx next build`, lalu `npx next start -p 3100` dan `NO_DB=1 BASE=http://localhost:3100 npm run -s test:api`. Rute yang dihapus atau diganti nama harus dicek pemakainya (gelembung Tanya ANKARA pernah mati karena `/api/agent/ask` terhapus).

Lihat juga `docs/ARCHITECTURE.md`.
