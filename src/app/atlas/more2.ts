/**
 * DATA CONTOH untuk 06 Penghargaan, 07 Suara Nusantara, 08 Profil satwa (detail), 19 Moderasi, 20 Transparansi,
 * dan isi bawaan kaki halaman (Tersedia di, Ikuti ANKARA, Kata mereka). Admin bisa mengganti isi kaki halaman
 * lewat /admin/konten (tabel Supabase public.site_content). Teks berkurung siku = menunggu data tim.
 */
import type { Grade } from "./data";

/* ───────── 08 · Profil satwa: rincian lima satwa yang sudah lengkap di desain ───────── */
export type AnimalDetail = { intro: string; statusNote: string; attrs: [string, string][]; fact: string; threats: string[]; help: string };
export const ANIMAL_DETAIL: Record<string, AnimalDetail> = {
  "badak-jawa": {
    intro: "Badak bercula satu yang pemalu, hidup di hutan dataran rendah dan rawa Ujung Kulon. Jejaknya lebih sering ditemukan lewat kamera jebak daripada mata manusia.",
    statusNote: "Hanya tersisa satu populasi liar di dunia, sehingga satu bencana bisa memusnahkan seluruh spesies.",
    attrs: [["Populasi", "± 80 individu [cek data]"], ["Berat", "900–2.300 kg"], ["Panjang tubuh", "± 3–3,2 m"], ["Cula", "satu, hingga ± 25 cm"]],
    fact: "Badak Jawa sering berendam di kubangan untuk menjaga suhu tubuh dan melindungi kulit dari serangga.",
    threats: ["Populasi tunggal rentan tsunami, gunung api, dan wabah penyakit", "Perburuan untuk diambil culanya", "Tanaman invasif langkap yang mengurangi pakan"],
    help: "Dukung patroli dan kamera jebak, jangan membeli produk dari cula, dan sebarkan informasi yang terverifikasi.",
  },
  "harimau-sumatra": {
    intro: "Pemburu senyap hutan Sumatra dengan belang yang rapat. Wilayah jelajahnya terus menyempit oleh kebun dan jalan.",
    statusNote: "Harimau terakhir yang tersisa di Indonesia setelah harimau Bali dan Jawa dinyatakan punah.",
    attrs: [["Populasi", "± 400–600 individu [cek data]"], ["Berat jantan", "± 100–140 kg"], ["Panjang tubuh", "± 2,2–2,5 m"], ["Aktif", "senja dan malam hari"]],
    fact: "Termasuk harimau berukuran paling kecil yang masih hidup, sehingga lincah bergerak di hutan rapat.",
    threats: ["Hutan berubah menjadi kebun dan tambang", "Jerat dan perburuan untuk kulit dan bagian tubuh", "Konflik dengan warga dan ternak di tepi hutan"],
    help: "Laporkan jerat atau perdagangan bagian tubuh harimau, dan dukung kebun yang tidak membuka hutan.",
  },
  "orangutan-kalimantan": {
    intro: "Kera besar berbulu jingga yang hampir seluruh hidupnya di atas pohon. Disebut penjaga hutan karena menyebarkan biji buah.",
    statusNote: "Populasinya menurun tajam dalam beberapa dekade terakhir akibat hilangnya hutan dan kebakaran.",
    attrs: [["Populasi", "± 100.000 individu [cek data]"], ["Berat jantan", "± 50–90 kg"], ["Rentang lengan", "hingga ± 2 m"], ["Jarak kelahiran", "± 6–8 tahun"]],
    fact: "Orangutan membuat sarang baru dari ranting dan daun hampir setiap malam.",
    threats: ["Kebakaran hutan dan lahan gambut", "Pembukaan hutan untuk perkebunan", "Perdagangan anakan sebagai hewan peliharaan"],
    help: "Dukung restorasi gambut, tolak memelihara satwa liar, dan laporkan titik api.",
  },
  "komodo": {
    intro: "Kadal terbesar di dunia, penguasa padang savana dan pesisir Komodo, Rinca, dan Flores.",
    statusNote: "Hanya hidup di beberapa pulau, sehingga sangat rentan terhadap perubahan iklim dan naiknya muka laut.",
    attrs: [["Populasi", "± 3.000 individu [cek data]"], ["Panjang", "hingga ± 3 m"], ["Berat", "± 70 kg, bisa lebih"], ["Umur", "hingga ± 30 tahun"]],
    fact: "Air liur komodo mengandung bisa yang menghambat pembekuan darah mangsanya.",
    threats: ["Naiknya muka laut yang menggerus habitat pesisir", "Berkurangnya mangsa seperti rusa", "Tekanan pembangunan dan wisata yang tidak terkendali"],
    help: "Pilih wisata yang menaati aturan taman nasional dan dukung perlindungan mangsa alami komodo.",
  },
  "cendrawasih-kuning-besar": {
    intro: "Burung surga dari timur Nusantara, terkenal dengan bulu dan tarian jantan yang memukau.",
    statusNote: "Semua jenis cendrawasih dilindungi undang-undang Indonesia. Status IUCN berbeda untuk tiap jenis.",
    attrs: [["Jumlah jenis", "puluhan jenis di Papua dan Maluku"], ["Panjang", "± 30–45 cm (tanpa ekor hias)"], ["Pakan", "buah dan serangga"], ["Musim kawin", "tarian di dahan khusus"]],
    fact: "Jantan membersihkan dahan pertunjukan sebelum menari untuk memikat betina.",
    threats: ["Perburuan untuk bulu dan hiasan", "Perdagangan ilegal satwa hidup", "Hilangnya hutan hujan"],
    help: "Jangan membeli hiasan dari bulu atau tubuh cendrawasih, dan laporkan penjualannya.",
  },
};

/* ───────── 20 · Transparansi ───────── */
export const LOG_ROWS: [when: string, decision: string, title: string, meta: string, reason: string, who: string, run: string][] = [
  ["Hari ini 09.42", "Disetujui", "Kebakaran lahan gambut di Pulang Pisau meluas, sekitar 300 ha terdampak", "Kalteng · Hutan & Gambut · label A", "Rilis BPBD + 2 media + 23 titik panas cocok.", "Moderator #2", "run_8f2c"],
  ["Hari ini 09.40", "Ditolak", "Video bandara Tjilik Riwut \"tutup total\" karena asap", "Kalteng · Isu Sosial · label D", "Dibantah situs cek fakta, ditampilkan sebagai klarifikasi hoaks.", "Moderator #2", "run_8f2c"],
  ["Hari ini 09.38", "Aksi keluar", "Laporan ringkas ke Dinas LH Kalteng", "Kalteng · send_report", "Disetujui setelah isi diperiksa; 2 entri A terlampir.", "Moderator #2", "run_8f2c"],
  ["Kemarin 16.05", "Label diubah", "Banjir rob merendam permukiman di Jakarta Utara", "DKI · Air & Laut · B → A", "Ada data pasang BMKG yang menguatkan.", "Moderator #1", "run_7a10"],
  ["Kemarin 15.51", "Disetujui", "PM2.5 Jakarta Pusat 71 µg/m³ pagi hari", "DKI · Udara · label A", "Data stasiun terukur.", "Moderator #1", "run_7a10"],
  ["Kemarin 11.20", "Ditolak", "Klaim limbah pabrik membuat Citarum berwarna merah", "Jabar · Air & Laut · label C", "Sumber tidak cukup, menunggu hasil uji lab Dinas LH.", "Moderator #3", "run_6d44"],
  ["2 hari lalu", "Disetujui", "Badak Jawa baru terekam kamera jebak di Ujung Kulon", "Banten · Satwa · label B", "Satu sumber resmi, belum ada data populasi terbaru.", "Moderator #3", "run_5c02"],
  ["2 hari lalu", "Label diubah", "Harga beras di Palangka Raya naik 12% sepekan", "Kalteng · Ekonomi · A → B", "Data pasar baru dari satu kota.", "Moderator #2", "run_5b91"],
];
export const DECISION_COLOR: Record<string, string> = { "Disetujui": "#A8D8B9", "Ditolak": "#F4B6C2", "Label diubah": "#F3D27A", "Aksi keluar": "#CDB8EB" };
export const CALC: [string, number | null, number][] = [["Udara", 52, .2], ["Hutan & Gambut", 46, .3], ["Air & Laut", 58, .15], ["Satwa", 49, .15], ["Isu Sosial", 61, .2], ["Ekonomi", null, 0]];

/* ───────── 19 · Moderasi (demo alur agen + persetujuan manusia) ───────── */
export const AGENT_STEPS: [kind: "plan" | "tool" | "stop", call: string, result: string, ms: string][] = [
  ["plan", "plan({ tugas, wilayah: \"kalimantan-tengah\", rentang: \"7d\" })", "Rencana 5 sub-tugas disusun dan ditampilkan ke moderator", "0,8 s"],
  ["tool", "get_hotspots({ region: \"kalimantan-tengah\", days: 7 })", "128 titik panas VIIRS, 41 di lahan gambut, terbanyak di Pulang Pisau", "1,2 s"],
  ["tool", "get_air_quality({ region: \"kalimantan-tengah\" })", "PM2.5 rata-rata 58 µg/m³ di Palangka Raya, 4 hari tidak sehat", "0,9 s"],
  ["tool", "search_news({ q: \"kebakaran gambut Kalteng\", since: \"7d\" })", "14 kandidat berita dari 9 domain, 3 klaim utama diambil", "1,6 s"],
  ["tool", "cross_check_sources({ claim: \"kebakaran Pulang Pisau meluas ±300 ha\" })", "2 media menguatkan, 1 rilis BPBD, cocok dengan 23 titik panas", "2,1 s"],
  ["tool", "cross_check_sources({ claim: \"5 sekolah di Palangka Raya libur karena asap\" })", "1 media lokal, belum ada konfirmasi dinas pendidikan", "1,8 s"],
  ["tool", "cross_check_sources({ claim: \"video bandara Tjilik Riwut tutup total\" })", "Dibantah situs cek fakta: video lama", "1,4 s"],
  ["tool", "classify_credibility(× 4 draf)", "Rubrik: A × 2, C × 1, D × 1 · alasan ditulis per draf", "2,6 s"],
  ["tool", "draft_entry(× 4) → status: pending", "4 draf tersimpan, belum terlihat publik", "0,4 s"],
  ["stop", "request_approval({ entries: 4, report: 1 })", "Agen berhenti. Menunggu keputusan moderator.", "0,1 s"],
];
export const AGENT_PLAN: [string, number, number][] = [["Kumpulkan data terukur: titik panas & kualitas udara", 1, 3], ["Cari berita 7 hari terakhir", 3, 4], ["Cek silang tiap klaim ke sumber lain & cek fakta", 4, 7], ["Nilai kredibilitas & tulis alasan", 7, 8], ["Simpan draf, minta persetujuan, lalu berhenti", 8, 10]];
export type Draft = { id: string; label: Grade; aspect: string; key: string; hit: number; where: string; conf: string; title: string; summary: string; why: string[]; src: [string, string][] };
export const DRAFTS: Draft[] = [
  { id: "e1", label: "A", aspect: "Hutan & Gambut", key: "hutan", hit: 7, where: "Pulang Pisau, Kalteng", conf: "0,91", title: "Kebakaran lahan gambut di Pulang Pisau meluas, sekitar 300 ha terdampak", summary: "BPBD melaporkan perluasan area terbakar dalam tiga hari terakhir. Dua media nasional memberitakan hal serupa dan lokasi cocok dengan klaster titik panas satelit.", why: ["Rilis resmi BPBD", "2 media independen menguatkan", "Cocok dengan 23 titik panas FIRMS"], src: [["resmi", "BPBD Kalteng · rilis [contoh]"], ["menguatkan", "Media nasional A [contoh]"], ["menguatkan", "Media nasional B [contoh]"]] },
  { id: "e2", label: "A", aspect: "Udara", key: "udara", hit: 8, where: "Palangka Raya", conf: "0,95", title: "PM2.5 Palangka Raya rata-rata 58 µg/m³, empat hari berturut-turut tidak sehat", summary: "Data stasiun pemantau menunjukkan konsentrasi PM2.5 jauh di atas baku mutu harian. Ini data terukur, bukan klaim berita.", why: ["Data stasiun pemantau (terukur)", "Konsisten 4 hari"], src: [["data", "Stasiun kualitas udara Palangka Raya [contoh]"], ["pendukung", "BMKG · arah angin & asap [contoh]"]] },
  { id: "e3", label: "C", aspect: "Isu Sosial", key: "sosial", hit: 0, where: "Palangka Raya", conf: "0,48", title: "Asap disebut membuat 5 sekolah di Palangka Raya meliburkan siswa", summary: "Hanya satu media lokal yang memberitakan. Dinas pendidikan belum memberi pernyataan.", why: ["Baru 1 sumber", "Belum ada konfirmasi resmi"], src: [["pendukung", "Media lokal C [contoh]"]] },
  { id: "e4", label: "D", aspect: "Isu Sosial", key: "sosial", hit: 0, where: "Palangka Raya", conf: "0,12", title: "Video bandara Tjilik Riwut \"tutup total\" karena asap beredar di media sosial", summary: "Situs cek fakta menyatakan video tersebut rekaman lama. Disarankan tampil sebagai klarifikasi hoaks.", why: ["Dibantah situs cek fakta", "Rekaman lama", "Sumber awal akun anonim"], src: [["membantah", "Situs cek fakta [contoh]"], ["asal klaim", "Unggahan publik anonim"]] },
];
export const BASE_INDEX: Record<string, number | null> = { udara: 52, hutan: 46, air: 58, satwa: 49, sosial: 61, ekonomi: null };
export const WEIGHTS: Record<string, number> = { udara: .2, hutan: .3, air: .15, satwa: .15, sosial: .2, ekonomi: 0 };
export const REJECT_REASONS = ["Sumber tidak cukup", "Lokasi/waktu salah", "Duplikat entri lain", "Isu sensitif, tunggu konfirmasi"];

/* ───────── 06 · Penghargaan ───────── */
export const BOARDS = [
  { name: "Papan Wira Darma", gloss: "Papan Pahlawan Kebajikan", meaning: "Wira berarti pahlawan atau pemberani, darma berarti kebajikan dan kewajiban luhur. Papan utama untuk semua yang berbuat baik bagi Nusantara.", scope: "Umum · gabungan semua cara berkontribusi", unit: "poin" },
  { name: "Prasasti Danapati", gloss: "Prasasti Para Dermawan", meaning: "Prasasti adalah batu bertulis penanda jasa. Dana berarti pemberian, pati berarti yang utama. Untuk para pemberi donasi langsung.", scope: "Donasi uang · mitra resmi", unit: "rupiah" },
  { name: "Jejak Satria Pinilih", gloss: "Jejak Para Kesatria Terpilih", meaning: "Satria berarti kesatria, pinilih berarti terpilih. Jejak mereka yang menyumbang waktu lewat iklan UMKM.", scope: "Ad-for-Impact · iklan UMKM ditonton", unit: "tayangan" },
  { name: "Bale Pamong Nusantara", gloss: "Balai Para Pelindung Nusantara", meaning: "Bale berarti balai tempat berkumpul, pamong berarti pengasuh dan pelindung. Untuk relawan, pelapor, dan penulis.", scope: "Laporan terverifikasi, artikel, aksi relawan", unit: "poin" },
];
export const BOARD_NAMES = ["Rajawali Kalteng", "Anonim · Dermawan #0193", "Laskar Citarum", "Si Penanam Bakau", "Anonim · Dermawan #2207", "Kirana Sekar", "Bujang Gambut", "Anonim · Dermawan #0880", "Ranger Ujung Kulon", "Mbok Sri Tani"];
export const BOARD_BASE = [98400, 87150, 80320, 61200, 55900, 49800, 41250, 38600, 30120, 27450];
export const TIERS = ["Wira Utama", "Wira Madya", "Wira Muda", "Satria", "Satria", "Satria", "Pamong", "Pamong", "Pamong", "Pamong"];
export const MIX = ["iklan · donasi · laporan", "donasi", "laporan · artikel", "iklan · relawan", "donasi · iklan", "artikel · iklan", "laporan", "donasi", "relawan · laporan", "iklan"];

/* ───────── 07 · Suara Nusantara ───────── */
export const VOICE_BADGES: [string, string, string][] = [
  ["Terverifikasi", "#8CC0DE", "Identitas sudah dicek tim ANKARA. Nama asli boleh tetap disembunyikan di depan publik."],
  ["Penulis Terpercaya", "#F1D27A", "Rekam jejak tulisan dengan sumber berlabel A–B dan jarang dikoreksi."],
  ["Penyuara", "#A8D8B9", "Aktif menyuarakan isu dan membagikan laporan lapangan."],
  ["Anonim", "#D9D4C8", "Tanpa identitas. Tulisan tayang berlabel opini dan wajib ditinjau moderator."],
  ["Perlu dicek", "#EE9A4D", "Ada laporan pembaca atau sumber yang dibantah. Baca dengan hati-hati."],
];
export const VOICE_FEED: [Grade, string, string, string, string, number, number, string][][] = [
  [["B", "Artikel", "Kanal gambut eks-PLG: kenapa api terus kembali tiap kemarau", "Catatan lapangan dari Pulang Pisau tentang sekat kanal yang rusak dan peran warga menjaga lahan basah.", "2 hari lalu", 34, 210, "3 sumber terlampir"],
   ["A", "Artikel", "Membaca data hotspot NASA FIRMS untuk pemula", "Panduan singkat membedakan titik panas dari kebakaran nyata, lengkap dengan contoh Kalteng.", "1 minggu lalu", 21, 388, "5 sumber terlampir"]],
  [["C", "Diskusi", "Ada yang tahu kenapa sungai di hilir Citarum berubah warna minggu ini?", "Saya lihat dari jembatan pagi tadi, warnanya kemerahan. Ada data resmi?", "5 jam lalu", 18, 42, "belum ada sumber"],
   ["B", "Diskusi", "Usul: patroli warga untuk pantau titik api di musim kemarau", "Bagaimana kalau tiap desa punya jadwal ronda api yang dilaporkan lewat ANKARA?", "3 hari lalu", 27, 96, "1 sumber"]],
  [["A", "Kontribusi", "Laporan asap di Jalan Trans Kalimantan disetujui", "Laporan foto dan lokasi dicocokkan dengan data satelit, masuk indeks Hutan & Gambut.", "4 hari lalu", 0, 57, "terverifikasi moderator"],
   ["B", "Kontribusi", "Menonton 120 iklan UMKM untuk restorasi gambut", "Setara Rp60.000 untuk program sekat kanal Kalteng.", "minggu ini", 0, 12, "tercatat di Ledger"]],
];

/* ───────── Kaki halaman: bawaan bila Supabase belum berisi ───────── */
export type SiteItem = { id?: number; kind: "platform" | "social" | "testimonial"; title: string; subtitle?: string | null; url?: string | null; icon?: string | null; sort?: number; visible?: boolean };
export const SITE_DEFAULT: SiteItem[] = [
  { kind: "platform", title: "Web", subtitle: "ankara-nusantara.vercel.app", url: "https://ankara-nusantara.vercel.app", icon: "web" },
  { kind: "platform", title: "Pasang aplikasi", subtitle: "PWA, tanpa toko aplikasi", icon: "pwa" },
  { kind: "platform", title: "Android", subtitle: "segera", icon: "android" },
  { kind: "platform", title: "iOS", subtitle: "segera", icon: "ios" },
  { kind: "social", title: "Instagram", subtitle: "@ankara.nusantara · akun menyusul", icon: "instagram" },
  { kind: "social", title: "TikTok", subtitle: "akun menyusul", icon: "tiktok" },
  { kind: "social", title: "X", subtitle: "akun menyusul", icon: "x" },
  { kind: "social", title: "YouTube", subtitle: "akun menyusul", icon: "youtube" },
  { kind: "social", title: "GitHub", subtitle: "Wirafada/ankara", url: "https://github.com/Wirafada/ankara", icon: "github" },
];
export const SOCIAL_ICON: Record<string, string> = {
  instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.5 6.5h.01",
  tiktok: "M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.6 2.6 2.4 4.4 5 5",
  x: "M4 4l16 16M20 4L4 20",
  youtube: "M3 8.5A3.5 3.5 0 0 1 6.5 5h11A3.5 3.5 0 0 1 21 8.5v7a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 15.5zM10 9l5 3-5 3z",
  linkedin: "M4 9v11M4 4.5v.01M9 20v-6.5a3 3 0 0 1 6 0V20M9 10v10",
  github: "M8 6l-6 6 6 6M16 6l6 6-6 6",
  email: "M3 6h18v12H3zM3 6l9 7 9-7",
  facebook: "M15 3h-2a4 4 0 0 0-4 4v3H6v4h3v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z",
  web: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18",
  pwa: "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.01",
  android: "M6 9h12v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM8 9a4 4 0 0 1 8 0M9 6 7.5 4M15 6l1.5-2",
  ios: "M12 7c-2-1.5-6-1-6 4 0 4 3 9 5 8 .6-.3 1.4-.3 2 0 2 1 5-4 5-8 0-5-4-5.5-6-4zM12 7c0-2 1-3.5 3-4",
};
