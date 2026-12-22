# Performa ANKARA

Prioritaskan Android RAM 2–4 GB. [Baseline dan hasil 21 Desember 2026](docs/performance-2026-12-21.md).

## Batas rilis

- Setiap halaman di bawah 170 KiB JS gzip, termasuk kamus dan impor dinamis yang langsung dimuat.
- Lighthouse Mobile Slow 4G dan CPU 4×. Performance ≥85, LCP <2,5 detik, CLS <0,1. Catat TBT. Ukur INP p75 <200 ms dari interaksi nyata.
- CPU 6×. Gulir dan animasi mendekati 60 fps. Tidak ada tugas >200 ms saat interaksi. Selidiki semua tugas >50 ms.
- Angka saat ini masih melampaui anggaran. Sertakan selisih per rute dan penyebab jika terjadi regresi.

## Mode Ringan

Buka Pengaturan → Aksesibilitas → Mode Ringan. Otomatis memakai kelas `.lite` di HTML bila CPU ≤4 inti, memori yang dilaporkan ≤4 GB, hemat data aktif, koneksi slow-2g/2g/3g atau laju frame <35 fps selama sampel awal sekitar 900 ms. Pilih Ringan atau Penuh untuk menimpa deteksi. Preferensi mengurangi gerak tetap berlaku. Pilihan disimpan di perangkat.

Gunakan warna tema solid dan gambar statis sebagai dasar. Batasi animasi pada transform dan opacity. Hindari blur bertumpuk, animasi ukuran atau posisi, video otomatis, dan event gulir yang memicu render. Tandai dekorasi berulang dengan `data-loop` agar Motion dapat menjedanya saat keluar layar. Jangan sembunyikan judul atau tombol utama sampai hidrasi. Cadangkan ruang gambar dan konten tertunda.

## Sebelum merge

- [ ] Jalankan `npm ci`, `npm run build`, lalu `node scripts/performance-budget.mjs`. Tambahkan `--strict` untuk keluar dengan kode 1 saat ada pelanggaran. Periksa juga Network karena manifest build tidak memasukkan semua impor dinamis.
- [ ] Jalankan `npx next experimental-analyze -o`. Periksa modul bersama dan pastikan rute lain tidak memuat paket fitur baru.
- [ ] Bandingkan median minimal tiga navigasi cache dingin per rute di main dan PR pada mesin yang sama, tanpa pekerjaan paralel. Catat versi Chrome, locale, jaringan, kegagalan permintaan dan kondisi cache server.
- [ ] Uji 360 px, terang dan gelap, tiga mode, reduced motion, RTL, Jawa, pembaca tamu dan akun. Coba zoom peta, buka chat, ubah bahasa, navigasi keyboard dan kembali dari tab lain.
- [ ] Periksa trace CPU 6× dan React Profiler. Uji pada Android fisik sebelum menyatakan lulus.
- [ ] Prefetch spekulatif hanya saat ada indikasi niat dan Mode Ringan serta hemat data mati. Batasi kolom, cek RLS dan rencana query di staging. Jangan cache bersama data pribadi, hasil moderasi atau dana. Pertahankan persetujuan manusia sebelum publikasi.
