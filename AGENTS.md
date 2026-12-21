# AGENTS.md · konteks untuk asisten AI (Claude, Copilot, Cursor, dll.)

Baca file ini sebelum menulis kode di repo ini.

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

## Tools agen (draf)
`search_news`, `fetch_social_posts`, `get_hotspots`, `get_air_quality`, `classify_credibility`, `cross_check_sources`, `draft_entry`, `compute_index`, `request_approval`, `search_entries`, `send_report` (wajib approval).

Lihat juga `docs/ARCHITECTURE.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
