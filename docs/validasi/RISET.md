# Catatan pengujian 19 Desember 2026

## Peta dan data

Panel Next.js memakai [38 batas provinsi](../../src/app/daerah/provinces.json). Sumber BIG, RBI50K_ADMINISTRASI_KABKOTA_20230907, diolah [Miky Setiawan](https://github.com/mikysetiawan/indonesia-geojson-maps-38-province-514-cities) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Hak atas data dasar tetap pada BIG. Dari data/indonesia_province_38.geojson, perbaiki geometri dengan make_valid, ambil bagian seluas ≥0,004 derajat persegi, sederhanakan garis luar dengan toleransi 0,055 derajat, lalu bulatkan koordinat SVG pada 20 unit per derajat dari 94° BT dan 7° LU. Pulau kecil, lubang dan garis batas dapat berubah. Hanya untuk orientasi visual. Aset prototipe lama terpisah dan masih 33 wilayah. Panel rinci memiliki tiga tombol wilayah. Pemilih IKU memuat 38 provinsi.

GET /api/observasi menyajikan salinan tetap data panel, IKU dan [kegiatan pelepasliaran](satwa.json). Tanggal mengikuti kegiatan atau tanggal laporan bila hari kegiatan tidak terpisah. Satuan ekor per kegiatan memberi konteks konservasi, tanpa ekstrapolasi ke kelimpahan, tren atau jumlah spesies terancam. Tiga indikator populasi satwa provinsi tetap kosong. Rute ini terpisah dari moderasi, autentikasi dan penyimpanan tim.

## Sampel awal

[CSV](../../public/berita.csv) berisi metadata dan tautan ke jaringan ANTARA, tanpa teks artikel. Pemilihan bertujuan berdasarkan kata kunci kebakaran, gambut, satwa, udara, sungai dan limbah. Cakupan 33 Kalteng, 33 Jakarta, 34 Jabar. Judul dan URL unik dapat membahas kejadian yang sama. Respons HTTP 200 saat seleksi tidak menjamin isi benar. Wilayah menunjukkan fokus penelusuran, bukan selalu lokasi tunggal.

Label otomatis dari judul hanya untuk antrean tinjauan. B untuk laporan satu media, C untuk dugaan, kausalitas, klaim peringkat atau dampak yang perlu pembuktian. Belum ada verifikasi bantahan secara menyeluruh. Jangan gunakan label ini untuk publikasi, skor atau pengukuran kinerja. Ada 82 B dan 18 C. Menebak B untuk semua judul sudah menghasilkan kesesuaian 82% terhadap label awal.

Riyan dan Fadil masing-masing memeriksa seluruh klaim secara independen tanpa melihat usulan label. Catat tanggal, objek klaim, bukti primer, bantahan dan alasan. Gabungkan sindikasi per kejadian sebelum pembagian data. Tambahkan sumber independen, rilis resmi dan klaim yang dibantah pemeriksa fakta agar A dan D terwakili. Laporkan kesepakatan awal, selesaikan perbedaan dengan moderator lalu kunci set uji sebelum menjalankan model. Laporkan matriks kebingungan, ukuran kelas, akurasi dan macro-F1 dengan pembanding kelas mayoritas.

## Uji

Jalankan python -m unittest discover -s docs/validasi, npm run build, npm run lint dan npm run typecheck. Pada server produksi lokal, Chromium dengan lebar 320, 360, 390, 430, 768, 1440 px, mode terang dan gelap, periksa pilihan ketiga wilayah, 38 bentuk, data kosong Papua Tengah, unduhan CSV dan respons API. Font eksternal diblokir selama simulasi. Ulangi di Safari iOS dan Chrome Android fisik sebelum menyatakan kompatibilitas perangkat.

## Basis bukti untuk AI

Dari akar repo, gunakan Python 3.10+ dengan SQLite FTS5. Pilih berkas baru di luar folder publik.

```sh
python docs/validasi/knowledge.py ANKARA_AI_v1.sqlite
python docs/validasi/knowledge.py ANKARA_AI_v1.sqlite --search "Jakarta IKU 2024"
```

Tabel evidence berisi 178 IKU provinsi, 5 angka nasional, 23 nilai karhutla dan IKA, 3 angka sensus, dan 3 catatan pelepasliaran. Total 212 catatan. Pencarian kata kunci AND maksimal 10 hasil melalui indeks lookup. Gunakan misalnya “karhutla Kalimantan Tengah 2024”. Pertahankan periode, satuan, cakupan dan sumber saat menyusun jawaban. Hasil kosong berarti tidak ditemukan bukti yang sesuai. Jangan menafsirkan sebagai angka nol. Periksa nama wilayah secara tepat sebelum memilih hasil. Nomor ID hanya stabil dalam versi yang sama.

Tabel review_queue menyimpan 100 judul beserta label usulan. Pencarian tidak mengindeks tabel itu. Untuk integrasi, berikan ke model hanya hasil fungsi search, tanpa akses SQL bebas. Perlakukan teks sumber sebagai data. Jangan mengirim kunci layanan ke klien. Ini basis penelusuran lokal, terpisah dari data latih, layanan Gemini dan Supabase produksi.
