/**
 * DATA CONTOH untuk beranda, peta, halaman bidang, profil daerah & satwa.
 * Semua angka di sini dibuat-buat supaya tampilan bisa diuji, dan selalu ditandai "[contoh]" di layar.
 * Tim data (Riyan & Fadil) menggantinya lewat Supabase; daftar kolomnya ada di Notion
 * "Kebutuhan Data · Beranda, Peta & Halaman Bidang". Jangan pakai angka ini untuk kesimpulan apa pun.
 */
import geo from "./geo.json";
import { liveOf } from "./live-store";

export type Aspect = "cuaca" | "hutan" | "air" | "satwa" | "ekonomi" | "sosial";
export type Grade = "A" | "B" | "C" | "D";
export type Province = (typeof geo.provinces)[number];

export const STATUS = ["Baik", "Cukup", "Waspada", "Buruk", "Kritis"] as const;
export const STATUS_COLOR = ["#5B96D1", "#8CC0DE", "#F1D27A", "#EE9A4D", "#C9473A"] as const;
export const GRADE_COLOR: Record<Grade, string> = { A: "#5B96D1", B: "#8CC0DE", C: "#F1D27A", D: "#EE9A4D" };
export const GRADE_LABEL: Record<Grade, string> = {
  A: "Terverifikasi", B: "Cukup kuat", C: "Perlu verifikasi", D: "Dibantah / keliru",
};

export const provinces = geo.provinces;
export const islands = geo.islands;
export const bySlug = (slug: string) => provinces.find(p => p.slug === slug);

/** Ikon garis 24×24 (stroke), dipakai di kartu, pin peta dan judul. */
export const ICON: Record<Aspect, string> = {
  cuaca: "M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z",
  hutan: "M12 22v-6M7 16h10L12 3 7 16zM9 11h6",
  air: "M12 2.7s7 7.6 7 12.3a7 7 0 0 1-14 0c0-4.7 7-12.3 7-12.3z",
  satwa: "M11 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM17 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM6 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM22 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM12 12c3 0 6 4 6 7s-3 2-6 2-6 1-6-2 3-7 6-7z",
  ekonomi: "M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2 10l10-7 10 7z",
  sosial: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
};

type Row = [label: string, value: string];
type News = { grade: Grade; title: string; meta: string; place?: string };
export type AspectInfo = {
  key: Aspect; label: string; short: string; legend: string; score: number; trend: number; note: string;
  /** Warna adegan (gradasi kepala halaman & kartu sorotan). */
  scene: [string, string];
  rows: (v: number) => Row[];
  events: [province: string, text: string][];
  metrics: { label: string; value: string; unit: string; good: string; bad: string; source: string; level: number }[];
  news: News[];
  solutions: { title: string; body: string; who: string }[];
  learn: { title: string; body: string }[];
  good: string[]; bad: string[];
  dataNeeded: string[];
};

export const ASPECTS: AspectInfo[] = [
  {
    key: "cuaca", label: "Cuaca & Iklim", short: "Cuaca", legend: "Risiko cuaca & iklim", score: 58, trend: -2,
    note: "Gelombang panas di 4 provinsi", scene: ["#1E3550", "#5B96D1"],
    rows: v => [["Suhu rata-rata", 26 + (v % 7) + " °C"], ["Curah hujan", 80 + v * 3 + " mm/minggu"], ["Kualitas udara (ISPU)", String(40 + v * 2)]],
    events: [["dki-jakarta", "PM2.5 87 µg/m³ · tidak sehat"], ["nusa-tenggara-barat", "Suhu 36,4 °C"], ["sumatera-selatan", "Asap · ISPU tinggi"], ["jawa-barat", "Hujan lebat · waspada banjir"]],
    metrics: [
      { label: "Kualitas udara (ISPU)", value: "112", unit: "Jakarta", good: "0–50 baik", bad: "> 100 tidak sehat", source: "ISPU KLHK", level: 3 },
      { label: "Anomali suhu", value: "+1,2", unit: "°C dari normal", good: "< +0,5 °C", bad: "> +1 °C", source: "BMKG", level: 3 },
      { label: "Hari tanpa hujan", value: "21", unit: "hari, NTT", good: "< 10 hari", bad: "> 30 hari (kekeringan ekstrem)", source: "BMKG", level: 2 },
      { label: "Peringatan dini aktif", value: "9", unit: "provinsi", good: "0–2", bad: "> 8", source: "BMKG", level: 3 },
    ],
    news: [
      { grade: "A", title: "Udara Jakarta tidak sehat tiga hari berturut-turut", meta: "ISPU KLHK + media nasional · 8 jam lalu", place: "DKI Jakarta" },
      { grade: "B", title: "BMKG: puncak musim hujan bergeser ke Januari", meta: "BMKG + 1 media · 1 hari lalu" },
      { grade: "C", title: "Warga melaporkan hujan es di Bandung", meta: "Media sosial, belum dikonfirmasi · 1 hari lalu", place: "Jawa Barat" },
      { grade: "D", title: "Video 'badai super' ternyata rekaman tahun 2019", meta: "Dibantah BMKG & 2 media · 2 hari lalu" },
    ],
    solutions: [
      { title: "Pantau ISPU sebelum keluar rumah", body: "Di atas 100, kurangi aktivitas luar ruang dan pakai masker yang rapat.", who: "Warga" },
      { title: "Peta panas kota", body: "Pemda memetakan titik panas kota lalu menambah ruang hijau dan pohon peneduh di sana.", who: "Pemerintah daerah" },
      { title: "Sistem peringatan dini desa", body: "Grup warga meneruskan peringatan BMKG lewat pengeras suara masjid dan WhatsApp RT.", who: "Komunitas" },
    ],
    learn: [
      { title: "Apa itu ISPU?", body: "Indeks Standar Pencemar Udara meringkas kadar PM2.5, PM10, ozon dan gas lain menjadi satu angka 0–500." },
      { title: "Cuaca berbeda dengan iklim", body: "Cuaca adalah kondisi hari ini; iklim adalah pola rata-rata puluhan tahun. Satu hari dingin tidak membantah pemanasan global." },
    ],
    good: ["ISPU di bawah 50 sebagian besar hari", "Curah hujan dalam rentang normal musiman", "Tidak ada peringatan dini merah"],
    bad: ["ISPU di atas 100 lebih dari 3 hari berturut-turut", "Anomali suhu lebih dari +1 °C", "Hari tanpa hujan lebih dari 30 (kekeringan)"],
    dataNeeded: ["ISPU harian per provinsi (KLHK)", "Suhu & curah hujan mingguan (BMKG)", "Daftar peringatan dini aktif"],
  },
  {
    key: "hutan", label: "Hutan & Gambut", short: "Hutan", legend: "Kondisi hutan & gambut", score: 54, trend: -5,
    note: "412 titik panas, mayoritas di gambut", scene: ["#8E1B1B", "#E2562E"],
    rows: v => [["Titik panas (7 hari)", String(Math.round(v * 1.4))], ["Tutupan hutan", 78 - Math.round(v / 2) + "%"], ["Lahan gambut kering", Math.round(v / 3) + "%"]],
    events: [["kalimantan-tengah", "412 titik panas"], ["riau", "Gambut kering 31%"], ["kalimantan-barat", "Hutan hilang 1.200 ha"], ["papua-selatan", "Pembukaan hutan baru"]],
    metrics: [
      { label: "Titik panas 7 hari", value: "412", unit: "Kalimantan Tengah", good: "< 20", bad: "> 100", source: "NASA FIRMS / SiPongi", level: 4 },
      { label: "Kehilangan tutupan pohon", value: "1.200", unit: "ha, bulan ini", good: "turun dari tahun lalu", bad: "naik dari tahun lalu", source: "Global Forest Watch", level: 3 },
      { label: "Tinggi muka air gambut", value: "−62", unit: "cm", good: "lebih dangkal dari −40 cm", bad: "lebih dalam dari −40 cm (mudah terbakar)", source: "BRGM", level: 4 },
      { label: "Luas karhutla", value: "8.410", unit: "ha, tahun ini", good: "turun dari tahun lalu", bad: "naik dari tahun lalu", source: "SiPongi KLHK", level: 3 },
    ],
    news: [
      { grade: "A", title: "Titik panas melonjak di gambut Pulang Pisau", meta: "NASA FIRMS + 2 media · 2 jam lalu", place: "Kalimantan Tengah" },
      { grade: "B", title: "Izin baru perkebunan di hutan alam Papua Selatan disorot", meta: "Media nasional + LSM · 1 hari lalu", place: "Papua Selatan" },
      { grade: "C", title: "Warga menyebut asap dari kebun sawit tetangga desa", meta: "Laporan warga · 1 hari lalu", place: "Riau" },
      { grade: "D", title: "Foto hutan gundul ini bukan di Kalimantan, tapi di Brasil", meta: "Dibantah 3 sumber · 3 hari lalu" },
    ],
    solutions: [
      { title: "Sekat kanal gambut", body: "Membendung kanal supaya air gambut tetap tinggi dan tidak mudah terbakar.", who: "Pemerintah & masyarakat" },
      { title: "Masyarakat Peduli Api", body: "Relawan desa berpatroli dan memadamkan api kecil sebelum meluas.", who: "Komunitas" },
      { title: "Beli produk bersertifikat", body: "Pilih produk sawit dan kertas dengan sertifikasi bebas deforestasi.", who: "Warga" },
    ],
    learn: [
      { title: "Kenapa gambut mudah terbakar?", body: "Gambut adalah timbunan sisa tumbuhan. Saat dikeringkan, ia menyala seperti batu bara dan bisa terbakar di bawah tanah berminggu-minggu." },
      { title: "Titik panas bukan selalu api", body: "Satelit mendeteksi suhu permukaan tinggi. Sebagian titik adalah api, sebagian atap seng atau cerobong pabrik. Perlu dicek di lapangan." },
    ],
    good: ["Titik panas di bawah 20 per minggu", "Muka air gambut lebih dangkal dari −40 cm", "Kehilangan hutan menurun dari tahun lalu"],
    bad: ["Titik panas lebih dari 100 per minggu", "Muka air gambut lebih dalam dari −40 cm", "Pembukaan hutan alam baru di kawasan lindung"],
    dataNeeded: ["Titik panas harian per provinsi (FIRMS)", "Kehilangan tutupan pohon tahunan (GFW)", "Peta KHG & muka air gambut (BRGM)"],
  },
  {
    key: "air", label: "Air & Laut", short: "Air", legend: "Kualitas air & laut", score: 60, trend: 1,
    note: "DAS Citarum, mikroplastik pesisir", scene: ["#0F3B4A", "#2E9AB0"],
    rows: v => [["Indeks kualitas air", String(90 - v)], ["Mikroplastik", (v / 10).toFixed(1).replace(".", ",") + " partikel/L"], ["Sungai tercemar", Math.round(v / 9) + " DAS"]],
    events: [["jawa-barat", "DAS Citarum · tercemar berat"], ["sulawesi-selatan", "Mikroplastik pesisir Makassar"], ["dki-jakarta", "Penurunan muka tanah 10 cm/tahun"], ["papua-barat-daya", "Terumbu karang sehat 78%"]],
    metrics: [
      { label: "Indeks kualitas air", value: "51", unit: "nasional", good: "> 70 baik", bad: "< 50 kurang", source: "KLHK (IKA)", level: 2 },
      { label: "Mikroplastik pesisir", value: "4,2", unit: "partikel/L", good: "< 1", bad: "> 3", source: "Riset universitas + KKP", level: 3 },
      { label: "Tutupan karang hidup", value: "33", unit: "% rata-rata", good: "> 50%", bad: "< 25%", source: "BRIN / COREMAP", level: 2 },
      { label: "Akses air minum layak", value: "91", unit: "% rumah tangga", good: "> 95%", bad: "< 85%", source: "BPS", level: 1 },
    ],
    news: [
      { grade: "A", title: "Mikroplastik ditemukan di pesisir Makassar", meta: "Riset universitas + KKP · 2 hari lalu", place: "Sulawesi Selatan" },
      { grade: "B", title: "Program pembersihan Citarum masuk tahun ketujuh", meta: "Pemprov + media · 3 hari lalu", place: "Jawa Barat" },
      { grade: "C", title: "Warga melaporkan sungai berubah warna", meta: "Media sosial, belum dikonfirmasi · 1 hari lalu", place: "Jawa Barat" },
      { grade: "D", title: "Klaim 'air galon mengandung plastik 100%' keliru", meta: "Dibantah BPOM & ahli · 4 hari lalu" },
    ],
    solutions: [
      { title: "Bank sampah RT", body: "Sampah plastik dipilah dan ditabung, tidak sampai ke sungai.", who: "Komunitas" },
      { title: "IPAL komunal", body: "Pengolahan limbah bersama untuk kampung padat di bantaran sungai.", who: "Pemerintah daerah" },
      { title: "Bawa botol sendiri", body: "Satu botol isi ulang mengurangi ratusan botol sekali pakai per tahun.", who: "Warga" },
    ],
    learn: [
      { title: "Apa itu mikroplastik?", body: "Potongan plastik lebih kecil dari 5 mm dari kemasan, kain sintetis dan ban. Ia masuk ke ikan dan akhirnya ke tubuh kita." },
      { title: "DAS itu apa?", body: "Daerah Aliran Sungai: seluruh wilayah yang airnya mengalir ke satu sungai. Sampah di hulu berakhir di laut." },
    ],
    good: ["Indeks kualitas air di atas 70", "Tutupan karang hidup di atas 50%", "Mikroplastik kurang dari 1 partikel/L"],
    bad: ["Indeks kualitas air di bawah 50", "Ikan mati massal atau air berubah warna", "Tutupan karang hidup di bawah 25%"],
    dataNeeded: ["Indeks kualitas air per provinsi (KLHK)", "Daftar DAS tercemar", "Data mikroplastik & terumbu karang (riset/KKP)"],
  },
  {
    key: "satwa", label: "Satwa Endemik", short: "Satwa", legend: "Tekanan habitat satwa", score: 49, trend: -1,
    note: "Satwa khas 38 provinsi, banyak yang terancam", scene: ["#3D2A1A", "#B8743A"],
    rows: v => [["Spesies terancam", String(Math.round(v / 6) + 3)], ["Habitat hilang (5 th)", Math.round(v / 4) + "%"], ["Konflik satwa-manusia", Math.round(v / 10) + " kasus"]],
    events: [["kalimantan-tengah", "Orangutan dievakuasi dari kebun"], ["banten", "Badak Jawa ± 80 individu"], ["jambi", "Konflik harimau di kebun karet"], ["bali", "Jalak Bali dilepasliarkan"]],
    metrics: [
      { label: "Spesies kunci berstatus kritis", value: "14", unit: "dari 38 satwa provinsi", good: "menurun", bad: "bertambah", source: "IUCN Red List", level: 4 },
      { label: "Konflik satwa-manusia", value: "61", unit: "kasus, tahun ini", good: "< 20", bad: "> 50", source: "BKSDA", level: 3 },
      { label: "Satwa dilepasliarkan", value: "128", unit: "individu, tahun ini", good: "naik", bad: "turun", source: "KLHK", level: 1 },
      { label: "Perdagangan satwa ditindak", value: "37", unit: "kasus", good: "penindakan naik", bad: "penindakan turun", source: "Gakkum KLHK", level: 2 },
    ],
    news: [
      { grade: "B", title: "Orangutan dievakuasi dari kebun warga di Kotawaringin", meta: "BKSDA + media lokal · 1 hari lalu", place: "Kalimantan Tengah" },
      { grade: "A", title: "Kamera jebak merekam 3 anak badak Jawa baru", meta: "Balai TN Ujung Kulon · 4 hari lalu", place: "Banten" },
      { grade: "C", title: "Warga mengaku melihat harimau Jawa", meta: "Media sosial, belum dikonfirmasi · 2 hari lalu", place: "Jawa Timur" },
      { grade: "D", title: "Foto 'komodo di pantai Bali' hasil suntingan", meta: "Dibantah 2 sumber · 5 hari lalu" },
    ],
    solutions: [
      { title: "Laporkan, jangan tangkap", body: "Satwa masuk kebun? Hubungi BKSDA setempat; menangkap sendiri berbahaya bagi kamu dan satwa.", who: "Warga" },
      { title: "Koridor satwa", body: "Menyambung hutan yang terpotong kebun supaya satwa tidak masuk permukiman.", who: "Pemerintah & perusahaan" },
      { title: "Tolak satwa peliharaan ilegal", body: "Jangan beli satwa dilindungi; setiap pembelian mendorong perburuan.", who: "Warga" },
    ],
    learn: [
      { title: "Endemik artinya apa?", body: "Hanya hidup alami di satu wilayah. Komodo endemik Nusa Tenggara Timur; kalau punah di sana, punah di dunia." },
      { title: "Membaca status IUCN", body: "LC aman, NT hampir terancam, VU rentan, EN genting, CR kritis, EW punah di alam." },
    ],
    good: ["Populasi stabil atau naik di survei terakhir", "Konflik satwa-manusia menurun", "Habitat terlindungi dalam kawasan konservasi"],
    bad: ["Status IUCN naik ke EN atau CR", "Konflik satwa-manusia lebih dari 50 kasus/tahun", "Habitat hilang lebih dari 10% dalam 5 tahun"],
    dataNeeded: ["Satwa khas 38 provinsi + status IUCN + populasi", "Konflik satwa-manusia per provinsi (BKSDA)", "Gambar/ilustrasi berlisensi terbuka"],
  },
  {
    key: "ekonomi", label: "Ekonomi", short: "Ekonomi", legend: "Kesehatan keuangan daerah", score: 63, trend: 0,
    note: "Realisasi belanja daerah baru 71%", scene: ["#1F3329", "#3E7A55"],
    rows: v => [["Realisasi belanja daerah", 95 - Math.round(v / 3) + "%"], ["Proyek infrastruktur aktif", String(Math.round(v / 4) + 3)], ["Opini BPK terakhir", v < 45 ? "WTP" : v < 70 ? "WDP" : "TMP"]],
    events: [["kalimantan-timur", "Proyek IKN · 42 paket aktif"], ["sulawesi-tengah", "Smelter nikel · PSN"], ["jawa-tengah", "Inflasi pangan 4,1%"], ["papua-pegunungan", "Realisasi belanja 58%"]],
    metrics: [
      { label: "Realisasi belanja daerah", value: "71", unit: "% rata-rata", good: "> 90% di akhir tahun", bad: "< 75% di akhir tahun", source: "DJPK Kemenkeu", level: 2 },
      { label: "Inflasi", value: "2,9", unit: "% tahunan", good: "1,5–3,5%", bad: "> 5%", source: "BPS", level: 1 },
      { label: "Opini WTP", value: "31", unit: "dari 38 provinsi", good: "semua WTP", bad: "ada TMP/TW", source: "BPK", level: 1 },
      { label: "Kemiskinan", value: "9,0", unit: "% penduduk", good: "turun", bad: "naik", source: "BPS", level: 2 },
    ],
    news: [
      { grade: "B", title: "Rupiah melemah, apa dampaknya ke harga di desa?", meta: "Cek klaim ANKARA · 5 jam lalu" },
      { grade: "A", title: "BPK beri opini WTP untuk 31 provinsi", meta: "BPK + media nasional · 3 hari lalu" },
      { grade: "C", title: "Anggaran jalan desa disebut dipotong 50%", meta: "Unggahan warga, belum dikonfirmasi · 1 hari lalu", place: "Nusa Tenggara Timur" },
      { grade: "D", title: "Klaim 'utang per warga Rp100 juta' salah hitung", meta: "Dibantah 2 sumber · 4 hari lalu" },
    ],
    solutions: [
      { title: "Baca APBD daerahmu", body: "Ringkasan APBD wajib dipublikasikan. Cek pos belanja yang menyentuh lingkunganmu.", who: "Warga" },
      { title: "Musrenbang", body: "Usulan warga masuk lewat musyawarah perencanaan di desa dan kecamatan setiap awal tahun.", who: "Warga & pemerintah desa" },
      { title: "Transparansi proyek", body: "Papan proyek wajib memuat nilai kontrak dan pelaksana. Foto dan laporkan bila tidak ada.", who: "Komunitas" },
    ],
    learn: [
      { title: "Apa arti opini WTP?", body: "Wajar Tanpa Pengecualian: laporan keuangan disajikan wajar. Ini bukan jaminan bebas korupsi." },
      { title: "PSN itu apa?", body: "Proyek Strategis Nasional: proyek yang dipercepat izinnya oleh pemerintah pusat, misalnya bendungan, jalan tol, smelter." },
    ],
    good: ["Realisasi belanja di atas 90% di akhir tahun", "Opini BPK WTP", "Inflasi 1,5–3,5%"],
    bad: ["Realisasi belanja di bawah 75%", "Opini BPK TMP atau TW", "Inflasi di atas 5%"],
    dataNeeded: ["Realisasi APBD per provinsi (DJPK)", "Opini BPK per provinsi", "Daftar PSN aktif per provinsi"],
  },
  {
    key: "sosial", label: "Isu Sosial", short: "Sosial", legend: "Tekanan isu sosial", score: 67, trend: 2,
    note: "23% berita masih perlu verifikasi", scene: ["#3A2450", "#8A5BC2"],
    rows: v => [["Isu terpantau", String(Math.round(v * 1.2))], ["Terverifikasi (A–B)", 100 - v + "%"], ["Perlu verifikasi (C)", Math.round(v / 2) + "%"]],
    events: [["nusa-tenggara-timur", "Bantuan pascagempa tiba"], ["dki-jakarta", "Hoaks banjir disebar ulang"], ["sulawesi-tengah", "Konflik lahan tambang"], ["papua", "Akses layanan kesehatan"]],
    metrics: [
      { label: "Berita terverifikasi (A–B)", value: "64", unit: "% dari 1.240 isu", good: "> 75%", bad: "< 50%", source: "Kurasi ANKARA", level: 2 },
      { label: "Hoaks dibantah (D)", value: "13", unit: "% isu", good: "turun", bad: "naik", source: "Kurasi ANKARA", level: 2 },
      { label: "Laporan warga masuk", value: "318", unit: "bulan ini", good: "naik (warga aktif)", bad: "turun drastis", source: "Suara ANKARA", level: 1 },
      { label: "Konflik agraria", value: "42", unit: "kasus aktif", good: "turun", bad: "naik", source: "KPA / media", level: 3 },
    ],
    news: [
      { grade: "B", title: "Bantuan pascagempa NTT mulai tiba di desa terpencil", meta: "BNPB + media lokal · 2 hari lalu", place: "Nusa Tenggara Timur" },
      { grade: "A", title: "Warga dan perusahaan sepakati batas lahan di Morowali", meta: "Pemkab + 2 media · 3 hari lalu", place: "Sulawesi Tengah" },
      { grade: "C", title: "Isu penggusuran pasar beredar di grup warga", meta: "Pesan berantai, belum dikonfirmasi · 1 hari lalu" },
      { grade: "D", title: "Foto banjir lama disebar ulang sebagai kejadian baru", meta: "Dibantah 3 sumber · 1 hari lalu", place: "DKI Jakarta" },
    ],
    solutions: [
      { title: "Cek sebelum sebar", body: "Tanya ANKARA atau cari sumber kedua sebelum meneruskan pesan berantai.", who: "Warga" },
      { title: "Laporkan lewat Suara", body: "Laporan warga dengan foto dan lokasi diverifikasi moderator sebelum tampil.", who: "Warga" },
      { title: "Forum warga-perusahaan", body: "Pertemuan rutin dengan notulen terbuka mencegah konflik lahan membesar.", who: "Pemerintah daerah" },
    ],
    learn: [
      { title: "Label A–D di ANKARA", body: "A terverifikasi banyak sumber, B cukup kuat, C belum dikonfirmasi, D sudah dibantah." },
      { title: "Ciri hoaks", body: "Judul memancing emosi, tanpa tanggal dan tempat, minta segera disebar, dan sumbernya 'katanya'." },
    ],
    good: ["Lebih dari 75% isu terverifikasi A–B", "Hoaks dibantah dalam 24 jam", "Konflik selesai lewat musyawarah"],
    bad: ["Lebih dari 30% isu berlabel C/D", "Hoaks yang sama beredar ulang", "Konflik berujung kekerasan"],
    dataNeeded: ["Isu sosial per provinsi + label A–D (tim kurasi)", "Konflik agraria aktif (KPA)", "Daftar PSN yang memicu protes"],
  },
];

export const aspect = (k: string) => ASPECTS.find(a => a.key === k);

/** Nilai 15–84 yang tetap untuk satu provinsi & aspek (data contoh). Makin tinggi makin buruk. */
export function pressure(slug: string, k: Aspect) {
  let h = 0;
  for (const c of slug + k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const hit = ASPECTS.find(a => a.key === k)!.events.some(([p]) => p === slug);
  return hit ? 70 + (h % 15) : 15 + (h % 70);
}
export const level = (v: number) => Math.min(4, Math.floor(v / 20));
/** Skor kesehatan 0–100 (makin tinggi makin sehat). */
export const health = (slug: string, k: Aspect) => liveOf(slug, k)?.v ?? 100 - pressure(slug, k);
export const overall = Math.round(ASPECTS.reduce((s, a) => s + a.score, 0) / ASPECTS.length);
export const statusOf = (score: number) => level(100 - score);

/* ───────── Satwa khas 38 provinsi ───────── */
export type Kind = "mamalia" | "primata" | "burung" | "reptil" | "air";
export type Animal = {
  id: string; province: string; name: string; latin: string; iucn: string; kind: Kind;
  /** Gambar wayang yang sudah ada di /aset/satwa. Yang lain memakai siluet sementara. */
  art?: "badak" | "harimau" | "orangutan" | "komodo" | "cendrawasih";
  habitat: string; threat: string;
};
const A = (province: string, id: string, name: string, latin: string, iucn: string, kind: Kind, habitat: string, threat: string, art?: Animal["art"]): Animal =>
  ({ id, province, name, latin, iucn, kind, habitat, threat, art });

/** Daftar awal satwa khas per provinsi. PERLU DIVERIFIKASI tim data (status IUCN, populasi, sumber, gambar). */
export const ANIMALS: Animal[] = [
  A("aceh", "gajah-sumatra", "Gajah Sumatra", "Elephas maximus sumatranus", "CR", "mamalia", "Hutan Leuser & dataran rendah Aceh", "Habitat terpotong kebun, konflik dengan warga"),
  A("sumatera-utara", "orangutan-tapanuli", "Orangutan Tapanuli", "Pongo tapanuliensis", "CR", "primata", "Ekosistem Batang Toru", "Populasi sangat kecil, proyek di habitat"),
  A("sumatera-barat", "kuau-raja", "Kuau Raja", "Argusianus argus", "VU", "burung", "Hutan pegunungan Bukit Barisan", "Perburuan & hilangnya hutan"),
  A("riau", "serindit-melayu", "Serindit Melayu", "Loriculus galgulus", "LC", "burung", "Hutan dan kebun Riau", "Perdagangan burung"),
  A("kepulauan-riau", "penyu-sisik", "Penyu Sisik", "Eretmochelys imbricata", "CR", "air", "Pantai & terumbu Kepulauan Riau", "Perburuan telur & cangkang"),
  A("jambi", "harimau-sumatra", "Harimau Sumatra", "Panthera tigris sondaica", "CR", "mamalia", "TN Kerinci Seblat & Bukit Tigapuluh", "Perburuan, konflik di kebun", "harimau"),
  A("sumatera-selatan", "ikan-belida", "Ikan Belida", "Chitala lopis", "perlu cek", "air", "Sungai Musi & rawa", "Penangkapan berlebih, sungai tercemar"),
  A("bengkulu", "beruang-madu", "Beruang Madu", "Helarctos malayanus", "VU", "mamalia", "Hutan dataran rendah Bengkulu", "Hilangnya hutan, diburu untuk empedu"),
  A("lampung", "badak-sumatra", "Badak Sumatra", "Dicerorhinus sumatrensis", "CR", "mamalia", "TN Way Kambas", "Populasi sangat kecil & tersebar"),
  A("kepulauan-bangka-belitung", "mentilin", "Mentilin", "Cephalopachus bancanus", "VU", "primata", "Hutan Bangka & Belitung", "Tambang timah & perdagangan"),
  A("dki-jakarta", "elang-bondol", "Elang Bondol", "Haliastur indus", "LC", "burung", "Pesisir & Kepulauan Seribu", "Hilangnya mangrove"),
  A("banten", "badak-jawa", "Badak Jawa", "Rhinoceros sondaicus", "CR", "mamalia", "TN Ujung Kulon", "Hanya satu populasi, rawan bencana & penyakit", "badak"),
  A("jawa-barat", "macan-tutul-jawa", "Macan Tutul Jawa", "Panthera pardus melas", "EN", "mamalia", "Hutan pegunungan Jawa Barat", "Habitat terpecah, konflik ternak"),
  A("jawa-tengah", "owa-jawa", "Owa Jawa", "Hylobates moloch", "EN", "primata", "Hutan Pegunungan Dieng & Slamet", "Perdagangan anak owa"),
  A("di-yogyakarta", "perkutut", "Perkutut", "Geopelia striata", "LC", "burung", "Kebun & pekarangan", "Penangkapan dari alam"),
  A("jawa-timur", "elang-jawa", "Elang Jawa", "Nisaetus bartelsi", "EN", "burung", "Hutan pegunungan Jawa Timur", "Perdagangan & hilangnya hutan"),
  A("bali", "jalak-bali", "Jalak Bali", "Leucopsar rothschildi", "CR", "burung", "TN Bali Barat", "Perburuan untuk peliharaan"),
  A("nusa-tenggara-barat", "rusa-timor", "Rusa Timor", "Rusa timorensis", "VU", "mamalia", "Savana Sumbawa", "Perburuan daging"),
  A("nusa-tenggara-timur", "komodo", "Komodo", "Varanus komodoensis", "EN", "reptil", "TN Komodo & Flores barat", "Naiknya muka laut, wisata berlebih", "komodo"),
  A("kalimantan-barat", "enggang-gading", "Enggang Gading", "Rhinoplax vigil", "CR", "burung", "Hutan Kapuas Hulu", "Perburuan paruh"),
  A("kalimantan-tengah", "orangutan-kalimantan", "Orangutan Kalimantan", "Pongo pygmaeus", "CR", "primata", "Hutan gambut Kalimantan Tengah", "Kebakaran gambut & kebun", "orangutan"),
  A("kalimantan-selatan", "bekantan", "Bekantan", "Nasalis larvatus", "EN", "primata", "Hutan bakau & tepi sungai Barito", "Hilangnya mangrove"),
  A("kalimantan-timur", "pesut-mahakam", "Pesut Mahakam", "Orcaella brevirostris", "EN", "air", "Sungai Mahakam", "Lalu lintas kapal batu bara, jaring"),
  A("kalimantan-utara", "gajah-kalimantan", "Gajah Kalimantan", "Elephas maximus borneensis", "EN", "mamalia", "Hutan Nunukan", "Populasi kecil, kebun"),
  A("sulawesi-utara", "yaki", "Yaki", "Macaca nigra", "CR", "primata", "Hutan Tangkoko", "Diburu untuk daging"),
  A("gorontalo", "babirusa", "Babirusa", "Babyrousa celebensis", "VU", "mamalia", "Hutan Nantu", "Perburuan & tambang"),
  A("sulawesi-tengah", "maleo", "Maleo", "Macrocephalon maleo", "CR", "burung", "Pantai & hutan Sulawesi Tengah", "Pengambilan telur"),
  A("sulawesi-barat", "kuskus-beruang", "Kuskus Beruang", "Ailurops ursinus", "VU", "mamalia", "Hutan Sulawesi Barat", "Perburuan & hilangnya hutan"),
  A("sulawesi-selatan", "julang-sulawesi", "Julang Sulawesi", "Rhyticeros cassidix", "VU", "burung", "Hutan Bantimurung", "Hilangnya pohon sarang"),
  A("sulawesi-tenggara", "anoa", "Anoa", "Bubalus depressicornis", "EN", "mamalia", "Hutan Rawa Aopa", "Perburuan daging & tanduk"),
  A("maluku", "kakatua-maluku", "Kakatua Maluku", "Cacatua moluccensis", "VU", "burung", "Hutan Seram", "Perdagangan burung"),
  A("maluku-utara", "bidadari-halmahera", "Bidadari Halmahera", "Semioptera wallacii", "LC", "burung", "Hutan Halmahera", "Tambang nikel di habitat"),
  A("papua-barat", "cendrawasih-botak", "Cendrawasih Botak", "Cicinnurus respublica", "NT", "burung", "Pulau Waigeo & Batanta", "Hilangnya hutan dataran rendah"),
  A("papua-barat-daya", "hiu-berjalan", "Hiu Berjalan Raja Ampat", "Hemiscyllium freycineti", "NT", "air", "Terumbu Raja Ampat", "Perdagangan ikan hias"),
  A("papua", "cendrawasih-kuning-besar", "Cendrawasih Kuning Besar", "Paradisaea apoda", "LC", "burung", "Hutan hujan Papua", "Perburuan bulu", "cendrawasih"),
  A("papua-tengah", "kanguru-pohon", "Kanguru Pohon", "Dendrolagus sp.", "perlu cek", "mamalia", "Hutan pegunungan Papua Tengah", "Perburuan, tambang"),
  A("papua-pegunungan", "kasuari", "Kasuari", "Casuarius sp.", "perlu cek", "burung", "Hutan Pegunungan Tengah", "Perburuan"),
  A("papua-selatan", "walabi-lincah", "Walabi Lincah", "Notamacropus agilis", "LC", "mamalia", "Savana TN Wasur", "Kebakaran savana, pembukaan lahan"),
];
export const animalOf = (province: string) => ANIMALS.find(a => a.province === province);
export const animalById = (id: string) => ANIMALS.find(a => a.id === id);
export const IUCN: Record<string, string> = {
  LC: "Risiko rendah (LC)", NT: "Hampir terancam (NT)", VU: "Rentan (VU)", EN: "Genting (EN)", CR: "Kritis (CR)", "perlu cek": "Status perlu dicek",
};
export const IUCN_LEVEL: Record<string, number> = { LC: 0, NT: 1, VU: 2, EN: 3, CR: 4, "perlu cek": 2 };

/* ───────── Sorotan beranda ───────── */
export const HIGHLIGHTS: { grade: Grade; aspect: Aspect; title: string; meta: string }[] = [
  { grade: "A", aspect: "hutan", title: "Titik panas melonjak di gambut Kalimantan Tengah", meta: "NASA FIRMS + 2 media · 2 jam lalu" },
  { grade: "B", aspect: "ekonomi", title: "Rupiah melemah, apa dampaknya ke harga di desa?", meta: "Cek klaim ANKARA · 5 jam lalu" },
  { grade: "A", aspect: "cuaca", title: "Udara Jakarta tidak sehat tiga hari berturut-turut", meta: "ISPU KLHK + media nasional · 8 jam lalu" },
  { grade: "B", aspect: "satwa", title: "Orangutan dievakuasi dari kebun warga di Kotawaringin", meta: "BKSDA + media lokal · 1 hari lalu" },
  { grade: "A", aspect: "air", title: "Mikroplastik ditemukan di pesisir Makassar", meta: "Riset universitas + KKP · 2 hari lalu" },
  { grade: "B", aspect: "sosial", title: "Bantuan pascagempa NTT mulai tiba di desa terpencil", meta: "BNPB + media lokal · 2 hari lalu" },
];
export const TICKER = ["Berita terverifikasi", "412 titik panas di Kalteng", "Udara Jakarta tidak sehat", "Cek klaim: dolar & desa", "Laporan warga diverifikasi moderator", "Bijak membaca, bijak membagikan"];
