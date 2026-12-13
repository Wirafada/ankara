# Arsitektur ANKARA (draf awal, untuk diputuskan Fikri)

## Gambaran

```
[Browser / PWA] ──► Next.js (Vercel)
                     ├─ Halaman: Dashboard · Berita · Tanya ANKARA · Moderasi · Solusi & Edukasi · Aksi
                     ├─ /api/agent/curate   ← agen Kurator (rencana → tools → draf entri)
                     ├─ /api/agent/ask      ← Copilot (RAG atas entri disetujui)
                     └─ /api/approvals      ← gerbang persetujuan manusia
                              │
                              ▼
                     Supabase (Postgres + Auth)
                              ▲
        Sumber luar: berita/RSS · media sosial publik · NASA FIRMS · kualitas udara · BMKG · IUCN
                              ▲
                     LLM (function calling)
```

## Alur agen Kurator
1. Moderator/cron memberi tugas: "pantau Kalteng 7 hari".
2. Agen membuat rencana (ditampilkan di UI).
3. Agen memanggil tools: `search_news`, `fetch_social_posts`, `get_hotspots`, `get_air_quality`.
4. Untuk tiap temuan: `classify_credibility` + `cross_check_sources` → `draft_entry` (status `pending`).
5. **Berhenti.** Draf masuk antrean `approvals`.
6. Moderator setujui/ubah/tolak → bila disetujui: `compute_index` memperbarui snapshot indeks, log tercatat.

## Alur Copilot
Pertanyaan → rencana → `search_entries` (hanya `approved`) + data live → jawaban bersumber. Aksi keluar (`send_report`) → kartu persetujuan → baru dieksekusi.

## Skema DB (draf)
- `regions` (id, nama, provinsi, geojson)
- `sources` (id, url, jenis: resmi/media/medsos, diambil_pada)
- `entries` (id, judul, ringkasan, aspek, region_id, waktu_kejadian, label A–D, skor_keyakinan, alasan, status: pending/approved/rejected)
- `entry_sources` (entry_id, source_id, peran: konfirmasi/bantah/pendukung)
- `approvals` (id, entry_id/aksi, diputuskan_oleh, keputusan, alasan, waktu)
- `index_snapshots` (region_id, aspek, nilai, waktu)
- `agent_runs` (id, tugas, rencana JSON, langkah JSON, status)
- `ledger` (opsional: donasi/iklan UMKM, masuk/keluar)

## Rumus indeks
I = w1·A_AQI + w2·G_Peat + w3·W_Water + w4·B_Bio + w5·S_Sosial, nilai 0–100, bobot per wilayah (dari esai LEMM 2026, ditambah aspek sosial). `[TODO: normalisasi tiap sub-indeks]`
