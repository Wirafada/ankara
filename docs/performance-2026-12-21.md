# ANKARA · Pengukuran 21 Desember 2026

Baseline main `6d631ac` dan kandidat `708b4cb` (#30–33). Hasil berlaku untuk build produksi Next 16.5.2 lokal. Rekonstruksi memakai salinan proyek terdahulu beserta perubahan main dari GitHub, aset satwa dari Vercel dan SVG repo. Halaman publik Vercel merespons tetapi kesamaan revisi, lokasi CDN dan waktu jaringan Indonesia belum terverifikasi.

## Prioritas menurut dampak dan usaha

|Masalah|Penyebab yang diamati|Dampak terukur|Tindakan|Prioritas|
|---|---|---|---|---|
|Unduhan bersama di tiap rute|Sembilan kamus diimpor sinkron|395 KiB di beranda, turun 61 KiB setelah pemisahan|#30 impor sesuai pilihan, gunakan ID saat gagal|P0|
|Render saat diam|Animasi terus berjalan dan tween peta ke posisi yang sama|11 animasi beranda pada satu sampel, 20 commit awal peta|#31 hentikan pekerjaan tanpa perubahan, otomatisasi Mode Ringan|P0|
|Pemilihan gambar|Dua PNG terang dimuat bahkan saat tema gelap|235.162 → 44.090 byte gelap, 168.325 → 37.630 terang|#32 srcset dari server dan prioritas emblem|P0|
|Saldo chat|Membaca semua transaksi untuk satu wilayah|61.007 → 102 byte JSON dalam simulasi|#33 proyeksi wilayah dan ringkasan server|P0|
|Pemuatan berita berulang|Setiap event fokus memulai fetch|6 → 1 request selama respons 180 ms|#33 satu permintaan aktif, timeout|P0|
|JS dan hidrasi masih berat|Runtime bersama, validasi, akun dan UI global|334 KiB di beranda, sekitar 143 KiB potensi penghematan menurut audit unused JS|Pisahkan klien akun dan isi dialog, ukur ulang login dan akses tamu|P0 berikutnya|
|Waktu muncul konten|Banyak rute masih >2.500 ms|Peta 3.219 ms pada kandidat|Ukur font asli, pindahkan teks statis ke server, pecah atlas|P1|
|Data dan AI produksi|Belum ada pengukuran staging|Belum tersedia|Ukur p50/p95, EXPLAIN ANALYZE dengan RLS dan waktu respons Gemini|P1|

## Lighthouse Mobile

Chromium headless 158, Lighthouse 13.9.1, simulasi Slow 4G RTT 150 ms dan 1.638,4 kbit/s, CPU 4×. Satu navigasi per baris kecuali jika dinyatakan. HTTPS eksternal diblokir sehingga font Google tidak ikut ditransfer. Jumlah request dari network-requests termasuk percobaan gagal. Tanpa kredensial, rute berita dan donasi menguji kondisi layanan tidak tersedia. JS dihitung dari berkas skrip yang diminta lalu digzip terpisah dengan zlib. TBT adalah metrik lab. INP lapangan belum tersedia. Kolom kosong berarti Lighthouse tidak mengukur LCP, bukan skor nol.

|Rute awal|Skor|LCP ms|TBT ms|CLS|JS gzip KiB|Request|
|---|---:|---:|---:|---:|---:|---:|
|/|88|3456|151|0.0000|395|25|
|/admin/konten|76|3387|592|0.0000|367|19|
|/auth/login|91|3212|121|0.0000|368|19|
|/auth/lupa|86|3385|244|0.0000|366|19|
|/auth/reset|89|3505|117|0.0000|368|22|
|/auth/signup|67|3227|1434|0.0000|368|19|
|/chat|86|3308|280|0.0000|371|17|
|/daerah|87|3639|180|0.0000|373|16|
|/dashboard|88|3419|187|0.0000|373|16|
|/data|89|3378|159|0.0012|393|18|
|/donasi|87|3447|193|0.0031|374|21|
|/donasi/admin|—|—|—|0.0000|368|19|
|/donasi/karhutla|—|—|—|0.0000|362|17|
|/entries|87|3364|237|0.0000|371|23|
|/isu/karhutla|88|3506|145|0.0000|394|18|
|/kurasi|—|—|—|0.0000|378|23|
|/moderasi|86|3444|241|0.0000|383|17|
|/pengaturan|76|3421|589|0.0000|365|17|
|/penghargaan|88|3763|88|0.0000|384|20|
|/peta|80|3719|343|0.0000|387|17|
|/peta/detail|87|3614|144|0.0008|390|17|
|/profil|85|3598|228|0.0000|369|20|
|/pustaka|90|3324|156|0.0000|371|16|
|/satwa|87|3873|110|0.0000|385|21|
|/sekitar|85|3732|204|0.0000|394|18|
|/suara|88|3644|122|0.0000|385|18|
|/transparansi|90|3356|127|0.0000|384|17|
|/tulis|90|3225|153|0.0000|369|16|

`/laporan` mengembalikan 404 melalui notFound(). `/dashboard` memakai halaman daerah. Rute dinamis tiap satwa dan provinsi belum diukur satu per satu.

|Rute setelah #33|Skor|LCP ms|TBT ms|CLS|JS gzip KiB|Request|
|---|---:|---:|---:|---:|---:|---:|
|/|97|1928|111|0.0000|334|25|
|/peta|91|3219|101|0.0000|326|17|
|/pengaturan|89|3321|174|0.0000|305|17|
|/chat|93|3019|98|0.0000|311|17|
|/data|93|3060|102|0.0012|332|18|
|/entries|92|2979|166|0.0000|311|23|
|/donasi|88|3216|221|0.0031|314|21|

## Perubahan per PR

|Tahap|JS gzip beranda KiB|LCP beranda ms|TBT ms|Temuan|
|---|---:|---:|---:|---|
|main|395|3456|151|Semua kamus disertakan|
|#30|334|3328|95|Sembilan bahasa diuji, error hidrasi Pengaturan 1 → 0|
|#31|334|2205|133|Judul tampil sejak awal, pengaturan tersimpan setelah reload|
|#32|334|1917|94|Median tiga navigasi, LCP 1913–1931 ms. DPR 2, 360 px, 5 gambar di setiap tema|
|#33|334|1928|111|Kontrak GET lengkap tetap 61.007 byte pada fixture 300 baris, saldo dan tautan riwayat tetap tersedia|

Variasi antar-run tinggi. Selisih waktu setiap tahap tidak mengisolasi penyebab. Tidak ada klaim signifikansi. Hasil ukuran lebih stabil. Versi percobaan dengan next/image di komponen klien menambah 6 KiB sehingga diganti getImageProps di server. Preload dengan mode CORS yang sesuai menghilangkan permintaan ikon kedua.

## Chrome Performance dan React

CDP devtools.timeline pada 360 × 800, bahasa Indonesia, 4 inti dilaporkan, CPU 6×, jeda 2,2 detik setelah DOMContentLoaded dan gulir bolak-balik selama 2,4 detik. Pasangan pengukuran berurutan pada host bersama. FPS diestimasi dari callback requestAnimationFrame, bukan frame yang dijamin tampil di panel fisik. Kolom tugas hanya mencakup jendela gulir. Angka 0 berarti tidak ada tugas >50 ms teramati.

|Rute|FPS awal → akhir|Jumlah tugas >50 ms|Terpanjang ms|Layerize total ms|
|---|---:|---:|---:|---:|
|/|33 → 54|3 → 1|533 → 197|220 → 8|
|/peta|52 → 60|2 → 0|186 → 0|323 → 7|
|/data|52 → 60|2 → 1|307 → 65|180 → 3|
|/pengaturan|53 → 60|1 → 0|315 → 0|157 → 3|

Pada pengujian lain kandidat beranda dan peta mencapai 247 dan 357 ms per tugas saat gulir. Saat pemuatan awal masih ada tugas hingga 521 ms pada beranda dalam pasangan terakhir. Belum lulus target stabil. Beranda mencatat 85 Layout dan 8 Paint sebelum perubahan, tidak ada event tersebut selama gulir akhir. Ini belum membuktikan penyebab forced layout. Lebar /data turun 379 → 360 px. Hook React DevTools mencatat 22 → 8 commit root awal peta dalam pasangan terakhir. Belum ada atribusi durasi per komponen melalui React Profiler.

## Bundle dan layanan

Next Turbopack experimental-analyze -o dan pemeriksaan chunk aktual menunjukkan file bersama berisi kamus sekitar 94.500 byte gzip, chunk campuran dengan Supabase 82.114 byte, React 71.941 byte, Next 49.471 byte dan Zod 33.504 byte pada baseline. Ukuran tersebut milik chunk, bukan perkiraan biaya tiap pustaka. Tidak ada dasar untuk menyalahkan Mapbox atau Recharts dari daftar dependensi saja. Angka unused JS adalah potensi penghematan untuk satu navigasi.

Manifest build 35/35 rute melewati 170 KiB pada kedua versi. JS beranda statis 394,9 → 318,2 KiB. Lighthouse juga mengambil kamus Inggris sekitar 16 KiB secara dinamis. Gunakan hasil Network saat menilai target.

GET /api/observasi sudah dilayani sebagai snapshot statis lokal. Saldo tetap no-store. Mock PostgREST menghasilkan penerimaan 100.000, pengeluaran 50.000, saldo 50.000 pada kedua versi. Ringkasan menolak data terpotong. Lebih dari 1.000 transaksi per wilayah perlu agregasi database teruji. Belum mengubah indeks, RLS atau skema. Pencarian /api/agent/ask memakai lookup lokal. Gemini berada di server untuk kurasi dan saran pemeriksaan dengan batas 16 dan 5 detik. Belum melakukan streaming atau cache keputusan moderator. Jangan tampilkan draf yang belum disetujui sebagai data sah.

## Urutan pemeriksaan lanjutan

1. Jalankan ulang 3–5 kali pada preview dan Android 2–4 GB. Rekam trace saat zoom, mengetik, ganti tema dan kembali ke aplikasi. Selidiki NO_LCP dengan font asli.
2. Profilkan commit React memakai build profiling. Uji pemisahan Supabase dan Zod per fitur, pemuatan aksara sesuai pilihan, pemuatan font lokal dan skeleton berdasarkan ukuran akhir.
3. Audit kueri staging, deduplikasi sesi dan pagination. Ukur latensi Gemini terpisah dari lookup. Tambahkan streaming hanya untuk teks yang memang boleh dibaca sebelum validasi akhir.
4. Uji ulang aksesibilitas, INP, login, data privat dan rollback aksi optimistis sebelum rilis.

## Pemeriksaan fungsi

Chromium berhasil melakukan zoom Indonesia → pulau → provinsi dan kembali satu tingkat pada Mode Ringan dan Penuh. Chat menampilkan saldo simulasi Jakarta dan tautan riwayat. Beralih sembilan bahasa termasuk RTL dan aksara Jawa serta menyimpan tiga pilihan mode berhasil. Tiga rute NO_LCP mengembalikan teks dalam pemeriksaan browser terpisah. ESLint berkas perubahan tanpa error dengan dua peringatan impor useGuest lama.
