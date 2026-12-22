# Registri fitur & layar ANKARA

Versi: v3 · 22 Des 2026 (main ba264ad). Sumber tunggal untuk desain Claude (halaman v3), Figma (halaman v3) dan Notion. Prompt lengkap: [PROMPTS.md](PROMPTS.md).

## Inti

### 01 · Beranda — `/`
- Status: Tampilan jadi · angka indeks masih contoh
- Desain lama (Claude): Beranda.dc.html
- Fitur:
  - Hero 'Periksa angka lingkungan sebelum bertindak' + logo AR & satwa wayang
  - Indeks Nusantara, berita pilihan, 6 aspek, peta kondisi
  - Tanya ANKARA mengapung (bisa digeser)
  - Bilah atas: menu samping, tombol kembali (tidak di Beranda), bahasa, tema, pengaturan, akun
- Data:
  - src/app/atlas/data.ts (angka berlabel contoh)
  - /api/agent/ask (gelembung Tanya)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 01 (desktop terang, gelap, ponsel)

## Data

### 02 · Panel data — `/data`
- Status: Data contoh · menunggu Riyan/Fadil
- Desain lama (Claude): Data.dc.html
- Fitur:
  - Kartu indikator per aspek dengan rentang baik/buruk
  - Filter wilayah & periode
  - Sumber per indikator
- Data:
  - src/app/atlas/data.ts (contoh)
  - Tabel indicators, observations (menunggu isi tim data)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 02 (desktop terang, gelap, ponsel)

### 03 · Dashboard — `/dashboard`
- Status: Alias
- Desain lama (Claude): Daerah.dc.html
- Fitur:
  - Alias ke Profil daerah Indonesia (/daerah)
- Data:
  - sama dengan /daerah
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 03 (desktop terang, gelap, ponsel)

## Peta

### 04 · Peta kesehatan Nusantara — `/peta`
- Status: Interaksi jadi · skor contoh
- Desain lama (Claude): Peta.dc.html
- Fitur:
  - Peta 3 level (provinsi → kab/kota → titik) per aspek
  - Klik provinsi → profil daerah
  - Legenda & daftar peringkat provinsi
- Data:
  - public/peta (GeoJSON)
  - src/app/atlas/data.ts (skor contoh)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 04 (desktop terang, gelap, ponsel)

### 05 · Peta detail — `/peta/detail`
- Status: Tampilan jadi · lapisan sebagian contoh
- Desain lama (Claude): PetaDetail.dc.html
- Fitur:
  - Peta kabupaten satu provinsi (contoh Kalimantan Tengah)
  - Lapisan: titik panas, sungai, kawasan
  - Panel ringkasan wilayah
- Data:
  - GeoJSON kabupaten
  - Titik panas (tabel hotspots, menunggu sinkron FIRMS)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 05 (desktop terang, gelap, ponsel)

## Daerah & pejabat

### 06 · Profil daerah · Indonesia — `/daerah`
- Status: Pejabat nyata · skor contoh
- Desain lama (Claude): Daerah.dc.html
- Fitur:
  - Skor nasional + peta
  - Pemerintah pusat: Presiden Prabowo Subianto, Wapres Andi Amran Sulaiman (sejak 11 Des 2026), siluet bila foto belum ada
  - Hierarki provinsi → kabupaten → desa
  - Kebijakan, berita tersaring AI
  - Riwayat presiden & wapres
- Data:
  - src/app/atlas/gov.ts (PRESIDENTS, VICE_PRESIDENTS, OFFICIALS)
  - /api/saring (berita)
  - tabel officials (migrasi 006)
- Prompt: P4 Penyaring berita per wilayah/pejabat, P1 Kriteria label kredibilitas (dipakai semua prompt)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 06 (desktop terang, gelap, ponsel)

### 07 · Profil provinsi — `/daerah/[slug]`
- Status: Struktur nyata · skor contoh
- Desain lama (Claude): Daerah.dc.html
- Fitur:
  - Skor 6 aspek provinsi
  - Gubernur & wakil + gubernur sebelumnya (Kalteng, Jabar, DKI)
  - Daftar kabupaten/kota (3 provinsi pilot)
  - Berita tersaring AI
- Data:
  - gov.ts (PAST_GOV, KABKOTA)
  - /api/saring
  - data.ts (skor contoh)
- Prompt: P4 Penyaring berita per wilayah/pejabat
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 07 (desktop terang, gelap, ponsel)

### 08 · Profil kabupaten/kota — `/daerah/[slug]/[kab]`
- Status: Kerangka · menunggu data pejabat kab/kota
- Desain lama (Claude): Daerah.dc.html
- Fitur:
  - Kepala daerah (siluet + [menunggu data resmi])
  - Desa/kelurahan
  - Berita terkait
- Data:
  - gov.ts KABKOTA
  - /api/saring
- Prompt: P4 Penyaring berita per wilayah/pejabat
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 08 (desktop terang, gelap, ponsel)

### 09 · Halaman pejabat — `/pejabat/[id]`
- Status: Nyata untuk pejabat pusat & 3 provinsi pilot
- Desain lama (Claude): —
- Fitur:
  - Profil, masa jabatan, kebijakan
  - Tautan halaman resmi
  - Linimasa jabatan sebelumnya
- Data:
  - gov.ts
  - /api/saring
- Prompt: P4 Penyaring berita per wilayah/pejabat
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 09 (desktop terang, gelap, ponsel)

## Bidang

### 10 · Bidang · Cuaca & Iklim — `/bidang/cuaca`
- Status: Data contoh
- Desain lama (Claude): Bidang.dc.html / KondisiAspek.dc.html
- Fitur:
  - Hero aspek + skor & tren mingguan
  - Apa yang diukur: kartu indikator baik/buruk
  - Berita terkait, solusi & edukasi
  - Tab pindah aspek
- Data:
  - data.ts ASPECTS (contoh)
  - /api/bacaan
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 10 (desktop terang, gelap, ponsel)

### 11 · Isu Karhutla — `/isu/karhutla`
- Status: Tabel jadi · angka contoh
- Desain lama (Claude): Karhutla.dc.html
- Fitur:
  - Hero 'Hutan & lahan terbakar'
  - Angka luas terbakar & titik panas
  - Tabel karhutla lengkap (filter, urut, ekspor) per provinsi/kab
  - Kalimantan minggu ini
- Data:
  - FireTable.tsx
  - hotspots (FIRMS, menunggu)
  - data contoh berlabel
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 11 (desktop terang, gelap, ponsel)

### 16 · Bidang · Hutan & Gambut — `/bidang/hutan`
- Status: Data contoh
- Desain lama (Claude): Bidang.dc.html
- Fitur:
  - Sama dengan bidang lain, indikator titik panas & tutupan hutan
- Data:
  - data.ts (contoh)
  - hotspots
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 16 (desktop terang, gelap, ponsel)

### 44 · Bidang · Air & Laut — `/bidang/air`
- Status: Data contoh
- Desain lama (Claude): Bidang.dc.html
- Fitur:
  - Indikator kualitas air, sungai, laut
- Data:
  - data.ts (contoh)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 44 (desktop terang, gelap, ponsel)

### 45 · Bidang · Satwa — `/bidang/satwa`
- Status: Data contoh
- Desain lama (Claude): Bidang.dc.html
- Fitur:
  - Indikator satwa endemik & status
- Data:
  - data.ts (contoh)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 45 (desktop terang, gelap, ponsel)

### 46 · Bidang · Ekonomi — `/bidang/ekonomi`
- Status: Data contoh
- Desain lama (Claude): Ekonomi.dc.html
- Fitur:
  - Tampilan ekonomi khusus (EconView): inflasi, kemiskinan, harga pangan
  - Grafik tren
- Data:
  - data.ts (contoh)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 46 (desktop terang, gelap, ponsel)

### 47 · Bidang · Sosial — `/bidang/sosial`
- Status: Data contoh
- Desain lama (Claude): Bidang.dc.html
- Fitur:
  - Indikator sosial: pendidikan, kesehatan, akses
- Data:
  - data.ts (contoh)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 47 (desktop terang, gelap, ponsel)

## Aksi

### 12 · Sketsa kampanye karhutla — `/donasi/karhutla`
- Status: Demo berlabel · belum dirilis
- Desain lama (Claude): —
- Fitur:
  - Sketsa awal 'Jaga gambut, cegah karhutla' (berlabel Demo)
  - Pilihan bahasa, nada santai/formal, papan aksara Jawa
  - Tombol kembali
- Data:
  - messages/karhutla.json, messages/jawa.json
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 12 (desktop terang, gelap, ponsel)

### 29 · Aksi ANKARA (Donasi) — `/donasi`
- Status: Nyata · program masih pratinjau
- Desain lama (Claude): Donasi.dc.html
- Fitur:
  - Hero, statistik dana/buku/donatur
  - Kartu program (gambut, udara, sungai, Buku untuk Nusantara) dengan progres
  - Cara donasi dijaga (4 langkah), galeri penyaluran, pendukung terbaru
  - Buku kas transparansi + kampanye berilustrasi
- Data:
  - /api/donasi (programs, donations, payment_channels)
  - /api/donasi/penyaluran
  - /api/dana (ankara_funds)
- Prompt: P6 Saran pemeriksaan buku kas dana
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 29 (desktop terang, gelap, ponsel)

### 30 · Bayar donasi — `/donasi/beri`
- Status: Nyata · menunggu rekening aktif & program dibuka
- Desain lama (Claude): —
- Fitur:
  - Stepper 4 langkah: nominal → data → metode → tinjau
  - Uang atau buku fisik (program campuran)
  - Kode unik Rp1–999, kunci idempoten, tanpa potongan otomatis
  - Ringkasan melekat di samping
- Data:
  - POST /api/donasi
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 30 (desktop terang, gelap, ponsel)

### 31 · Status donasi — `/donasi/status`
- Status: Nyata
- Desain lama (Claude): —
- Fitur:
  - Tautan rahasia (kode + token) tersimpan di perangkat
  - Total transfer + salin, rekening/QRIS, batas 48 jam
  - Unggah bukti, linimasa verifikasi
- Data:
  - /api/donasi/status, /api/donasi/bukti
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 31 (desktop terang, gelap, ponsel)

### 32 · Laporan penyaluran — `/donasi/penyaluran`
- Status: Nyata (belum ada laporan)
- Desain lama (Claude): —
- Fitur:
  - Foto pencairan & penyaluran yang disetujui pemeriksa
  - Filter program, total tersalur
- Data:
  - /api/donasi/penyaluran (distributions)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 32 (desktop terang, gelap, ponsel)

### 33 · Konsol pengurus donasi — `/donasi/kelola`
- Status: Nyata (perlu login admin/reviewer/organizer)
- Desain lama (Claude): —
- Fitur:
  - Verifikasi (nominal masuk sesuai mutasi), catat manual
  - Penyaluran berfoto (penyelenggara) + persetujuan
  - Rekening & QRIS: aktivasi oleh orang lain
  - Program, rekap, riwayat + CSV, log audit
- Data:
  - /api/donasi/kelola
  - donations, distributions, payment_channels, programs, audit_donasi
  - fungsi ankara_donation_decide / channel_activate / distribution_review
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 33 (desktop terang, gelap, ponsel)

### 34 · Buku kas dana (admin) — `/donasi/admin`
- Status: Nyata (staf)
- Desain lama (Claude): Moderator.dc.html
- Fitur:
  - Ajukan transaksi (admin), setujui (pemeriksa)
  - Saran pemeriksaan AI
- Data:
  - /api/dana (ankara_funds, ankara_review)
- Prompt: P6 Saran pemeriksaan buku kas dana
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 34 (desktop terang, gelap, ponsel)

### 35 · Penghargaan — `/penghargaan`
- Status: Nyata (kosong) · ada data contoh
- Desain lama (Claude): Penghargaan.dc.html
- Fitur:
  - 7 papan: keseluruhan, dana, buku, penulis, mitra UMKM, pembaca, kontributor
  - Periode 7/30 hari/sepanjang waktu
  - Rumus tiap papan, privasi nama/anonim/sembunyi
- Data:
  - /api/papan → fungsi ankara_board
  - profiles.leaderboard_name
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 35 (desktop terang, gelap, ponsel)

### 48 · Penghargaan · data contoh — `/penghargaan`
- Status: Contoh desain
- Desain lama (Claude): Penghargaan.dc.html
- Fitur:
  - Podium 3 besar + daftar peringkat
  - Data contoh berlabel, hanya di peramban
- Data:
  - sampel di AwardView.tsx
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 48 (desktop terang, gelap, ponsel)

### 51 · Bayar donasi · program dipilih — `/donasi/beri`
- Status: Nyata
- Desain lama (Claude): —
- Fitur:
  - Program pratinjau bisa dipilih, keterangan status, langkah berikut dikunci
  - Pilihan uang/buku, preset nominal
- Data:
  - —
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 51 (desktop terang, gelap, ponsel)

## Satwa

### 13 · 38 satwa penjaga — `/satwa`
- Status: Daftar nyata · 38 ilustrasi wayang belum lengkap
- Desain lama (Claude): Satwa38.dc.html / IkonSatwa.dc.html
- Fitur:
  - Satu satwa per provinsi, dikelompokkan per pulau
  - Ikon gaya wayang
- Data:
  - data.ts ANIMALS
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 13 (desktop terang, gelap, ponsel)

### 14 · Profil satwa — `/satwa/[id]`
- Status: Sebagian contoh
- Desain lama (Claude): ProfilSatwa.dc.html
- Fitur:
  - Status konservasi, sebaran, habitat
  - Ancaman & cara membantu
- Data:
  - data.ts ANIMALS (sebagian contoh)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 14 (desktop terang, gelap, ponsel)

## Warga

### 15 · Di sekitarmu — `/sekitar`
- Status: Sebagian contoh
- Desain lama (Claude): Sekitar.dc.html
- Fitur:
  - Lokasi perangkat (izin) atau pilih wilayah
  - Paling dicari, 38 provinsi
  - Laporan warga anonim
- Data:
  - /api/citizen-reports
  - data.ts (contoh)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 15 (desktop terang, gelap, ponsel)

### 22 · Suara warga — `/suara`
- Status: Tampilan jadi
- Desain lama (Claude): Suara.dc.html
- Fitur:
  - Menulis suara/laporan, anonim bawaan
  - Kartu label pembuktian
- Data:
  - citizen_reports
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 22 (desktop terang, gelap, ponsel)

## Baca & tulis

### 17 · Ruang baca — `/baca`
- Status: Data nyata
- Desain lama (Claude): —
- Fitur:
  - Gaya Medium: pilih topik, untukmu/terbaru/diikuti
  - Thumbnail, label kredibilitas A–D, sumber, tautan diskusi Reddit
  - Gabungan tulisan, artikel Supabase, ekspor Katalog, berita kurasi
- Data:
  - /api/bacaan → allArticles (posts, articles, portal /api/ekspor, berita.json)
- Prompt: P1 Kriteria label kredibilitas (dipakai semua prompt)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 17 (desktop terang, gelap, ponsel)

### 18 · Artikel — `/baca/[id]`
- Status: Data nyata
- Desain lama (Claude): —
- Fitur:
  - Sampul, label, sumber asli, artikel terkait
- Data:
  - /api/bacaan
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 18 (desktop terang, gelap, ponsel)

### 19 · Tulisan pembaca — `/baca/tulisan?id=`
- Status: Data nyata
- Desain lama (Claude): —
- Fitur:
  - Pembaca tulisan: kontrol ukuran huruf, mode baca
  - Iklan UMKM yang tidak mengganggu (hanya mitra dengan persetujuan tertulis)
  - Lapor tulisan, hitung pembaca sekali per sesi
- Data:
  - /api/tulisan/[id], /baca, /iklan, /laporan
  - tabel posts, ad_partners, post_reports
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 19 (desktop terang, gelap, ponsel)

### 20 · Ruang tulis — `/tulis`
- Status: Data nyata
- Desain lama (Claude): —
- Fitur:
  - Editor kaya: tebal/miring/garis bawah/coret, H1–H3, daftar, tugas, kutipan, kode
  - Tautan, gambar + kredit, tabel → grafik, LaTeX & persamaan, callout, highlight warna
  - Menu garis miring, judul utama & sinopsis, pratinjau sudut pandang pembaca
  - Pilihan iklan: pribadi/donasi/platform/tanpa iklan; penulis terverifikasi
  - Asisten AI: judul, rapikan, ringkas, cek klaim
- Data:
  - /api/tulisan (simpan/kirim), /api/tulis (asisten)
  - tabel posts
- Prompt: P3 Asisten Ruang tulis · judul, rapikan, ringkas, cek klaim, P1 Kriteria label kredibilitas (dipakai semua prompt)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 20 (desktop terang, gelap, ponsel)

### 52 · Ruang tulis · menu garis miring — `/tulis (ketik /)`
- Status: Jadi
- Desain lama (Claude): —
- Fitur:
  - Menu blok muncul saat mengetik /, navigasi keyboard, tidak keluar layar
- Data:
  - —
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 52 (desktop terang, gelap, ponsel)

## Tanya

### 21 · Tanya ANKARA (halaman penuh) — `/chat`
- Status: Data nyata (butuh GEMINI_API_KEY)
- Desain lama (Claude): Copilot.dc.html
- Fitur:
  - Gaya Copilot: saran pertanyaan, riwayat
  - Mode biasa & mendalam
  - Jawaban bersitasi [n·A/B], menolak di luar Indonesia
- Data:
  - /api/tanya (bukti dari Supabase + arsip)
  - /api/agent/ask
- Prompt: P2 Tanya ANKARA · jawab bersitasi, P1 Kriteria label kredibilitas (dipakai semua prompt)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 21 (desktop terang, gelap, ponsel)

### 50 · Tanya ANKARA mengapung — `semua halaman`
- Status: Jadi (di ponsel lewat bar bawah)
- Desain lama (Claude): Copilot.dc.html
- Fitur:
  - Gelembung bisa digeser, panel pertanyaan cepat, buka halaman penuh
- Data:
  - /api/agent/ask
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 50 (desktop terang, gelap, ponsel)

## Transparansi

### 23 · Pustaka — `/pustaka`
- Status: Nyata
- Desain lama (Claude): Pustaka.dc.html
- Fitur:
  - Sumber data & lembaga yang dipakai ANKARA
  - Salin rujukan
- Data:
  - RefsView (daftar statis)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 23 (desktop terang, gelap, ponsel)

### 24 · Transparansi — `/transparansi`
- Status: Sebagian contoh
- Desain lama (Claude): Transparansi.dc.html
- Fitur:
  - Log keputusan & cara menghitung indeks
  - Bobot aspek, waktu tunda moderasi
- Data:
  - approvals, audit_log, weights
  - angka contoh berlabel
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 24 (desktop terang, gelap, ponsel)

## Kurasi

### 25 · Entri indeks — `/entries`
- Status: Data nyata (kosong lokal)
- Desain lama (Claude): Entri.dc.html
- Fitur:
  - Entri terbit dengan label & sumber
- Data:
  - /api/entries (entries, entry_sources)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 25 (desktop terang, gelap, ponsel)

### 26 · Detail entri — `/entries/[id]`
- Status: Nyata
- Desain lama (Claude): Entri.dc.html
- Fitur:
  - Pembacaan angka: apa yang bisa dan tidak bisa disimpulkan
- Data:
  - entries
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 26 (desktop terang, gelap, ponsel)

### 27 · Meja kurasi — `/kurasi`
- Status: Nyata (staf)
- Desain lama (Claude): Moderator.dc.html
- Fitur:
  - Agen merencanakan & memanggil tool (search_entries, cross_check_sources)
  - Bukti per langkah, gerbang persetujuan manusia
- Data:
  - /api/agent/curate, /api/approvals
  - agent_runs, agent_steps, approvals
- Prompt: P5 Agen kurasi · tool calling search_entries → cross_check_sources
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 27 (desktop terang, gelap, ponsel)

### 28 · Moderasi — `/moderasi`
- Status: Sebagian contoh
- Desain lama (Claude): Moderasi.dc.html / Moderator.dc.html
- Fitur:
  - Antrian tugas agen, keputusan publik, waktu tunda
  - Rencana agen & langkah
- Data:
  - approvals, agent_runs
- Prompt: P5 Agen kurasi · tool calling search_entries → cross_check_sources
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 28 (desktop terang, gelap, ponsel)

## Akun

### 36 · Profil akun — `/profil`
- Status: Nyata
- Desain lama (Claude): Masuk.dc.html
- Fitur:
  - Foto profil, riwayat dilihat/disukai/Tanya/kontribusi
  - Pintasan anggota tim
- Data:
  - profiles, activity (Supabase)
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 36 (desktop terang, gelap, ponsel)

### 37 · Pengaturan — `/pengaturan`
- Status: Nyata
- Desain lama (Claude): Pengaturan.dc.html
- Fitur:
  - 12 tema × terang/gelap, aksen, huruf, motif
  - 9 bahasa + otomatis, aksara Jawa
  - Aksesibilitas: gerak dikurangi, kontras tinggi, mode ringan
- Data:
  - localStorage ankara.prefs.v1
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 37 (desktop terang, gelap, ponsel)

### 38 · Masuk — `/auth/login`
- Status: Nyata
- Desain lama (Claude): Masuk.dc.html
- Fitur:
  - Email + sandi, Google
- Data:
  - Supabase Auth
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 38 (desktop terang, gelap, ponsel)

### 39 · Daftar — `/auth/signup`
- Status: Nyata
- Desain lama (Claude): Masuk.dc.html
- Fitur:
  - Buat akun
- Data:
  - Supabase Auth
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 39 (desktop terang, gelap, ponsel)

### 40 · Lupa sandi — `/auth/lupa`
- Status: Nyata
- Desain lama (Claude): Masuk.dc.html
- Fitur:
  - Kirim tautan atur ulang
- Data:
  - Supabase Auth
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 40 (desktop terang, gelap, ponsel)

### 41 · Atur ulang sandi — `/auth/reset`
- Status: Nyata
- Desain lama (Claude): Masuk.dc.html
- Fitur:
  - Sandi baru dari tautan email
- Data:
  - Supabase Auth
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 41 (desktop terang, gelap, ponsel)

## Admin

### 42 · Admin konten — `/admin/konten`
- Status: Nyata (admin)
- Desain lama (Claude): —
- Fitur:
  - Atur footer, testimoni (perlu flag persetujuan), media sosial
- Data:
  - site_content
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 42 (desktop terang, gelap, ponsel)

### 43 · Admin tulisan — `/admin/tulisan`
- Status: Nyata (moderator/admin)
- Desain lama (Claude): —
- Fitur:
  - Antrian tulisan, terbitkan/tolak, laporan pembaca, penulis terverifikasi, mitra iklan UMKM
- Data:
  - /api/admin/tulisan, /api/iklan
  - posts, post_reports, ad_partners
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 43 (desktop terang, gelap, ponsel)

## Navigasi

### 49 · Menu samping — `semua halaman`
- Status: Jadi
- Desain lama (Claude): Main.dc.html
- Fitur:
  - Utama, bidang & isu, komunitas, akun
  - Bar bawah ber-notch di ponsel
  - Tombol kembali di bilah atas
- Data:
  - —
- Tangkapan layar: desain Claude & Figma, halaman v3, layar 49 (desktop terang, gelap, ponsel)
