# Bahan gambar ANKARA

Semua bahan visual untuk dipakai langsung di kode. Taruh folder ini di `public/aset/` pada project Next.js.

| Folder | Isi | Cara pakai |
| --- | --- | --- |
| `satwa/` | Ilustrasi satwa gaya wayang: badak, harimau, orangutan, komodo, cendrawasih. `*.svg` (warna ikut tema) + `*-terang.png` / `*-gelap.png` (transparan, 720 px) | SVG: tempel inline atau pakai komponen di bawah, warnanya mengikuti `color` CSS. PNG: cadangan untuk poster, slide, atau `<img>` |
| `ornamen/` | Motif awan mega mendung (indigo + emas), SVG + PNG | Dekorasi pojok hero, header, kartu donasi. Pakai `opacity` 0.2–0.5 supaya teks tetap terbaca |
| `logo/` | `ankara-gunungan.svg` (ikon gunungan), `ankara-wordmark.svg` (tulisan ANKARA_) | Wordmark memakai font Cinzel Decorative + Montserrat, jadi font itu harus dimuat di halaman |
| `peta/` | `indonesia-provinsi.geojson` (WGS84, untuk MapLibre/Leaflet) dan `indonesia-provinsi-svgpath.json` (path SVG siap pakai, viewBox 1000×463, plus titik tengah tiap provinsi) | GeoJSON untuk peta zoom sungguhan. JSON path untuk peta SVG ringan |
| `tema/` | `tokens.json` (warna mode terang/gelap, 5 aksen pastel, skala status, warna kredibilitas, font) dan `theme.css` (CSS variable, mode `data-mode="terang|gelap|sistem"`) | Import `theme.css` di `app/globals.css`, lalu set `data-mode` di `<html>` |
| `latar/` | Latar kedaerahan: `batik-terang/gelap.svg` (motif paisley tone-on-tone, ubin 240 px), `batik-biru.svg` (banner biru penuh), `kawung-terang/gelap/emas.svg` (ubin 80 px), `langit-sudut.svg` + `langit-sudut-kiri.svg` (awan mega mendung tegas, emas), `langit-tepi.svg` (pinggiran awan vertikal) | Lihat contoh CSS di bawah |
| `pratinjau/` | Lembar pratinjau semua satwa | Hanya untuk dilihat |

## Font

- Judul: **Cinzel** · wordmark: **Cinzel Decorative** · isi: **Montserrat**
- Pilihan lain di pengaturan: Plus Jakarta Sans, Atkinson Hyperlegible
- Semua dari Google Fonts (lisensi OFL). Di Next.js pakai `next/font/google`.

## Contoh CSS latar

```css
/* Batik halus, ikut mode */
.latar-batik { background: url(/aset/latar/batik-terang.svg) 0 0 / 260px repeat, var(--bg); }
[data-mode="gelap"] .latar-batik { background-image: url(/aset/latar/batik-gelap.svg); }
/* Kawung */
.latar-kawung { background: url(/aset/latar/kawung-terang.svg) 0 0 / 90px repeat, var(--bg); }
/* Langit mega mendung di pojok */
.latar-langit {
  background:
    url(/aset/latar/langit-sudut.svg) right -40px top 96px / 520px auto no-repeat fixed,
    url(/aset/latar/langit-sudut-kiri.svg) left -60px bottom -40px / 520px auto no-repeat fixed,
    var(--bg);
}
```

## Contoh komponen satwa (Next.js)

```tsx
// components/SatwaWayang.tsx
import Badak from "@/public/aset/satwa/badak.svg"; // butuh @svgr/webpack
export function SatwaWayang() {
  return <Badak className="h-32 w-auto text-[var(--ink)]" aria-label="Badak Jawa" />;
}
```

Tanpa SVGR: `<img src="/aset/satwa/badak-terang.png" alt="Badak Jawa">` dan ganti ke `-gelap.png` saat mode gelap.

## Sumber & lisensi

- Batas provinsi: Natural Earth (domain publik), 33 provinsi. Belum memuat Kalimantan Utara terpisah dan pemekaran Papua 2022. Untuk versi final, pertimbangkan data BIG (Ina-Geoportal).
- Ilustrasi satwa, ornamen mega mendung, dan logo gunungan dibuat untuk ANKARA dengan bantuan AI (Claude). **Wajib dideklarasikan di Surat Pernyataan Orisinalitas.** Wira bisa menggambar ulang atau memperhalus di Figma.
- Angka di prototype adalah data contoh.
