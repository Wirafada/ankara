# ANKARA · Tata letak responsif

## Navigasi

|Lebar CSS|Navigasi dan isi|
|---|---|
|320–479 px|Header sticky berisi menu, logo dan akun. Bahasa dan tema ada di laci. Lima tujuan di bawah dengan Tanya di tengah. CTA bertumpuk.|
|480–639 px|CTA berdampingan jika muat, boleh membungkus untuk terjemahan panjang.|
|640–767 px|Pola navigasi tetap. Dialog kampanye kembali ke tengah.|
|768–1023 px|Tablet memakai dock, tanpa rail atau FAB. Ilustrasi kembali di samping judul.|
|1024–1279 px|Header lengkap dengan merek ringkas. Sisakan 84 px di kiri untuk rail dan tooltip. Tanpa dock.|
|≥1280 px|Nama akun dan merek lengkap. Kolom utama tetap dibatasi agar mudah dibaca di layar lebar.|

Kampanye Karhutla mempertahankan pemilih bahasa dan gaya tutur sendiri. Versi web berbagi dock. Versi offline tidak memakai navigasi aplikasi.

## Lapisan dan area aman

- Konten 0, dekorasi di dalam konteks terisolasi, rail 35, header dan dock 40, FAB desktop 45, laci 50. Sisakan 60 untuk modal dan 70 untuk toast. Dialog bawaan browser berada pada top layer. Kursor dekoratif tidak menerima klik.
- Gunakan viewport-fit=cover dan env(safe-area-inset-top) pada header. Tinggi dock memakai variabel --dock-height termasuk inset bawah. Ruang akhir halaman dan scroll-padding mengikuti variabel itu.
- Jangan menargetkan semua nav atau header dari tema halaman. Kecualikan [data-shell] beserta turunannya. Atasi overflow di sumbernya. Tabel boleh digulir di wadah sendiri. Judul dan grafik harus menyesuaikan lebar.
- Gunakan target sentuh 44 × 44 px, jarak 8 px, input minimal 16 px, kontras 4,5 banding 1 untuk teks dan 3 banding 1 untuk judul besar. Sediakan alternatif tabel untuk grafik. Tes dengan keyboard dan reduced motion.

## Sebelum merge

1. Jalankan npm ci, npm run build dan npm start. Gunakan data tamu yang sama untuk pembanding. Pasang alat uji dengan python -m pip install playwright pillow dan python -m playwright install chromium.
2. Pada revisi yang sudah disetujui, jalankan `python scripts/responsive.py --reference ../visual --update`. Periksa 30 gambar. Simpan folder referensi di luar direktori build dan gunakan browser serta font yang sama.
3. Pada kandidat, jalankan `python scripts/responsive.py --reference ../visual`. Ulangi kedua langkah dengan `--theme light`. Jangan memperbarui referensi untuk menutupi perbedaan. Selisih luminans ≥24 pada lebih dari 0,3% piksel menghasilkan gambar pembanding di visual-diffs. Tes memblokir HTTPS eksternal untuk build lokal, jadi periksa font produksi secara terpisah.
4. Uji 320, 360, 375, 390, 412, 430, 768, 1024, 1280, 1366, 1440 dan 1920 px. Balik orientasi, uji zoom browser 200%, teks diperbesar, keyboard virtual dan safe area di perangkat asli.
5. Pastikan lebar dokumen tidak melebihi viewport, CTA bisa ditekan, laci mengunci scroll, Tab berputar dan Escape mengembalikan fokus. Cek alur akun, tabel, peta, pesan anonim dan dialog tanpa transaksi nyata.
6. Jalankan Lighthouse Mobile Accessibility ≥90. Periksa juga Android dan Safari iOS sebelum rilis.

## Bukti

|Tahap|360 px|768 px|1440 px|
|---|---|---|---|
|Main → navigasi|[Gambar](docs/responsive/nav-360.svg)|[Gambar](docs/responsive/nav-768.svg)|[Gambar](docs/responsive/nav-1440.svg)|
|Navigasi → komponen|[Gambar](docs/responsive/after-360.svg)|[Gambar](docs/responsive/after-768.svg)|[Gambar](docs/responsive/after-1440.svg)|

Chromium lokal, 22 Desember 2026. Pada 10 halaman × 15 skenario, overflow dokumen turun dari 25 menjadi 0 pada tema gelap. Tema terang akhir juga 0. Skenario 683 × 384 adalah simulasi reflow 1366 × 768 pada 200%. Teks 125% disimulasikan lewat CSS. Pengukuran ini belum menguji perangkat fisik atau zoom antarmuka browser.
