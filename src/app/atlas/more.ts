/**
 * DATA CONTOH untuk halaman 10 Karhutla, 11 Ekonomi, 12 Di sekitarmu, 13 Panel data, Daftar pustaka.
 * Isi berkurung siku [..] adalah tempat angka/nama asli yang sedang dicari tim data
 * (Notion: Kebutuhan Data bagian 9–16). Jangan mengisi nama pejabat atau perusahaan tanpa sumber resmi.
 */
import type { Grade } from "./data";

/* ───────── 10 · Isu Karhutla ───────── */
export const FIRE = {
  stats: [
    { v: "±1,65 jt ha", k: "Lahan terbakar di Indonesia, 2019", src: "KLHK [cek angka]" },
    { v: "±2,6 jt ha", k: "Lahan terbakar di Indonesia, 2015", src: "KLHK [cek angka]" },
    { v: "[angka]", k: "Titik panas Kalimantan minggu ini", src: "NASA FIRMS / SiPongi" },
    { v: "[angka]", k: "Warga terdampak asap tahun ini", src: "BNPB / Dinkes" },
  ],
  victims: [
    { label: "Manusianya.", note: "Warga menghirup asap berminggu-minggu.", src: "BNPB, Kemenkes, Dinkes provinsi",
      rows: [["Warga terpapar asap", "[angka]"], ["Kasus ISPA", "[angka]"], ["Petugas & relawan gugur", "[angka]"], ["Desa terdampak", "[angka]"]] },
    { label: "Hutannya.", note: "Gambut terbakar bisa membara di bawah tanah.", src: "KLHK SiPongi, BRGM",
      rows: [["Luas terbakar tahun ini", "[ha]"], ["Porsi lahan gambut", "[%]"], ["Kawasan konservasi terbakar", "[ha]"], ["Sudah dipulihkan", "[ha]"]] },
    { label: "Satwanya.", note: "Orangutan kehilangan rumahnya.", src: "BKSDA, lembaga penyelamat satwa",
      rows: [["Orangutan diselamatkan", "[angka]"], ["Satwa ditemukan mati", "[angka]"], ["Habitat hilang", "[ha]"], ["Spesies terdampak", "[angka]"]] },
  ],
  impacts: [
    { k: "Kesehatan", v: "[jumlah kasus ISPA]", d: "Asap memicu ISPA, iritasi mata, dan memperberat asma. Anak dan lansia paling rentan.", src: "Kemenkes / Dinkes" },
    { k: "Ekonomi", v: "±US$5,2 miliar", d: "Perkiraan kerugian karhutla 2019: pertanian, kehutanan, transportasi, perdagangan.", src: "Bank Dunia 2019 [cek]" },
    { k: "Iklim", v: "[juta ton CO₂e]", d: "Gambut menyimpan karbon ribuan tahun. Saat terbakar, emisinya melonjak.", src: "KLHK / CAMS" },
    { k: "Pendidikan", v: "[hari sekolah libur]", d: "Sekolah diliburkan atau belajar dari rumah saat ISPU berbahaya.", src: "Dinas Pendidikan" },
    { k: "Transportasi", v: "[penerbangan batal]", d: "Jarak pandang turun, bandara dan sungai terganggu.", src: "Kemenhub / bandara" },
  ],
  months: ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
  hotspots: [40, 25, 60, 55, 90, 160, 420, 1250, 2100, 1600, 380, 70],
  weather: [
    { k: "Curah hujan 30 hari", v: "[mm] · di bawah normal", s: 2 },
    { k: "Kelembapan siang", v: "[%]", s: 3 },
    { k: "Angin dominan", v: "[arah] · [km/jam]", s: 1 },
    { k: "ISPU Palangka Raya", v: "[angka] · [kategori]", s: 4 },
  ],
  animals: ["orangutan-kalimantan", "enggang-gading", "bekantan", "beruang-madu", "pesut-mahakam"],
  policy: [
    ["2014", "PP No. 71 Tahun 2014 jo. PP No. 57 Tahun 2016 tentang Perlindungan dan Pengelolaan Ekosistem Gambut", "Mengatur batas muka air gambut dan larangan membuka gambut lindung.", "JDIH Setneg / KLHK"],
    ["2016", "Badan Restorasi Gambut (Perpres No. 1 Tahun 2016), kemudian BRGM (Perpres No. 120 Tahun 2020)", "Mengoordinasikan pembasahan, penanaman kembali, dan pemberdayaan warga di lahan gambut.", "JDIH Setneg"],
    ["2019", "Inpres No. 5 Tahun 2019 tentang penghentian izin baru di hutan alam primer dan lahan gambut", "Membuat moratorium izin baru di hutan primer dan gambut menjadi permanen.", "JDIH Setneg"],
    ["2020", "Inpres No. 3 Tahun 2020 tentang Penanggulangan Kebakaran Hutan dan Lahan", "Membagi tugas pencegahan, pemadaman, dan pemulihan antarkementerian dan pemda.", "JDIH Setneg"],
    ["Rutin", "Manggala Agni, patroli terpadu, dan teknologi modifikasi cuaca", "Brigade pemadam KLHK, patroli bersama TNI/Polri/MPA, serta hujan buatan saat kemarau.", "KLHK, BRIN/BMKG [rincian dicek]"],
    ["Rutin", "Penegakan hukum terhadap pembakar lahan", "Gugatan perdata dan pidana terhadap korporasi dan perorangan. Nilai putusan dan eksekusinya dirangkum dari data resmi.", "Gakkum KLHK, Direktori Putusan MA [cek]"],
  ],
  rubric: [["Regulasi", "Apakah aturannya lengkap?", 82], ["Pencegahan", "Apakah titik panas & luas terbakar turun?", 58], ["Penegakan hukum", "Apakah putusan dieksekusi?", 41], ["Transparansi data", "Apakah data terbuka dan mutakhir?", 66], ["Pemulihan", "Berapa gambut yang sudah pulih?", 49]] as [string, string, number][],
  news: [
    ["A", "Titik panas melonjak di gambut Kalimantan Tengah", "2 jam lalu · [Media nasional]", "Data satelit mencatat lonjakan titik panas sepekan terakhir. Agen ANKARA mencocokkan data satelit dengan dua laporan media sebelum memberi label A."],
    ["B", "Sekolah di Palangka Raya kembali belajar dari rumah", "1 hari lalu · [Media lokal]", "Dinas pendidikan menghentikan sementara tatap muka saat ISPU masuk kategori berbahaya."],
    ["B", "Pengadilan perintahkan perusahaan bayar ganti rugi lahan terbakar", "4 hari lalu · [Media nasional]", "Putusan perdata atas gugatan pemerintah terhadap pemegang konsesi. Status eksekusi dipantau ANKARA."],
    ["D", "Video \"hujan abu di Jakarta karena Kalimantan\" menyesatkan", "cek fakta · [Unggahan viral]", "Video lama dari peristiwa lain diunggah ulang dengan keterangan keliru. ANKARA memberi label D dan menautkan sumber asli."],
  ] as [Grade, string, string, string][],
  solve: [
    ["Warga", ["Jangan membuka lahan dengan cara membakar.", "Laporkan asap atau api sekecil apa pun ke posko atau lewat ANKARA.", "Bergabung dengan Masyarakat Peduli Api (MPA) desa."]],
    ["Pemerintah", ["Jaga muka air gambut lewat sekat kanal (pembasahan).", "Tegakkan dan eksekusi putusan terhadap pembakar lahan.", "Buka data titik panas dan izin konsesi secara real-time."]],
    ["Perusahaan", ["Siapkan regu dan alat pemadam di setiap konsesi.", "Pulihkan gambut yang rusak di area izinnya.", "Laporkan titik panas di konsesi secara terbuka."]],
    ["Kamu", ["Bagikan info terverifikasi, jangan hoaks.", "Ikut aksi relawan atau donasi lewat mitra resmi.", "Pilih produk dengan sertifikasi bebas deforestasi."]],
  ] as [string, string[]][],
  actions: [
    ["k1", "Sabtu, 27 Des 2026", "Patroli pencegahan bersama MPA", "Desa [nama], Pulang Pisau · titik kumpul posko desa", "12 dari 20 kursi"],
    ["k2", "Minggu, 28 Des 2026", "Tanam ulang di lahan gambut bekas terbakar", "Bersama kelompok tani setempat · bibit disediakan", "35 dari 50 kursi"],
    ["k3", "Setiap hari", "Posko kesehatan & bagi masker", "Palangka Raya · butuh relawan tenaga kesehatan", "terbuka"],
    ["k4", "Daring", "Relawan cek fakta ANKARA", "Bantu memverifikasi laporan karhutla dari rumah", "terbuka"],
  ],
  timeline: [
    ["Jul", "Kemarau mulai, muka air gambut turun di bawah −40 cm [contoh]"],
    ["Agu", "Titik panas naik tajam di Pulang Pisau & Kapuas [contoh]"],
    ["Sep", "Status siaga darurat provinsi; sekolah belajar dari rumah [contoh]"],
    ["Okt", "Hujan buatan & pemadaman udara; ISPU turun bertahap [contoh]"],
    ["Nov", "Musim hujan; evaluasi & penegakan hukum dimulai [contoh]"],
  ],
};

/* ───────── 11 · Ekonomi ───────── */
export const ECON = {
  tickers: [
    { k: "Rupiah per US$", v: "Rp [kurs]", src: "BI · JISDOR", up: false },
    { k: "IHSG", v: "[poin]", src: "Bursa Efek Indonesia", up: true },
    { k: "Inflasi tahunan", v: "[%]", src: "BPS", up: false },
    { k: "BI-Rate", v: "[%]", src: "Bank Indonesia", up: true },
  ],
  /** Alur APBN (proporsi ilustrasi, bukan angka resmi). */
  flow: {
    mid: [["Belanja K/L", 40, "#5B96D1"], ["Belanja non-K/L", 28, "#B49BDA"], ["Transfer ke daerah", 32, "#E8A65A"]] as [string, number, string][],
    end: [["Infrastruktur", 22, "#5B96D1"], ["Perlindungan sosial", 18, "#E07A8A"], ["Pendidikan", 20, "#E8C25A"], ["Kesehatan", 12, "#7CC4A4"], ["Lingkungan", 4, "#8FBF5A"], ["Lainnya", 24, "#A7A29A"]] as [string, number, string][],
    links: [[0, 0, 12], [0, 1, 4], [0, 2, 6], [0, 3, 6], [0, 4, 2], [0, 5, 10], [1, 1, 12], [1, 5, 10], [1, 3, 2], [1, 2, 4], [2, 0, 10], [2, 2, 10], [2, 3, 4], [2, 1, 2], [2, 4, 2], [2, 5, 4]],
  },
  apbdYears: ["2021", "2022", "2023", "2024", "2025", "2026"],
  opini: [["WTP", "Wajar Tanpa Pengecualian", 78, "#5B96D1"], ["WDP", "Wajar Dengan Pengecualian", 16, "#F1D27A"], ["TW", "Tidak Wajar", 2, "#EE9A4D"], ["TMP", "Tidak Menyatakan Pendapat", 4, "#C9473A"]] as [string, string, number, string][],
  findings: [
    ["Kelebihan pembayaran pekerjaan jalan provinsi", "[Pemprov X]", "Rp [nilai]", "LHP BPK [tahun]", "Sesuai rekomendasi"],
    ["Aset tetap belum didukung bukti kepemilikan", "[Pemkab Y]", "Rp [nilai]", "LHP BPK [tahun]", "Belum sesuai"],
    ["Penyaluran bansos tidak tepat sasaran", "[Kementerian Z]", "Rp [nilai]", "IHPS [semester]", "Belum ditindaklanjuti"],
    ["Denda keterlambatan proyek belum ditagih", "[Pemkot W]", "Rp [nilai]", "LHP BPK [tahun]", "Sesuai rekomendasi"],
  ],
  projects: [
    ["Jalan nasional", "km jalan dibangun", "Rp [x] T", 96, 71, "2021–2026"],
    ["Bendungan & irigasi", "ha sawah terairi", "Rp [x] T", 88, 64, "2020–2026"],
    ["Bantuan sosial", "keluarga tepat sasaran", "Rp [x] T", 99, 82, "tahunan"],
    ["Sekolah & ruang kelas", "ruang kelas layak", "Rp [x] T", 91, 89, "2022–2026"],
    ["Restorasi gambut", "ha gambut terbasahi", "Rp [x] M", 74, 52, "2016–2026"],
  ] as [string, string, string, number, number, string][],
  polluters: [
    ["[Nama perusahaan/sektor]", "Limbah cair industri tekstil", "DAS Citarum, Jawa Barat", "PROPER merah [tahun]", "KLHK PROPER"],
    ["[Nama perusahaan/sektor]", "Limbah tailing tambang", "Sulawesi Tengah", "Sanksi administratif [tahun]", "Gakkum KLHK"],
    ["[Nama perusahaan/sektor]", "Pembakaran lahan konsesi", "Kalimantan Tengah", "Putusan perdata [tahun]", "Direktori Putusan MA"],
    ["[Sektor rumah tangga]", "Sampah plastik ke sungai", "Kota-kota pesisir", "Data timbulan sampah", "SIPSN KLHK"],
  ],
  issues: [
    ["A", "Rupiah melemah terhadap dolar AS, BI lakukan intervensi", "[Media nasional] · 3 jam lalu"],
    ["B", "Realisasi belanja infrastruktur daerah baru [x]% di kuartal III", "[Media ekonomi] · 1 hari lalu"],
    ["B", "Opini: Siapa yang sebenarnya untung saat IHSG rekor?", "Tulisan komunitas · Suara ANKARA"],
    ["C", "Viral: \"harga sembako naik karena dolar\"", "Media sosial · sedang dicek"],
  ] as [Grade, string, string][],
  claims: [
    { q: "Benarkah dolar tidak dibutuhkan orang di desa?", verdict: "Perlu konteks", ctx: "Klaim yang beredar · sumber: [pernyataan/unggahan asli, tanggal]",
      data: [["Warga desa memang jarang memegang dolar secara langsung.", "logika transaksi harian"], ["Harga barang impor ikut kurs: BBM, gandum (tepung, mi), kedelai (tahu, tempe), sebagian pupuk dan pakan.", "BPS · data impor"], ["Harga komoditas ekspor seperti sawit, karet, kopi dan kakao dibentuk dalam dolar, jadi pendapatan petani ikut naik-turun dengan kurs.", "BPS · nilai tukar petani"]],
      views: [["Pandangan A", "[Ekonom yang menilai dampak kurs ke desa kecil karena konsumsi lokal dominan.]"], ["Pandangan B", "[Ekonom yang menilai dampaknya besar lewat harga pangan olahan dan BBM.]"]] },
    { q: "Apakah kenaikan IHSG pasti berdampak positif bagi semua orang?", verdict: "Sebagian benar", ctx: "Isu yang sering muncul saat bursa mencetak rekor",
      data: [["IHSG mengukur harga saham perusahaan tercatat, bukan seluruh ekonomi.", "Bursa Efek Indonesia"], ["Pemilik saham langsung masih sebagian kecil penduduk; jumlah investor bisa dicek di data KSEI.", "KSEI · jumlah SID"], ["Dampak tidak langsung tetap ada lewat dana pensiun dan asuransi.", "OJK"]],
      views: [["Pandangan A", "[Ahli pasar modal: IHSG naik mencerminkan kepercayaan investor.]"], ["Pandangan B", "[Ekonom: upah riil dan lapangan kerja lebih relevan untuk warga.]"]] },
    { q: "Apakah angka itu benar?", verdict: "Sedang dicek", ctx: "Cara ANKARA mengecek angka ekonomi yang dikutip pejabat atau media",
      data: [["Cocokkan angka dengan sumber aslinya (BPS, BI, Kemenkeu), bukan kutipan ulang.", "langkah 1"], ["Cek definisi dan metode: tahun dasar, garis kemiskinan, cara survei.", "langkah 2"], ["Bandingkan periode yang sama dan cek apakah angka sudah direvisi.", "langkah 3"], ["Lihat apakah angka dipilih sepotong, misalnya hanya satu bulan terbaik.", "langkah 4"]],
      views: [["Agen ANKARA", "Tempel angka atau tautan beritanya ke Tanya ANKARA. Agen mencari sumber asli dan menjelaskan selisihnya."]] },
  ],
  actors: [
    ["Kementerian Keuangan", "Menyusun dan menjalankan APBN, pajak, dan utang negara.", "[Menteri Keuangan]"],
    ["Bank Indonesia", "Menjaga stabilitas rupiah dan menetapkan suku bunga acuan.", "[Gubernur BI]"],
    ["Otoritas Jasa Keuangan", "Mengawasi bank, pasar modal, dan asuransi.", "[Ketua DK OJK]"],
    ["Badan Pemeriksa Keuangan", "Mengaudit pengelolaan keuangan negara dan daerah.", "[Ketua BPK]"],
    ["Bappenas", "Menyusun rencana pembangunan nasional.", "[Kepala Bappenas]"],
    ["Badan Pusat Statistik", "Menerbitkan data resmi: inflasi, kemiskinan, pertumbuhan.", "[Kepala BPS]"],
  ],
};

/* ───────── 12 · Di sekitarmu: ibu kota provinsi (lintang, bujur) untuk mencari provinsi terdekat di perangkat ───────── */
export const CAPITALS: Record<string, [string, number, number]> = {
  "aceh": ["Banda Aceh", 5.55, 95.32], "sumatera-utara": ["Medan", 3.59, 98.67], "sumatera-barat": ["Padang", -0.95, 100.35],
  "riau": ["Pekanbaru", 0.51, 101.45], "kepulauan-riau": ["Tanjung Pinang", 0.92, 104.45], "jambi": ["Jambi", -1.61, 103.61],
  "sumatera-selatan": ["Palembang", -2.98, 104.76], "bengkulu": ["Bengkulu", -3.79, 102.26], "lampung": ["Bandar Lampung", -5.43, 105.26],
  "kepulauan-bangka-belitung": ["Pangkalpinang", -2.13, 106.11], "dki-jakarta": ["Jakarta", -6.2, 106.82], "banten": ["Serang", -6.12, 106.15],
  "jawa-barat": ["Bandung", -6.91, 107.61], "jawa-tengah": ["Semarang", -6.97, 110.42], "di-yogyakarta": ["Yogyakarta", -7.8, 110.36],
  "jawa-timur": ["Surabaya", -7.25, 112.75], "bali": ["Denpasar", -8.65, 115.22], "nusa-tenggara-barat": ["Mataram", -8.58, 116.12],
  "nusa-tenggara-timur": ["Kupang", -10.18, 123.6], "kalimantan-barat": ["Pontianak", -0.03, 109.33], "kalimantan-tengah": ["Palangka Raya", -2.21, 113.92],
  "kalimantan-selatan": ["Banjarbaru", -3.44, 114.83], "kalimantan-timur": ["Samarinda", -0.5, 117.15], "kalimantan-utara": ["Tanjung Selor", 2.84, 117.37],
  "sulawesi-utara": ["Manado", 1.47, 124.84], "gorontalo": ["Gorontalo", 0.54, 123.06], "sulawesi-tengah": ["Palu", -0.9, 119.87],
  "sulawesi-barat": ["Mamuju", -2.68, 118.89], "sulawesi-selatan": ["Makassar", -5.15, 119.43], "sulawesi-tenggara": ["Kendari", -3.97, 122.51],
  "maluku": ["Ambon", -3.7, 128.18], "maluku-utara": ["Sofifi", 0.74, 127.56], "papua-barat": ["Manokwari", -0.86, 134.06],
  "papua-barat-daya": ["Sorong", -0.88, 131.26], "papua": ["Jayapura", -2.53, 140.72], "papua-tengah": ["Nabire", -3.37, 135.5],
  "papua-pegunungan": ["Wamena", -4.1, 138.95], "papua-selatan": ["Merauke", -8.47, 140.4],
};
export function nearestProvince(lat: number, lon: number) {
  let best = "", d = Infinity;
  for (const [slug, [, a, b]] of Object.entries(CAPITALS)) {
    const k = Math.cos((lat + a) / 2 * Math.PI / 180);
    const dist = Math.hypot((lat - a) * 111, (lon - b) * 111 * k);
    if (dist < d) { d = dist; best = slug; }
  }
  return { slug: best, km: Math.round(d) };
}

/** Laporan warga contoh untuk umpan "Laporan warga terbaru". Nama akun tidak pernah ditampilkan bila anonim. */
export const FEED: { who: string; anon: boolean; when: string; msg: string; grade: Grade; province: string }[] = [
  { who: "Rajawali Kalteng", anon: false, when: "3 mnt", msg: "Asap tebal di jalan lintas Palangka Raya–Kasongan.", grade: "C", province: "kalimantan-tengah" },
  { who: "Moderator ANKARA", anon: false, when: "5 mnt", msg: "Laporan di atas cocok dengan 2 titik panas FIRMS. Label naik ke B.", grade: "B", province: "kalimantan-tengah" },
  { who: "Laskar Citarum", anon: false, when: "18 mnt", msg: "Air sungai berubah warna di dekat kawasan industri.", grade: "C", province: "jawa-barat" },
  { who: "", anon: true, when: "41 mnt", msg: "Udara pagi ini terasa berat, langit kuning.", grade: "C", province: "dki-jakarta" },
  { who: "BMKG (otomatis)", anon: false, when: "1 jam", msg: "Peringatan dini hujan lebat untuk 9 provinsi.", grade: "A", province: "jawa-barat" },
];

/* ───────── Daftar pustaka ───────── */
const D = "(t.t.), diakses [tanggal]";
export const REFS: [cat: string, cite: string, used: string[], check: boolean][] = [
  ["Data & lembaga", "Badan Pusat Statistik. (2026). Statistik Indonesia 2026. BPS. https://www.bps.go.id", ["Daerah", "Ekonomi"], false],
  ["Data & lembaga", `Badan Meteorologi, Klimatologi, dan Geofisika. ${D}. Data iklim, cuaca, dan kualitas udara. https://www.bmkg.go.id`, ["Cuaca", "Di sekitarmu"], false],
  ["Data & lembaga", `Kementerian Lingkungan Hidup dan Kehutanan. ${D}. SiPongi: Karhutla monitoring system. https://sipongi.menlhk.go.id`, ["Karhutla", "Peta"], true],
  ["Data & lembaga", `NASA. ${D}. Fire Information for Resource Management System (FIRMS). https://firms.modaps.eosdis.nasa.gov`, ["Karhutla", "Panel data"], false],
  ["Data & lembaga", `Global Forest Watch. ${D}. Indonesia: Tree cover loss. https://www.globalforestwatch.org`, ["Hutan", "Panel data"], false],
  ["Data & lembaga", `IUCN. ${D}. The IUCN Red List of Threatened Species. https://www.iucnredlist.org`, ["Satwa", "Karhutla"], false],
  ["Data & lembaga", `Badan Pemeriksa Keuangan Republik Indonesia. ${D}. Ikhtisar Hasil Pemeriksaan Semester (IHPS). https://www.bpk.go.id`, ["Ekonomi", "Daerah"], false],
  ["Data & lembaga", `Kementerian Keuangan, Ditjen Perimbangan Keuangan. ${D}. Portal data APBD. https://djpk.kemenkeu.go.id`, ["Ekonomi", "Daerah"], true],
  ["Data & lembaga", `Bank Indonesia. ${D}. Jakarta Interbank Spot Dollar Rate (JISDOR). https://www.bi.go.id`, ["Ekonomi", "Panel data"], false],
  ["Data & lembaga", "World Bank. (2019). Indonesia economic quarterly, December 2019: Investing in people. World Bank.", ["Karhutla"], true],
  ["Data & lembaga", "Setiawan, M. (t.t.). Indonesia GeoJSON maps: 38 provinces & 514 cities (CC BY 4.0). https://github.com/mikysetiawan/indonesia-geojson-maps-38-province-514-cities", ["Peta", "Di sekitarmu"], false],
  ["Regulasi", "Peraturan Pemerintah Nomor 71 Tahun 2014 tentang Perlindungan dan Pengelolaan Ekosistem Gambut.", ["Karhutla"], false],
  ["Regulasi", "Peraturan Pemerintah Nomor 57 Tahun 2016 tentang Perubahan atas PP Nomor 71 Tahun 2014.", ["Karhutla"], false],
  ["Regulasi", "Peraturan Presiden Nomor 1 Tahun 2016 tentang Badan Restorasi Gambut.", ["Karhutla"], false],
  ["Regulasi", "Peraturan Presiden Nomor 120 Tahun 2020 tentang Badan Restorasi Gambut dan Mangrove.", ["Karhutla", "Daerah"], false],
  ["Regulasi", "Instruksi Presiden Nomor 5 Tahun 2019 tentang Penghentian Pemberian Izin Baru dan Penyempurnaan Tata Kelola Hutan Alam Primer dan Lahan Gambut.", ["Karhutla"], false],
  ["Regulasi", "Instruksi Presiden Nomor 3 Tahun 2020 tentang Penanggulangan Kebakaran Hutan dan Lahan.", ["Karhutla"], false],
  ["Regulasi", "Undang-Undang Nomor 14 Tahun 2008 tentang Keterbukaan Informasi Publik.", ["Transparansi"], false],
  ["Esai & rujukan proyek", "Firdana, S. W. T. A. (2026). [Judul esai LEMM 2026]. [Penyelenggara].", ["Semua halaman"], true],
  ["Esai & rujukan proyek", "[Rujukan dari daftar pustaka esai: tempel di sini saat finalisasi]", ["Proposal"], true],
  ["Aset & lisensi", `Google Fonts. ${D}. Cinzel, Cinzel Decorative, dan Montserrat (SIL Open Font License). https://fonts.google.com`, ["Desain"], false],
  ["Aset & lisensi", "Tim Money Lovers. (2026). Ilustrasi satwa gaya wayang, motif batik, kawung, dan mega mendung untuk ANKARA [karya tim].", ["Desain"], false],
];
export const REF_CATS = ["Semua", "Data & lembaga", "Regulasi", "Esai & rujukan proyek", "Aset & lisensi"];

/** Deret contoh yang tetap (bukan acak tiap muat ulang) untuk grafik. */
export function series(seed: number, n: number, base: number, vol: number) {
  let s = seed, v = base;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    s = (s * 16807) % 2147483647;
    v += (s / 2147483647 - 0.5) * vol;
    v = Math.max(20, Math.min(95, v));
    out.push(Math.round(v));
  }
  return out;
}
