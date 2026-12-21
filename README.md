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
| Status | `[TODO: MVP / v1.0]` |
| Tim | Seka Wira Tamma Aji Firdana (ketua, UI/UX) · Muhammad Fikri Alfarizi (full-stack & AI) · Fadil Anugrahadi · Riyan Hidayatullah |

## 2. Key features

- **Dashboard ANKARA Index** (0–100) per wilayah dan per aspek: udara, hutan & gambut, air & laut, satwa, sosial.
- **Agen Kurator**: menarik berita, data terbuka, dan unggahan publik; mengekstrak lokasi, aspek, waktu; menyiapkan draf entri lewat *tool calling*.
- **Label kredibilitas** A–D (Terverifikasi · Dapat dipertanggungjawabkan · Perlu verifikasi · Tidak kredibel) beserta alasannya.
- **Gerbang persetujuan manusia**: draf entri masuk indeks publik hanya setelah disetujui moderator; aksi keluar (kirim laporan, catat donasi) selalu minta konfirmasi.
- **Tanya ANKARA (Copilot)**: tanya jawab berbasis entri terverifikasi, selalu dengan sumber.
- **Multibahasa** (ID, EN, NL, JA, DE, KO, AR, ZH, Jawa beraksara Jawa), tema gelap/terang, desain Nusantara, ramah perangkat low-end.

## 3. Tech stack

`[TODO: isi versi persis dari package.json]`

| Lapisan | Teknologi | Versi |
| --- | --- | --- |
| Framework | Next.js (App Router) + TypeScript | |
| Styling | Tailwind CSS | |
| i18n | next-intl | |
| Database & Auth | Supabase (PostgreSQL) | |
| LLM & agen | `[Gemini / OpenAI]` via `[Vercel AI SDK / LangChain]` | |
| Peta & grafik | `[MapLibre / Leaflet]`, `[Recharts]` | |
| Deploy | Vercel | — |

## 4. System prerequisites

- Node.js `[TODO: versi, mis. 20 LTS]` dan npm/pnpm
- Git
- Akun Supabase (gratis) dan API key LLM
- `[TODO: API key sumber data, mis. NASA FIRMS MAP_KEY]`

## 5. Environment variables

Salin `.env.example` menjadi `.env.local`, lalu isi:

| Variabel | Keterangan |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon key Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Hanya di server, jangan di-commit |
| `GEMINI_API_KEY` | API key model (Gemini/OpenAI) |
| `FIRMS_MAP_KEY` | Data hotspot NASA FIRMS |
| `NEWS_API_KEY` | `[opsional]` sumber berita |

## 6. Getting started

```bash
git clone https://github.com/Wirafada/ankara.git
cd ankara
npm install
cp .env.example .env.local   # lalu isi nilainya
npm run dev                  # buka http://localhost:3000
```

`[TODO: langkah migrasi/seed database]`

## 7. Usage example

1. Buka Dashboard, pilih wilayah (mis. Kalimantan Tengah).
2. Login sebagai moderator → **Jalankan agen Kurator** → agen menampilkan rencana dan memanggil tools → draf entri muncul di antrean.
3. Setujui / ubah label / tolak tiap draf → indeks diperbarui.
4. Buka **Tanya ANKARA**: "Apa yang terjadi di Kalteng minggu ini? Kirim ringkasannya ke Dinas LH." → agen menyusun jawaban bersumber, lalu **berhenti meminta persetujuan** sebelum mengirim.

`[TODO: tambahkan 2–3 screenshot]`

## 8. Demo credentials

| Peran | Email | Password |
| --- | --- | --- |
| Moderator | `[TODO]` | `[TODO]` |
| Pengguna | `[TODO]` atau tanpa login | — |

Data di akun demo adalah data dummy/contoh.

## 9. License & acknowledgments

- Lisensi: MIT (lihat `LICENSE`).
- Ide dasar dari esai LEMM 2026 *"ANKARA: Sinergi Pemodelan Matematika dan AI dalam Menghadapi Krisis Alam serta Restorasi Nusantara"* (Seka Wira Tamma Aji Firdana). Fitur agen dan seluruh kode dikembangkan selama periode Tech League (7 Des 2026 – 6 Jan 2027).
- Terinspirasi oleh transparansi data terbuka [NEMESIS (ASSAI)](https://assai.id/nemesis/).
- Sumber data: `[TODO: NASA FIRMS, OpenAQ/ISPU, BMKG, dll.]`
- Pemakaian alat bantu AI dalam pengembangan dideklarasikan di Surat Pernyataan Orisinalitas.
- Library pihak ketiga dan lisensinya: `[TODO]`
