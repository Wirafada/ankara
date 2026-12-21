/**
 * Semua hal yang khas proyek ada di file ini. Untuk tim lain: salin folder portal/,
 * ganti isi file ini, lalu deploy sebagai proyek Vercel terpisah (Root Directory = portal).
 */

export type Field = { name: string; in: "query" | "body" | "header"; type: string; required?: boolean; note: string };
export type Response = { code: number; meaning: string; example?: unknown };
export type Endpoint = {
  id: string;
  group: string;
  method: "GET" | "POST";
  path: string;
  title: string;
  summary: string;
  auth: "publik" | "staf (Bearer token Supabase)";
  status: "aktif" | "butuh env" | "belum tersedia";
  fields: Field[];
  sampleBody?: unknown;
  responses: Response[];
  why: string;
};

export const project = {
  name: "ANKARA",
  longName: "Angka Kesehatan Nusantara",
  team: "Money Lovers · Tech League 2026",
  version: "v1.0.0",
  accent: "#7FB8E8",
  links: [
    { label: "Aplikasi ANKARA", href: "https://ankara-nusantara.vercel.app", note: "Produk yang dinilai juri" },
    { label: "Repo GitHub", href: "https://github.com/Wirafada/ankara", note: "Kode aplikasi + portal ini (folder portal/)" },
    { label: "Hub Proyek (Notion)", href: "https://app.notion.com/p/435f6a6df475813581aac7f2c22dd39e", note: "Pintu masuk tim" },
    { label: "Daftar Fitur", href: "https://app.notion.com/p/43cf6a6df47581e6a1bfc738a9a0446d", note: "Spesifikasi per fitur" },
    { label: "Data Science Hub", href: "https://app.notion.com/p/43cf6a6df47581959279c058724b348d", note: "Panduan data, kriteria screenshot, prompt" },
    { label: "Drive 03 Database", href: "https://drive.google.com/drive/folders/1xf3XACYO1QUwzLOgvpA7TC3OcjxNVH8M", note: "File mentah per anggota" },
    { label: "Figma", href: "https://www.figma.com/design/PH7A05t7hYFM8O8LXMfzgM", note: "Desain & aset" },
    { label: "Proposal", href: "https://docs.google.com/document/d/1LjfmO7qqFrasQfWuSFbCtC3JlknKGUUgItiAwZFJKAk/edit", note: "Google Doc" },
  ],
};

/** Anggota tim: id halaman di database Profil Anggota (untuk relasi Kontributor) dan folder Drive milik masing-masing. */
export const members = [
  { name: "Wira", notion: "432f6a6df475813c9d6feac6c030a143", drive: "1FtpVi_C_avo-NuCeaaZMQ-7W4XvyHrGf" },
  { name: "Fikri", notion: "432f6a6df475800aaeaee63beb94e3d7", drive: "14jjv9MuRNdJ06X72RVWNZnR2DaLRE9U6" },
  { name: "Riyan", notion: "432f6a6df475819381cbe7bc7cbb2333", drive: "1WYZ5BxWvTpT_Pc2RzT-Ln0szwd1iq5Er" },
  { name: "Fadil", notion: "432f6a6df47580e7be38edf3c4b8438f", drive: "1eedpthVHrw2ny7B3Sr-pRQyVow7S8rfW" },
] as const;

export const notion = {
  /** collection:// id database Katalog Data ANKARA */
  katalog: "43cf6a6d-f475-81f5-a629-000b8716853c",
  katalogUrl: "https://app.notion.com/p/43cf6a6df4758194b53ad628ffd21cdc",
};

export const drive = {
  root: "1xf3XACYO1QUwzLOgvpA7TC3OcjxNVH8M",
  ready: "1F8ONO-gpeTsI2VVbPEAdB2jUMojUvARN",
};

export const katalog = {
  jenis: ["Jurnal & laporan", "Data tabel", "Berita", "Media sosial", "Citra & peta"],
  provinsi: ["Papua", "Papua Barat", "Papua Selatan", "Papua Tengah", "Papua Pegunungan", "Papua Barat Daya", "Aceh",
    "Sumatera Utara", "Sumatera Barat", "Riau", "Sumatera Selatan", "Kalimantan Tengah", "DKI Jakarta", "Jawa Barat", "Nasional", "Lainnya"],
  aspek: ["Udara", "Hutan & gambut", "Air & laut", "Satwa", "Sosial", "Bencana", "Konflik & HAM"],
  label: ["A · Terverifikasi", "B · Dapat dipertanggungjawabkan", "C · Perlu verifikasi", "D · Tidak kredibel"],
};

const regionEnum = "\"Kalimantan Tengah\" | \"Jawa Barat\" | \"DKI Jakarta\"";

export const endpoints: Endpoint[] = [
  {
    id: "health", group: "Sistem", method: "GET", path: "/api/health", title: "Cek kesehatan API",
    summary: "Memastikan aplikasi hidup dan menampilkan integrasi mana yang sudah dikonfigurasi (hanya ya/tidak, tanpa nilai rahasia).",
    auth: "publik", status: "aktif", fields: [],
    responses: [{ code: 200, meaning: "Aplikasi sehat.", example: { status: "ok", integrations: { supabase: true, gemini: false, roles: false } } }],
    why: "Dipakai portal dan tim untuk tahu apakah env Vercel sudah lengkap sebelum demo.",
  },
  {
    id: "observasi", group: "Data publik", method: "GET", path: "/api/observasi", title: "Snapshot data lingkungan",
    summary: "IKU 38 provinsi, panel 3 wilayah (karhutla, air, penduduk) dan data pelepasliaran satwa, semuanya bersumber.",
    auth: "publik", status: "aktif", fields: [],
    responses: [{ code: 200, meaning: "Snapshot terbaru.", example: { version: 1, iku: "[…]", panel: "[…]", pelepasliaran: "[…]" } }],
    why: "Sumber angka untuk Panel data; tidak bergantung pada database supaya halaman baca tetap hidup.",
  },
  {
    id: "entries", group: "Data publik", method: "GET", path: "/api/entries", title: "Entri yang sudah disetujui",
    summary: "Daftar laporan kurasi yang sudah melewati persetujuan moderator. Draf dan versi ditolak tidak pernah muncul di sini.",
    auth: "publik", status: "butuh env", fields: [],
    responses: [
      { code: 200, meaning: "Daftar entri berstatus approved.", example: { entries: [{ region: "Kalimantan Tengah", version: 2, status: "approved" }] } },
      { code: 503, meaning: "Supabase belum dikonfigurasi atau tidak terjangkau.", example: { ok: false } },
    ],
    why: "Gerbang manusia: hanya yang disetujui yang tampil publik.",
  },
  {
    id: "ask", group: "Agen AI", method: "POST", path: "/api/agent/ask", title: "Tanya ANKARA",
    summary: "Mencari bukti di arsip 212 catatan bersumber, atau menjalankan pemeriksaan lokal untuk satu tugas pemantauan.",
    auth: "publik", status: "aktif",
    fields: [
      { name: "query", in: "body", type: "string (1–160)", note: "Pertanyaan bebas, mis. \"IKU Jakarta 2024\"." },
      { name: "region + period", in: "body", type: `${regionEnum} + "week" | "2024"`, note: "Alternatif dari query: tugas pemantauan terstruktur." },
    ],
    sampleBody: { query: "IKU Jakarta 2024" },
    responses: [
      { code: 200, meaning: "Hasil pencarian atau laporan pemeriksaan.", example: { result: { count: 1, items: ["…"] } } },
      { code: 400, meaning: "Body tidak sesuai skema.", example: { ok: false } },
    ],
    why: "Pertanyaan pembaca selalu dijawab dari bukti bersumber, bukan karangan model.",
  },
  {
    id: "curate", group: "Agen AI", method: "POST", path: "/api/agent/curate", title: "Jalankan agen kurator (editor)",
    summary: "Agen memanggil tool search_entries dan cross_check_sources lewat Gemini, lalu mengajukan draf berversi untuk ditinjau.",
    auth: "staf (Bearer token Supabase)", status: "butuh env",
    fields: [
      { name: "Authorization", in: "header", type: "Bearer <token>", required: true, note: "Token sesi Supabase akun editor." },
      { name: "region", in: "body", type: regionEnum, required: true, note: "Wilayah yang diperiksa." },
      { name: "period", in: "body", type: "\"week\" | \"2024\"", required: true, note: "Rentang data." },
      { name: "version", in: "body", type: "integer", required: true, note: "Versi saat ini (kontrol konflik)." },
      { name: "note", in: "body", type: "string (5–280)", required: true, note: "Catatan editor untuk moderator." },
    ],
    sampleBody: { region: "Kalimantan Tengah", period: "2024", version: 0, note: "Cek ulang luas karhutla 2024" },
    responses: [
      { code: 201, meaning: "Draf diajukan, menunggu moderator." },
      { code: 401, meaning: "Token tidak ada atau tidak valid." },
      { code: 403, meaning: "Akun bukan editor." },
      { code: 409, meaning: "Versi sudah berubah; muat ulang." },
      { code: 422, meaning: "Agen tidak menemukan bukti cukup." },
    ],
    why: "Syarat lomba: agen beraksi lewat tool calling dan berhenti di gerbang persetujuan manusia.",
  },
  {
    id: "approvals-get", group: "Agen AI", method: "GET", path: "/api/approvals", title: "Antrean & log keputusan",
    summary: "Draf terkini per wilayah dan 50 keputusan terakhir.", auth: "staf (Bearer token Supabase)", status: "butuh env",
    fields: [{ name: "Authorization", in: "header", type: "Bearer <token>", required: true, note: "Token editor atau moderator." }],
    responses: [{ code: 200, meaning: "Antrean dan log." }, { code: 401, meaning: "Belum masuk." }],
    why: "Sumber halaman Moderasi dan Transparansi.",
  },
  {
    id: "approvals-post", group: "Agen AI", method: "POST", path: "/api/approvals", title: "Setujui / tolak draf (moderator)",
    summary: "Moderator memutuskan satu versi draf. Penulis tidak bisa menyetujui draf sendiri.", auth: "staf (Bearer token Supabase)", status: "butuh env",
    fields: [
      { name: "Authorization", in: "header", type: "Bearer <token>", required: true, note: "Token moderator." },
      { name: "region", in: "body", type: regionEnum, required: true, note: "Wilayah." },
      { name: "version", in: "body", type: "integer ≥ 1", required: true, note: "Versi yang diputuskan." },
      { name: "action", in: "body", type: "\"approved\" | \"rejected\"", required: true, note: "Keputusan." },
      { name: "reason", in: "body", type: "string (5–280)", required: true, note: "Alasan, tercatat di log publik." },
      { name: "checked", in: "body", type: "true", required: true, note: "Konfirmasi bukti sudah diperiksa." },
    ],
    sampleBody: { region: "Kalimantan Tengah", version: 1, action: "approved", reason: "Angka cocok dengan SiPongi", checked: true },
    responses: [{ code: 200, meaning: "Keputusan tercatat." }, { code: 403, meaning: "Editor tidak boleh memutuskan." }, { code: 409, meaning: "Versi berubah." }],
    why: "Gerbang manusia sebelum entri masuk indeks publik.",
  },
  {
    id: "dana", group: "Transparansi dana", method: "GET", path: "/api/dana", title: "Laporan dana disetujui",
    summary: "Catatan pemasukan dan pengeluaran mitra yang sudah disetujui dua peninjau, beserta ringkasan per wilayah.",
    auth: "publik", status: "butuh env", fields: [],
    responses: [{ code: 200, meaning: "Baris dan ringkasan." }, { code: 503, meaning: "Database belum tersambung.", example: { rows: null } }],
    why: "Donasi hanya lewat mitra berizin; ANKARA menampilkan jejak penggunaannya.",
  },
  {
    id: "regions", group: "Belum tersedia", method: "GET", path: "/api/regions", title: "Daftar wilayah",
    summary: "Direncanakan: 38 provinsi dengan indeks per aspek.", auth: "publik", status: "belum tersedia", fields: [],
    responses: [{ code: 501, meaning: "Belum diimplementasikan.", example: { error: { code: "NOT_IMPLEMENTED" } } }],
    why: "Akan menggantikan snapshot statis setelah data sprint masuk Supabase.",
  },
  {
    id: "reports", group: "Belum tersedia", method: "POST", path: "/api/citizen-reports", title: "Laporan warga",
    summary: "Direncanakan: kirim tautan/screenshot unggahan publik + wilayah + waktu untuk dinilai agen.", auth: "publik", status: "belum tersedia", fields: [],
    responses: [{ code: 501, meaning: "Belum diimplementasikan." }],
    why: "Menampung informasi yang tidak dimuat media arus utama, tetap lewat moderasi.",
  },
];

export const guides = [
  {
    id: "mulai", title: "Mulai dari sini",
    body: [
      "Portal ini untuk tim, bukan untuk publik. Isinya: dokumentasi API ANKARA yang bisa dicoba langsung, formulir input data ke Katalog Notion, pelacak isi folder Drive, dan status integrasi.",
      "Anggota tim data: buka Input data, isi satu formulir untuk setiap bahan. Baris langsung masuk ke Katalog Data di Notion dengan status Baru.",
      "Developer: pilih endpoint di sidebar, baca kontraknya, lalu tekan Kirim di Live API Runner. Contoh cURL dan fetch bisa disalin.",
    ],
  },
  {
    id: "arsitektur", title: "Arsitektur & model akses",
    body: [
      "Next.js 16 (App Router) di Vercel. Arsip bukti dibangun offline di SQLite, diekspor ke JSON yang di-commit (hanya-baca). Semua yang ditulis (draf agen, langkah agen, persetujuan, log, akun) disimpan di Supabase.",
      "Agen kurator memakai Gemini lewat AI SDK dengan tool calling. Tanpa kunci Gemini, sistem menjalankan pemeriksaan lokal dan menandainya.",
      "Akses: endpoint publik tanpa token; endpoint staf memakai Bearer token sesi Supabase. Peran ditentukan oleh ID di env server (editor, moderator, peninjau, admin). Penulis tidak bisa menyetujui drafnya sendiri.",
      "Portal ini terpisah: kunci akses bersama dicek di server, sesi disimpan di cookie httpOnly yang ditandatangani. Token Notion dan akun layanan Google hanya ada di env server portal.",
    ],
  },
  {
    id: "aturan", title: "Aturan domain",
    body: [
      "Label kredibilitas: A Terverifikasi · B Dapat dipertanggungjawabkan · C Perlu verifikasi · D Tidak kredibel. Label berlaku untuk entri, bukan orang atau media, dan selalu disimpan dengan alasan serta daftar sumber.",
      "Tidak ada yang masuk indeks publik tanpa persetujuan manusia. Data kosong ditulis null, bukan 0.",
      "Data media sosial: hanya isi publik, tautan, waktu dan wilayah. Akun warga biasa diburamkan. Tautan selalu diarsipkan untuk mengantisipasi penghapusan.",
    ],
  },
  {
    id: "env", title: "Quickstart & environment",
    body: [
      "Aplikasi: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY, ANKARA_GEMINI_MODEL, ANKARA_EDITOR_ID, ANKARA_MODERATOR_ID, ANKARA_REVIEWER_ID, ANKARA_ADMIN_ID.",
      "Portal: PORTAL_ACCESS_KEY, PORTAL_SESSION_SECRET, PORTAL_TARGET_URL, NOTION_TOKEN, GOOGLE_SERVICE_ACCOUNT_JSON.",
      "Semua nilai diketik langsung di Vercel › Project › Settings › Environment Variables oleh pemilik akun, lalu Redeploy. Jangan kirim nilai rahasia lewat chat atau commit.",
      "Lokal: cd portal && npm install && npm run dev (port 3200).",
    ],
  },
];
