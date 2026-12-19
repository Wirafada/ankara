# Seri historis ANKARA · batas interpretasi

Jalankan `python audit.py` dari folder ini dengan Python 3.10+. File seri.csv berdiri sendiri. Jangan tambahkan enam angka 2024 lagi dari historis.csv. Ada 23 angka deret waktu, termasuk 17 angka tambahan. Bersama tiga angka sensus terdapat 26 observasi unik. Cakupan jenis data tetap 9/12.

## Sumber dan cara membaca

- [BPS, Statistik Lingkungan Hidup Indonesia 2025, tabel 2.1.20]( https://web-api.bps.go.id/download.php?f=TPmTntTLOVs25zkVh5xst3kvQkdPWENxdDdFUjZDUkNkZ00vREdkNkx6aHdtQXVxdjlZWXJ6RlZlRnJTZjdCMVVRdUlGeUs5R245UTM3bWZiRkVDUUdXTkdBNjMrb21iYVJyY1B4NFNLMnl1N2FmeG1mb2J3ZFVVaUd6UXh5L3BYUWtuSGxnNnBTRDhiRWtlME93anBEZmxreWdSTWdVc3ZsSXlDU2pYRDRYL1o1RmZUUE5oTDdPUVE0bnk2M1FSWlRtU3BXRlFtcVVld3Vob2FIRWhmWENIVFJDZ1RaQkpLSGcwQWhwSXZ2ZEUrS0NVbkcxTnBQaXhFalFDekdGSnNFbTJPOEdESkF5aW90NWFaU0JmVk13OUN1UmdMc0tQZ1laN1ZnPT0%3D#page=116 ) dan [Kementerian Kehutanan, Buku Statistik 2024, hlm. PDF 146](https://www.kehutanan.go.id/s/uploads/Buku_Statistik_2024_Pembaruan_191125_1_cb68f4d25d.pdf#page=146). Angka karhutla dalam hektare konsisten di kedua publikasi. Keduanya memakai data pemerintah yang berkaitan, sehingga pemeriksaan silang hanya menguji penyalinan. Tanda pisah DKI 2020–2023 dibiarkan kosong, tanpa asumsi nol.
- [KLH, Statistik Lingkungan Hidup 2025, tabel 2.6](https://statistik.kemenlh.go.id/admin-office/storage/publikasi/statistik-lingkungan-hidup-volume-i-tahun-2025.pdf#page=126). Indeks kualitas air provinsi dalam poin 2021–2024. Tahun 2020 di luar tabel. Jangan tafsirkan sebagai tingkat keamanan air minum atau kondisi setiap sungai.
- [Sensus BPS 2020](https://ppid.bps.go.id/upload/doc/Jumlah_Penduduk_menurut_Wilayah_dan_Jenis_Kelamin__Indonesia_Tahun_2020_1757059038.pdf#page=1) hanya untuk konteks. Luas terbakar absolut tidak mengukur risiko relatif antardaerah. Untuk perbandingan spasial diperlukan penyebut luas lahan relevan pada batas yang konsisten.

## Hasil

| Wilayah | Karhutla 2024 vs 2023 | vs median 2020–22 | Perubahan IKA 2023–24 | p karhutla | p IKA |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kalteng | −93,09% | +213,71% | −1,77 | 0,8167 | 0,3333 |
| Jawa Barat | −60,53% | +126,86% | −0,01 | 0,4833 | 1,0000 |
| DKI Jakarta | tidak dihitung | tidak dihitung | +0,46 | tidak diuji | 0,7500 |

Perubahan relatif = 100 × (nilai akhir / pembanding − 1). Perubahan IKA memakai selisih poin. Median tiga tahun sebelum lonjakan 2023 dipilih untuk menguji sensitivitas, belum mewakili kondisi normal jangka panjang.

Uji eksploratif dua sisi memakai statistik tanda pasangan Mann–Kendall. Hitung proporsi seluruh permutasi dengan nilai absolut statistik setidaknya sebesar yang diamati. Asumsi urutan waktu dapat dipertukarkan di bawah hipotesis nol bisa gagal akibat autokorelasi. Untuk empat nilai unik, p dua sisi terkecil 2/24 = 0,0833. Seri IKA terlalu pendek untuk mendeteksi tren pada taraf 5% dengan uji ini. Lima pengujian bersifat deskriptif, tanpa klaim konfirmatori atau kausal. Belum ada dasar menyimpulkan pemulihan permanen, ketiadaan perubahan, atau dampak kebijakan. Periksa perubahan metode pengukuran dan perluas seri sebelum mengambil keputusan.

## Indeks Kualitas Udara (IKU) 2020–2024

[Statistik Lingkungan Hidup Volume I Tahun 2025, tabel 2.10](https://statistik.kemenlh.go.id/admin-office/storage/publikasi/statistik-lingkungan-hidup-volume-i-tahun-2025.pdf#page=145) memuat data Direktorat Perlindungan dan Pengelolaan Mutu Udara. Transkripsi [iku.json](iku.json) mengikuti urutan tahun di tabel. Dari 190 sel provinsi dan tahun, 178 berisi angka. Papua Barat Daya, Papua Selatan, Papua Tengah dan Papua Pegunungan tidak memiliki angka 2020–2022. Tanda pisah disimpan sebagai null dan kolom kosong pada ekspor CSV. Cakupan tahunan berturut-turut 34, 34, 34, 38 dan 38 provinsi. Peta lama hanya memuat 33 wilayah.

Selisih dalam poin = IKU provinsi − IKU nasional pada tahun yang sama. Gunakan lima angka nasional terbitan KLH, tanpa menghitung ulang rata-rata provinsi. Untuk 2024, DKI Jakarta 72,59 − 90,10 = −17,51 poin. Dua desimal pada panel menyeragamkan tampilan. Perhatikan perubahan batas provinsi ketika membandingkan tahun. IKU tahunan tidak mengukur paparan harian individu dan tidak dapat menggantikan AQI harian atau kadar PM2.5.

Jalankan `python -m unittest discover -s docs/validasi` untuk memeriksa cakupan, nilai hilang, rentang indeks dan angka pembanding. Pengujian ini memeriksa transkripsi dan perhitungan, tanpa memvalidasi metode pengukuran lapangan.
