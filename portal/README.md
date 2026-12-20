# ANKARA · Developer Portal

Portal internal tim (link terpisah dari aplikasi): dokumentasi API yang bisa dicoba langsung, input data ke Katalog Notion, pelacak isi folder Drive, status integrasi, dan unduhan OpenAPI 3.1.

- Semua isi khas proyek ada di [`portal.config.ts`](portal.config.ts). Untuk tim lain: salin folder `portal/`, ubah file itu, deploy.
- Kunci akses bersama dicek di server; sesi disimpan di cookie httpOnly bertanda tangan (12 jam). Token Notion dan akun layanan Google hanya ada di env server.
- Live API Runner hanya meneruskan permintaan ke endpoint yang terdokumentasi di aplikasi target (bukan proxy bebas).

## Deploy (Vercel)

1. New Project → impor `Wirafada/ankara` → **Root Directory: `portal`** → Deploy.
2. Settings → Environment Variables (diketik sendiri oleh pemilik akun), lalu Redeploy:

| Variabel | Isi |
| --- | --- |
| `PORTAL_ACCESS_KEY` | Kunci akses bersama tim, minimal 16 karakter |
| `PORTAL_SESSION_SECRET` | Opsional, string acak ≥ 32 karakter (tanpa ini dipakai kunci akses) |
| `PORTAL_TARGET_URL` | `https://ankara-nusantara.vercel.app` |
| `NOTION_TOKEN` | Token integrasi internal Notion |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Isi file JSON akun layanan Google (satu baris) |

## Menyambungkan Notion

1. Buka <https://www.notion.so/profile/integrations> → **New integration** → tipe *Internal*, workspace tim → Save.
2. Salin *Internal Integration Secret* → tempel sebagai `NOTION_TOKEN` di Vercel.
3. Di Notion, buka halaman **Data Science Hub** → `•••` → **Connections** → tambahkan integrasi tadi (Katalog Data ikut terbagi).

## Menyambungkan Google Drive (baca saja)

1. <https://console.cloud.google.com> → buat proyek → **APIs & Services → Enable APIs** → aktifkan **Google Drive API**.
2. **IAM & Admin → Service Accounts → Create** → setelah jadi, tab **Keys → Add key → JSON** (file terunduh).
3. Tempel seluruh isi file JSON sebagai `GOOGLE_SERVICE_ACCOUNT_JSON` di Vercel. Simpan file aslinya di tempat aman, jangan di repo atau chat.
4. Di Drive, bagikan folder **03 Database** ke email akun layanan (`…@….iam.gserviceaccount.com`) sebagai **Viewer**.

## Lokal

```bash
cd portal
npm install
PORTAL_ACCESS_KEY=kunci-uji-lokal-123456 npm run dev   # http://localhost:3200
```
