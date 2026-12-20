# ANKARA · Uji desain dan data

Materi kerja untuk Wira, Riyan dan Fadil, 18 Desember 2026. Simulasi lokal terpisah dari aplikasi Next.js. Semua nilai dalam simulasi bersifat fiktif.

## Skenario untuk Wira

Usulan pengguna utama adalah moderator informasi daerah. Ia harus memilih apakah suatu laporan layak mengubah indeks publik. Saat data tersebar di beberapa portal, ia perlu membuka sumber satu per satu dan menjelaskan keputusannya kepada pembaca. Untuk mengukur dampak pada pekerjaan redaksi digital, bandingkan median waktu per keputusan dan jumlah keputusan yang disertai bukti sebelum dan sesudah memakai ANKARA. Gunakan kasus setara dan urutan uji bergantian. Jangan menyatakan penghematan sebelum ada hasil.

Buka [moderasi.html](moderasi.html) dari salinan lokal di browser. Coba ketiga tindakan dengan mengulang simulasi. Agen, stasiun, dan nilai sudah disimulasikan. Tidak ada panggilan model, publikasi atau penyimpanan permanen.

| Uji | Hasil yang diharapkan |
| --- | --- |
| Alasan kosong atau spasi | Tidak ada keputusan |
| Setujui dengan alasan | Skor 75,0 menjadi 73,3 dan satu log |
| Revisi atau tolak | Skor tetap 75,0 dan alasan terlihat |
| Klik berulang | Tetap satu log |
| Layar 390, 834, 1440 px | Periksa keterbacaan, fokus keyboard dan tombol di kedua tema |

## Batas peta

Jalankan `python peta.py` dari folder ini setelah mengambil repo lengkap. Pada 18 Desember terdapat 33 nama unik. Jakarta Raya dicocokkan dengan DKI Jakarta hanya di pemeriksa. Ketiga nama MVP ditemukan. Jumlah fitur tidak memvalidasi geometri.

Teks untuk legenda dan proposal

> Peta menggunakan batas administratif lama yang memuat 33 wilayah. Data contoh berfokus pada Kalimantan Tengah, DKI Jakarta dan Jawa Barat. Wilayah tanpa data ditampilkan netral. Batas pemekaran belum seluruhnya terpisah.

Sebelum mengganti aset, verifikasi izin penggunaan, tahun batas dan kode wilayah, lalu cocokkan GeoJSON, SVG, data awal dan pilihan wilayah. Hindari membagi angka induk ke provinsi baru tanpa sumber.

## Riset Riyan dan Fadil

Di folder ini dengan Python 3.10+ jalankan

```sh
python cek.py init
python cek.py wilayah wilayah.csv
python cek.py berita berita.csv
```

Perintah pertama melewati berkas yang sudah ada. Gunakan CSV UTF-8, pemisah koma, desimal titik dan tanggal YYYY-MM-DD. Wilayah memuat 12 pasangan dari tiga provinsi dan empat indikator. Catat objek ukur spesifik dan periode pada catatan sumber. Biarkan data yang belum ada kosong agar muncul dalam pemeriksaan.

Riyan menyiapkan karhutla dan kualitas air, Fadil menyiapkan satwa dan penduduk. Untuk berita, usulan pembagian 50 per orang. Gabungkan tanpa mengulang header. Label manual A–D mengikuti [rubrik tim](https://app.notion.com/p/437f6a6df475814a93b7cdd16981b037). Tinjau silang kasus ambigu sebelum membuka prediksi model. Pemeriksa hanya menguji struktur dan duplikasi sederhana. Periksa isi, keaktifan URL, tanggal, satuan dan artikel sindikasi secara manual. Jangan unggah data pribadi.

## Set uji: 100 berita + 24 berita penilaian ganda

Seratus judul di `tinjauan.csv` semuanya dari ANTARA, jadi kemungkinan besar didominasi label B dan C. Dengan sebaran seperti itu, model yang selalu menjawab B sudah terlihat "akurat". Karena itu set uji ditambah 24 berita dari sumber lain di `tambahan.csv` (ANK-101 sampai ANK-124):

- klaim yang sudah diperiksa situs cek fakta resmi (InfoPublik/Komdigi, turnbackhoax, Tempo, Tirto) atau dibantah otoritas, sebagai kandidat kuat label D;
- berita yang memuat data terukur dari BMKG, BNPB, SiPongi, DLH, atau dinas daerah, sebagai kandidat kuat label A;
- beberapa berita yang hasil ujinya masih ditunggu, sebagai pembanding C.

Urutan ID diacak dan label tidak diisi, supaya penilaian tetap buta. Label akhir ditentukan dari isi berita dan rubrik, bukan dari asal situsnya.

Cara kerja 24 berita tambahan:

1. Riyan mengisi `riyan-tambahan.csv`, Fadil mengisi `fadil-tambahan.csv`. **Keduanya menilai semua 24 berita** secara terpisah, tanpa saling melihat.
2. Jalankan `python evaluasi.py riyan.csv fadil.csv`. Skrip mencetak Cohen's kappa (kesepakatan dua penilai) dan menolak jika ada label yang berbeda tanpa putusan.
3. Untuk setiap perbedaan, diskusikan lalu tulis `id,label_final,catatan` di `putusan-tambahan.csv`. Lembar asli jangan diubah, karena kappa dihitung dari lembar itu.
4. Kunci label sebelum membuka prediksi agen. Laporkan di proposal: kappa, sebaran label per kelas, akurasi dibandingkan tebakan kelas mayoritas, macro-F1, dan matriks kebingungan.

Kappa ≥ 0,6 biasanya dianggap kesepakatan substansial. Kalau kappa rendah, rubrik perlu diperjelas sebelum agen diuji. Gunakan `--tanpa-tambahan` hanya untuk pemeriksaan sementara.

## Usulan revisi Bab I–II

Kontributor mengirim tautan unggahan publik atau laporan warga untuk ditinjau. Kurator dirancang untuk membandingkan klaim dengan sumber pendukung dan menyusun draf beralasan. Moderator memeriksa bukti sebelum publikasi. Label kredibilitas berlaku pada klaim dalam satu entri. Pembaca dapat mengajukan koreksi melalui mekanisme yang direncanakan. Pemeriksaan pernyataan pejabat merupakan pengembangan lanjutan. Ilustrasi fitur tersebut harus ditandai sebagai simulasi.

## Naskah poster 1080 × 1350

**ANKARA · Angka Kesehatan Nusantara**  
Money Lovers · Tech League 2026 · Software Development

**Dari berita daerah ke indeks yang bisa ditelusuri.**  
Sumber diperiksa, alasan dicatat, moderator memutuskan.

1. Bandingkan bukti dari beberapa sumber.
2. Periksa usulan perubahan skor dan cakupan data.
3. Lacak keputusan moderator dan sumbernya.

Tempatkan visual aplikasi asli di tengah, sumber dan keterangan data di bawahnya, serta QR menuju pratinjau publik di kanan bawah. Cetak ajakan “Pindai untuk mencoba ANKARA” setelah tautan lolos uji tanpa login. Sesuaikan semua klaim dengan versi yang direkam.
