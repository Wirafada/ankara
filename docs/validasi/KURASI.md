# Kurasi karhutla

## Jalur pembaca
Buka /chat dan pilih “Pantau Kalteng 7 hari”. Tanggal dihitung menurut WIB termasuk hari ini. Titik panas harian NASA FIRMS ditampilkan per hari. Hari tanpa data ditandai tidak terpantau, dan kesimpulan tren ditahan sampai tujuh hari lengkap. Bila tidak ada data harian sama sekali, sistem menahan klaim. Pilih “Periksa arsip 2024” untuk menghitung perubahan terhadap 2023 dan median 2020–2022. Jawa Barat juga memiliki lima pengamatan. DKI Jakarta hanya memiliki satu sehingga perbandingan ditahan. Hasil bersifat deskriptif. Pemeriksaan memakai satu seri BPS tanpa konfirmasi independen atau penarikan data langsung.

POST /api/agent/ask menerima tugas region dan period atau pencarian query. Pengunjung memakai aturan lokal, tanpa biaya API model. Riwayat tamu tidak menyimpan teks pertanyaan. Tombol contoh untuk kurasi tersedia di Tanya ANKARA.

## Jalur petugas untuk staging
1. Gunakan proyek Supabase terisolasi. Tinjau dan jalankan docs/validasi/curation.sql sekali. Skema menggunakan tabel ankara_current dan ankara_log dengan akses melalui server. Jangan menyimpan kunci dalam repositori.
2. Buat dua akun uji berbeda. Atur NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY saat build. Hanya server yang memegang SUPABASE_SERVICE_ROLE_KEY, ANKARA_EDITOR_ID dan ANKARA_MODERATOR_ID berupa dua UUID pengguna berbeda.
3. Untuk mengaktifkan dua panggilan alat, atur GEMINI_API_KEY dan ANKARA_GEMINI_MODEL di server. Model hanya menerima wilayah, periode dan seri angka saat penyusun mengajukan draf. Alat search_entries dan cross_check_sources dipanggil dalam urutan terbatas. Penghitungan lokal menentukan angka dan kelayakan. Kegagalan model ditandai dan kembali ke aturan lokal. Ini belum merupakan perencanaan otonom lintas sumber. Model tidak pernah diberi alat publikasi.
4. Masuk di /kurasi sebagai penyusun dan ajukan catatan untuk Kalteng. Moderator di sesi terpisah memuat ulang antrean, memeriksa bukti dan menuliskan alasan. Tinjau isi catatan untuk mencegah publikasi informasi pribadi. Kolom alasan bersifat internal. Hanya versi disetujui terlihat di /entries, termasuk catatan penyusun. Buka ulang halaman setelah keputusan. Tab aktif memeriksa ulang setiap menit atau saat fokus kembali.
5. Ubah catatan lalu ajukan ulang. Permintaan publik berikutnya tidak boleh menampilkan versi lama. Keputusan ulang atau keputusan untuk versi lama harus menghasilkan 409. Penolakan mencegah publikasi. Tidak ada pengaruh otomatis terhadap indeks atau dana.

## Pengujian
- npm run typecheck, npm run lint, npm run build
- node --import tsx scripts/check-curation.ts menguji dua periode, data tak lengkap, unit, duplikat tahun, perubahan wilayah cakupan, respons model sintetis dan kegagalan model.
- node --import tsx scripts/check-titik-panas.ts menguji ringkasan titik panas halaman Karhutla: hari WIB, titik ganda, hari tidak terpantau.
- Pasang @electric-sql/pglite@0.6.3 sebagai dependensi uji sementara (npm install --no-save --package-lock=false @electric-sql/pglite@0.6.3). Jalankan node --import tsx scripts/check-review.mjs. Tes memakai PGlite dan transport Auth/PostgREST tiruan tanpa kredensial asli.
- Jalankan build tanpa konfigurasi layanan di port 3188 dan python scripts/curation.py dengan Playwright Chromium. Opsional atur CHROMIUM dan ANKARA_URL. Ulangi scripts/guest.py dan scripts/karhutla.py.
- Sebelum rilis, uji akun staging asli, rotasi sesi, konsistensi dua petugas bersamaan, pemulihan koneksi, pembatasan biaya serta laju pengajuan, dan akses melalui perangkat fisik. Uji juga skenario kuota habis. Hasil lokal tidak menjamin kesiapan produksi.
