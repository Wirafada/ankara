# Ruang tamu dan laporan dana

## Coba tanpa akun

Di /profil, aktifkan pencatatan bila diinginkan. Baca artikel dari /entries, simpan bacaan, lalu periksa filter riwayat. Pencatatan dibatasi 100 aktivitas dan tidak menyimpan isi kueri. Nama pena, tema, penanda bacaan dan satu draf /tulis memakai sessionStorage. Ekspor draf sebelum mengakhiri sesi. Penyimpanan ini bisa hilang saat tab ditutup dan bisa dipulihkan oleh browser. Gunakan Akhiri sesi pada perangkat bersama. Jangan simpan informasi sensitif. Editor belum menerbitkan karya atau menyinkronkan akun.

## Konfigurasi lingkungan uji

1. Gunakan proyek Supabase terisolasi. Jalankan funds.sql satu kali, lalu test_funds.sql. Siapkan dua akun uji terpisah. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY saat build. Simpan SUPABASE_SERVICE_ROLE_KEY, ANKARA_ADMIN_ID (UUID pengunggah) dan ANKARA_REVIEWER_ID (UUID pemeriksa) hanya di server.
2. Di /donasi/admin masukkan penerimaan dengan referensi unik dan bukti sintetis JPEG atau MP4 maksimal 3 MiB. Pemeriksa mengunduh bukti privat, memeriksa nominal, lokasi, tanggal dan privasi deskripsi, lalu mencatat alasan keputusan. Ulangi untuk pengeluaran. Uji penolakan, dua klik persetujuan dan pengeluaran di atas saldo. Referensi yang ditolak tetap dicadangkan.
3. Jika GEMINI_API_KEY dan ANKARA_GEMINI_MODEL tersedia, server mengirim wilayah dan kategori ke Gemini saat pengajuan. Model memilih fokus pemeriksaan dari tiga opsi. Jika gagal, pemeriksaan manual tetap berjalan. Model tidak menerima bukti, tidak mengesahkan laporan dan tidak menghitung saldo.
4. Muat ulang /donasi dan cari “Dana Jakarta” di /chat. GET /api/dana hanya menampilkan catatan disetujui, termasuk deskripsi publik. Klik untuk menuju catatan. /api/observasi merujuk laporan melalui nama wilayah. Dana tidak memengaruhi indeks lingkungan. Jika kueri terpotong atau melebihi 1.000 catatan, API menolak menyajikan saldo parsial. Tambahkan paginasi konsisten sebelum skala tersebut.
5. Hanya setelah memeriksa identitas mitra dan tujuan kampanye, isi ANKARA_PARTNER_URL dengan URL HTTPS resmi dan ANKARA_PARTNER_HOST dengan host yang persis sama. Klik keluar tidak mengubah saldo. Belum ada webhook, rekonsiliasi bank atau pembayaran internal. Simulasi hanya lokal.

## Uji regresi

Jalankan npm run typecheck, npm run lint, npm run build, python -m unittest discover -s docs/validasi dan node --import tsx scripts/check-evidence.ts. Untuk scripts/guest.py gunakan Python Playwright dengan Chromium terpasang (opsional variabel CHROMIUM untuk jalur executable). Jalankan npm run start -- --port 3188 tanpa konfigurasi layanan atau mitra, lalu python scripts/guest.py. Tes menggunakan data sintetis lintas wilayah dan emulasi layar, tanpa transaksi.

## Sebelum data nyata

Verifikasi akun, MFA, pembatasan laju, kontrol akses dan sesi di lingkungan staging. Pindahkan bukti base64 dari tabel uji ke penyimpanan privat dengan karantina, pemindaian, validasi isi penuh, penghapusan metadata, kebijakan retensi dan audit akses. Pemeriksaan penanda format awal belum menjamin keamanan file. Jangan memublikasikan bukti mentah. Uji rekonsiliasi mitra, pemulihan, koreksi catatan dan persetujuan bersamaan sebelum peluncuran.

## Kampanye wilayah

Tiga ilustrasi dan cerita usulan di /donasi#gambut, /donasi#udara dan /donasi#sungai adalah contoh. Jangan gunakan judul contoh untuk kampanye berbeda. Cocokkan cerita, izin publikasi, nama penggalang, tujuan dan wilayah sebelum aktivasi. Saat ini satu kampanye per wilayah dan hanya satu mitra aktif per instalasi. Seluruh nominal dan kabar bersumber dari laporan wilayah yang disetujui, tanpa klaim jumlah donatur atau pencairan oleh platform.

Selain URL dan host, isi ANKARA_PARTNER_REGION persis sesuai wilayah serta ANKARA_PARTNER_NAME sesuai nama penggalang yang diperiksa. Format URL yang didukung memakai dua segmen seperti https://example.org/campaign/slug. Beranda tidak diterima. Uji tujuan akhir dan pengalihan secara manual sebelum aktivasi. Respons partner di /api/dana berupa null atau objek dengan href, host, name, region.

Donasi saya menampilkan kampanye tersimpan di sesi dan hari kunjungan pada minggu berjalan WIB dari maksimum 100 aktivitas jika riwayat diaktifkan. Tanpa konfirmasi transaksi dari mitra, statistik donasi pribadi tidak tersedia.
