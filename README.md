# ANKARA · Angka Kesehatan Nusantara

> Agen AI yang menyaring berita, data terbuka, dan media sosial menjadi angka kesehatan Nusantara yang objektif, dengan label kredibilitas dan persetujuan manusia sebelum data dipublikasikan.

Tim **Money Lovers** · Tech League 2026 (GDG on Campus IPB University) · cabang Software Development
Tema: *Agentic Era: Human-AI Collaboration in the Digital Economy*

🔗 **Demo:** [ankara-nusantara.vercel.app](https://ankara-nusantara.vercel.app) · 🎬 **Video:** [TODO] · 📄 **Proposal:** dikirim lewat dashboard lomba

### Dokumentasi

| Dokumen | Tautan |
| --- | --- |
| API (OpenAPI 3.1, Live API Runner, input data tim) | Developer Portal di folder [`portal/`](portal/README.md), akses dengan kunci tim |
| Cek kesehatan API | [`GET /api/health`](https://ankara-nusantara.vercel.app/api/health) |
| Desain UI, logo AR & aset satwa | [Figma · ANKARA UI](https://www.figma.com/design/PH7A05t7hYFM8O8LXMfzgM) · aset di [`public/aset/`](public/aset) |
| Arsitektur | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Validasi data & set uji 124 berita | [`docs/validasi/`](docs/validasi) |
| Aturan untuk asisten AI | [`AGENTS.md`](AGENTS.md) |

> README ini mengikuti 9 bagian wajib dari guidebook. Bagian bertanda `[TODO]` diisi sebelum submit.

---

## 1. Project header

| | |
| --- | --- |
| Nama | ANKARA (Angka Kesehatan Nusantara) |
| Jenis | Aplikasi web (PWA ringan), multibahasa |
| Status | v1.0 untuk preliminary Tech League 2026 · live di Vercel |
| Tim | Seka Wira Tamma Aji Firdana (ketua, UI/UX) · Muhammad Fikri Alfarizi (full-stack & AI) · Fadil Anugrahadi · Riyan Hidayatullah |

## 2. Key features

- **Dashboard ANKARA Index** (0–100) per wilayah dan per aspek: udara, hutan & gambut, air & laut, satwa, sosial.
- **Agen Kurator**: menarik berita, data terbuka, dan unggahan publik; mengekstrak lokasi, aspek, waktu; menyiapkan draf entri lewat *tool calling*.
- **Label kredibilitas** A–D (Terverifikasi · Dapat dipertanggungjawabkan · Perlu verifikasi · Tidak kredibel) beserta alasannya.
- **Gerbang persetujuan manusia**: draf entri masuk indeks publik hanya setelah disetujui moderator; aksi keluar (kirim laporan, catat donasi) selalu minta konfirmasi.
- **Tanya ANKARA (Copilot)**: tanya jawab berbasis entri terverifikasi, selalu dengan sumber.
- **Multibahasa** (ID, EN, NL, JA, DE, KO, AR, ZH, Jawa beraksara Jawa), tema gelap/terang, desain Nusantara, ramah perangkat low-end.

## 3. Tech stack

| Lapisan | Teknologi | Versi |
| --- | --- | --- |
| Framework | Next.js (App Router, Turbopack) + React + TypeScript | 16.5.2 · 19.3.1 · 5 |
| Styling | Tailwind CSS + CSS Modules | 4.3.3 |
| i18n | next-intl (9 bahasa, termasuk aksara Jawa dan Arab RTL) | 4.17 |
| Database & Auth | Supabase (PostgreSQL + RLS) · supabase-js | 2.120 |
| LLM & agen | Gemini via Vercel AI SDK (`ai`, `@ai-sdk/google`), tool calling | 7.1 · 4.0 |
| Validasi | Zod | 4.6 |
| Peta & grafik | Leaflet / react-leaflet, Recharts | 1.9 · 3.11 |
| Data otomatis | Vercel Cron: NASA FIRMS, OpenAQ v3, RSS Antara & Mongabay | — |
| Deploy | Vercel | — |

## 4. System prerequisites

- Node.js 20 LTS atau lebih baru (diuji di 22) dan npm
- Git
- Akun Supabase (gratis) dan API key LLM
- API key sumber data: NASA FIRMS (MAP_KEY) dan OpenAQ (opsional, untuk ingest harian)

## 5. Environment variables

Salin `.env.example` menjadi `.env.local`, lalu isi:

| Variabel | Keterangan |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Hanya di server, jangan di-commit |
| `GEMINI_API_KEY` | API key Google AI Studio (Gemini) |
| `ANKARA_GEMINI_MODEL` | Nama model Gemini utama |
| `ANKARA_GEMINI_FALLBACK_MODELS` | Opsional. Model cadangan bila model utama penuh/error, dipisah koma. Bawaan: `gemini-3.7-flash,gemini-3.5-flash-lite` |
| `ANKARA_EDITOR_ID` | ID pengguna Supabase berperan editor (mengajukan draf). Boleh beberapa, dipisah koma |
| `ANKARA_MODERATOR_ID` | ID pengguna berperan moderator (menyetujui). Boleh beberapa, dipisah koma; tidak boleh sama dengan editor |
| `ANKARA_ADMIN_ID`, `ANKARA_REVIEWER_ID` | Peran pencatat dan peninjau dana |
| `NASA_FIRMS_KEY` | MAP_KEY NASA FIRMS untuk ingest titik panas harian |
| `OPENAQ_API_KEY` | API key OpenAQ v3 untuk ingest PM2.5 harian |
| `CRON_SECRET` | Rahasia yang dikirim Vercel Cron ke `/api/cron/*` |

## 6. Getting started

```bash
git clone https://github.com/Wirafada/ankara.git
cd ankara
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev                  # buka http://localhost:3000
```

Database: jalankan berkas di `supabase/migrations/` berurutan (001 → 016) lewat Supabase CLI (`supabase db push`) atau SQL Editor. Data otomatis terisi setelah cron `/api/cron/*` berjalan (jadwal di `vercel.json`).

## 7. Usage example

1. **Peta** (`/peta`): pilih aspek Hutan & Gambut, lihat lencana "data langsung" dari NASA FIRMS dan OpenAQ, klik Kalimantan Tengah.
2. **Moderasi** (`/moderasi`, tanpa login, data contoh): klik **Jalankan agen Kurator**. Agen menyusun rencana, memanggil tools (`get_hotspots`, `get_air_quality`, `search_news`, `cross_check_sources`, `classify_credibility`, `draft_entry`), lalu berhenti di `request_approval`. Setujui, tolak dengan alasan, atau tahan laporan keluar `send_report`.
3. **Meja kurasi** (`/kurasi`, akun demo di bagian 8): editor mengajukan versi, moderator menyetujui atau menolak; data nyata di Supabase.
4. **Tanya ANKARA** (`/chat` atau gelembung di setiap halaman): "Karhutla Kalteng 2023" menjawab dengan angka dan sumber berlabel A–D. "Pantau Kalteng 7 hari" menampilkan rencana, jejak alat, dan menahan klaim bila bukti kurang.
5. **Transparansi** (`/transparansi`): log keputusan dan cara menghitung indeks.

Tangkapan layar: [Beranda](docs/poster/layar/01-beranda.png) · [Peta](docs/poster/layar/02-peta.png) · [Tanya ANKARA](docs/poster/layar/03-tanya-ankara.png) · [Transparansi](docs/poster/layar/04-transparansi.png)

## 8. Demo credentials

| Peran | Untuk | Email | Kata sandi |
| --- | --- | --- | --- |
| Pengunjung | Semua halaman publik, Tanya ANKARA, dan simulasi agen + persetujuan di `/moderasi` | tanpa login | — |
| Editor demo | `/kurasi`: menjalankan agen dan mengajukan draf | `wirafirdana+juri.editor@gmail.com` | `Akundemo1yangPenting` |
| Moderator demo | `/kurasi`: menyetujui atau menolak draf | `wirafirdana+juri.moderator@gmail.com` | `AKunModer4torJuri` |

Editor dan moderator sengaja dua akun berbeda: satu akun tidak bisa mengajukan sekaligus menyetujui. Halaman `/moderasi` memakai data contoh dan menyatakannya di halaman. Akun demo aktif sampai 19 Jan 2027.

## 9. License & acknowledgments

- Lisensi: MIT (lihat `LICENSE`).
- Ide dasar dari esai LEMM 2026 *"ANKARA: Sinergi Pemodelan Matematika dan AI dalam Menghadapi Krisis Alam serta Restorasi Nusantara"* (Seka Wira Tamma Aji Firdana). Fitur agen dan seluruh kode dikembangkan selama periode Tech League (7 Des 2026 – 6 Jan 2027).
- Terinspirasi oleh transparansi data terbuka [NEMESIS (ASSAI)](https://assai.id/nemesis/).
- Sumber data: NASA FIRMS (VIIRS), OpenAQ v3, BPS, KLHK/KLH, Antara (RSS Warta Bumi), Mongabay Indonesia, serta Katalog Data tim. Batas negara tetangga untuk penyaringan titik panas: Natural Earth (domain publik) lewat paket `which-country` (MIT).
- Pemakaian alat bantu AI dalam pengembangan dideklarasikan di Surat Pernyataan Orisinalitas.
- Library pihak ketiga dan lisensinya: Next.js, React, supabase-js, Zod, next-intl, Recharts, Tiptap, KaTeX, fast-xml-parser (MIT) · Vercel AI SDK `ai` dan `@ai-sdk/google` (Apache-2.0) · Leaflet (BSD-2-Clause) · Lucide (ISC) · font Cinzel, Cinzel Decorative, Montserrat (SIL OFL). Daftar lengkap di `package.json`.
