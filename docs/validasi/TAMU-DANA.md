# Ruang tamu dan laporan dana

## Coba tanpa akun

Di /profil, aktifkan pencatatan bila diinginkan. Baca artikel dari /entries, simpan bacaan, lalu periksa filter riwayat. Pencatatan dibatasi 100 aktivitas dan tidak menyimpan isi kueri. Nama pena, tema, penanda bacaan dan satu draf /tulis memakai sessionStorage. Ekspor draf sebelum mengakhiri sesi. Penyimpanan ini bisa hilang saat tab ditutup dan bisa dipulihkan oleh browser. Gunakan Akhiri sesi pada perangkat bersama. Jangan simpan informasi sensitif. Editor belum menerbitkan karya atau menyinkronkan akun.

## Konfigurasi lingkungan uji

1. Gunakan proyek Supabase terisolasi. Jalankan funds.sql satu kali, lalu test_funds.sql. Siapkan dua akun uji terpisah. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY saat build. Simpan SUPABASE_SERVICE_ROLE_KEY, ANKARA_ADMIN_ID (UUID pengunggah) dan ANKARA_REVIEWER_ID (UUID pemeriksa) hanya di server.
2. Di /donasi/admin masukkan penerimaan dengan referensi unik dan bukti sintetis JPEG atau MP4 maksimal 3 MiB. Pemeriksa mengunduh bukti privat, memeriksa nominal, lokasi, tanggal dan privasi deskripsi, lalu mencatat alasan keputusan. Ulangi untuk pengeluaran. Uji penolakan, dua klik persetujuan dan pengeluaran di atas saldo. Referensi yang ditolak tetap dicadangkan.
3. Jika GEMINI_API_KEY dan ANKARA_GEMINI_MODEL tersedia, server mengirim wilayah dan kategori ke Gemini saat pengajuan. Model memilih fokus pemeriksaan dari tiga opsi. Jika gagal, pemeriksaan manual tetap berjalan. Model tidak menerima bukti, tidak mengesahkan laporan dan tidak menghitung saldo.
4. Muat ulang /donasi dan cari “Dana Jakarta” di /chat. GET /api/dana hanya menampilkan catatan disetujui, termasuk deskripsi publik. Klik untuk menuju catatan. /api/observasi merujuk laporan melalui nama wilayah. Dana tidak memengaruhi indeks lingkungan. Jika kueri terpotong atau melebihi 1.000 catatan, API menolak menyajikan saldo parsial. Tambahkan paginasi konsisten sebelum skala tersebut.
5. Pembayaran eksternal dinonaktifkan selama demo, termasuk bila variabel mitra terisi.

## Uji regresi

Jalankan npm run typecheck, npm run lint, npm run build, python -m unittest discover -s docs/validasi dan node --import tsx scripts/check-evidence.ts. Untuk scripts/guest.py gunakan Python Playwright dengan Chromium terpasang (opsional variabel CHROMIUM untuk jalur executable). Jalankan npm run start -- --port 3188 tanpa konfigurasi layanan atau mitra, lalu python scripts/guest.py. Tes menggunakan data sintetis lintas wilayah dan emulasi layar, tanpa transaksi.

## Sebelum data nyata

Verifikasi akun, MFA, pembatasan laju, kontrol akses dan sesi di lingkungan staging. Pindahkan bukti base64 dari tabel uji ke penyimpanan privat dengan karantina, pemindaian, validasi isi penuh, penghapusan metadata, kebijakan retensi dan audit akses. Pemeriksaan penanda format awal belum menjamin keamanan file. Jangan memublikasikan bukti mentah. Uji rekonsiliasi mitra, pemulihan, koreksi catatan dan persetujuan bersamaan sebelum peluncuran.

## Kampanye wilayah

Tiga ilustrasi dan cerita usulan di /donasi#gambut, /donasi#udara dan /donasi#sungai adalah contoh. Jangan gunakan judul contoh untuk kampanye berbeda. Cocokkan cerita, izin publikasi, nama penggalang, tujuan dan wilayah sebelum aktivasi. Saat ini satu kampanye per wilayah tanpa mitra aktif. Seluruh nominal dan kabar bersumber dari laporan wilayah yang disetujui, tanpa klaim jumlah donatur atau pencairan oleh platform.

GET /api/dana mengembalikan partner null. Tidak ada tautan pembayaran dari sketsa.

Donasi saya menampilkan kampanye tersimpan di sesi dan hari kunjungan pada minggu berjalan WIB dari maksimum 100 aktivitas jika riwayat diaktifkan. Tanpa konfirmasi transaksi dari mitra, statistik donasi pribadi tidak tersedia.

## Sketsa Karhutla
Buka /donasi/karhutla atau ikuti tombol Coba demo Karhutla di /donasi. Nominal, jumlah donasi, penyaluran dan kabar merupakan contoh terpisah dari buku dana. Tidak ada SDK iklan, QR aktif, callback pembayaran atau penyimpanan pesan ke server. Pesan dan penanda dalam sketsa hilang saat dimuat ulang. Pesan anonim tidak menyimpan nama panggilan. Tombol salin menyalin isi pesan ke clipboard pengguna.

messages/karhutla.json menyimpan antarmuka id, en, ja dengan dua variasi untuk ajakan dan ucapan terima kasih. messages/jawa.json memuat kelompok aksara, sandhangan, tanda baca, swara, angka, frasa dan padanan informal. Urutan kata ialah Latin, aksara, Indonesia, Inggris, Jepang. Urutan ungkapan ialah Indonesia, Inggris, Jepang. Gunakan sebagai contoh awal dan tinjau dengan penutur sebelum rilis. Pencarian dua tulisan hanya untuk entri kamus. Papan ketik memasukkan Unicode apa adanya, tanpa pemeriksa ejaan. Referensi interaksi https://aksarajawa.id/ dan tangkapan layar kampanye pengguna. Font Noto Sans Javanese dari @fontsource/noto-sans-javanese 5.3.1 disematkan di jawa.css, lisensi di OFL.txt.

Uji dengan python scripts/karhutla.py setelah server berjalan di port 3188. Atur DEMO ke URL untuk menguji salinan mandiri. Rasio dihitung dari teks DOM di atas latar warna solid, tanpa teks di atas ilustrasi, placeholder atau kontrol bawaan browser. Uji perangkat nyata dan pembaca layar tetap diperlukan.
