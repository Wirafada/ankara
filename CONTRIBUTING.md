# Cara kerja di repo ini

## Branch
- `main`: selalu bisa di-deploy (terhubung ke Vercel). Jangan push langsung.
- `dev`: gabungan kerja harian.
- Fitur: `feat/<nama-singkat>` (mis. `feat/dashboard`, `feat/agent-curator`), perbaikan: `fix/<nama>`.

## Alur
1. `git checkout dev && git pull`
2. `git checkout -b feat/<nama>`
3. Commit kecil-kecil, pesan jelas: `feat: kartu skor aspek`, `fix: RTL arab di header`
4. Push lalu buka Pull Request ke `dev`. Minimal satu anggota lain melihat.
5. Wira merge `dev` → `main` saat siap rilis.

## Catatan
- Setiap pemakaian AI dicatat di Notion (AI Context & Prompt Library) karena wajib dideklarasikan.
- Jangan commit `.env.local` atau API key.
