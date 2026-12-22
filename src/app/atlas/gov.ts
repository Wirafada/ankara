/** Pemangku kebijakan berjenjang: nasional → provinsi → kabupaten/kota → desa.
 *  Nama hanya diisi bila sudah dicek ke sumber resmi/berita (lihat `sources`); selebihnya null = "[menunggu data resmi]".
 *  Kebijakan dikosongkan sampai tim data mengisi dari dokumen resmi (Notion › Kebutuhan Data › bagian 23). */
import { bySlug, provinces } from "./data";

export type Level = "nasional" | "provinsi" | "kabkota" | "desa";
export type Source = { t: string; u: string };
export type Policy = { title: string; year?: string; note?: string; src?: Source };
/** Pemegang jabatan sebelumnya (fakta sejarah: nama + masa jabatan, tanpa penilaian). */
export type Past = { name: string; period: string; note?: string; ref?: string };
export type Official = {
  history?: Past[];
  id: string; level: Level; region: string; regionName: string; role: string;
  name: string | null; period: string; background: string | null; parent?: string;
  sources: Source[]; policies: Policy[]; keywords: string[];
};

const SETKAB_2025: Source = { t: "Setkab · Presiden lantik kepala daerah 2025–2030", u: "https://setkab.go.id/serentak-presiden-prabowo-lantik-para-kepala-daerah-di-istana-kepresidenan-jakarta/" };
const KABAR24: Source = { t: "Bisnis.com · Daftar 38 provinsi & gubernur 2025", u: "https://kabar24.bisnis.com/read/20250222/15/1841749/daftar-38-provinsi-di-indonesia-tahun-2025-ibu-kota-dan-gubernur-yang-baru-dilantik" };

/** Presiden RI dari masa ke masa (ref = wakil presiden pada masa itu). */
export const PRESIDENTS: Past[] = [
  { name: "Soekarno", period: "1945–1967", note: "Presiden ke-1", ref: "Mohammad Hatta (1945–1956)" },
  { name: "Soeharto", period: "1967–1998", note: "Presiden ke-2", ref: "Hamengkubuwono IX, Adam Malik, Umar Wirahadikusumah, Sudharmono, Try Sutrisno, B.J. Habibie" },
  { name: "B.J. Habibie", period: "1998–1999", note: "Presiden ke-3", ref: "tanpa wakil presiden" },
  { name: "Abdurrahman Wahid", period: "1999–2001", note: "Presiden ke-4", ref: "Megawati Soekarnoputri" },
  { name: "Megawati Soekarnoputri", period: "2001–2004", note: "Presiden ke-5", ref: "Hamzah Haz" },
  { name: "Susilo Bambang Yudhoyono", period: "2004–2014", note: "Presiden ke-6", ref: "Jusuf Kalla (2004–2009), Boediono (2009–2014)" },
  { name: "Joko Widodo", period: "2014–2024", note: "Presiden ke-7", ref: "Jusuf Kalla (2014–2019), Ma'ruf Amin (2019–2024)" },
  { name: "Prabowo Subianto", period: "2024–sekarang", note: "Presiden ke-8", ref: "Gibran Rakabuming Raka (2024–2026), Andi Amran Sulaiman (2026–)" },
];
export const VICE_PRESIDENTS: Past[] = [
  { name: "Mohammad Hatta", period: "1945–1956", note: "ke-1" }, { name: "Hamengkubuwono IX", period: "1973–1978", note: "ke-2" },
  { name: "Adam Malik", period: "1978–1983", note: "ke-3" }, { name: "Umar Wirahadikusumah", period: "1983–1988", note: "ke-4" },
  { name: "Sudharmono", period: "1988–1993", note: "ke-5" }, { name: "Try Sutrisno", period: "1993–1998", note: "ke-6" },
  { name: "B.J. Habibie", period: "1998", note: "ke-7" }, { name: "Megawati Soekarnoputri", period: "1999–2001", note: "ke-8" },
  { name: "Hamzah Haz", period: "2001–2004", note: "ke-9" }, { name: "Jusuf Kalla", period: "2004–2009", note: "ke-10" },
  { name: "Boediono", period: "2009–2014", note: "ke-11" }, { name: "Jusuf Kalla", period: "2014–2019", note: "ke-12" },
  { name: "Ma'ruf Amin", period: "2019–2024", note: "ke-13" }, { name: "Gibran Rakabuming Raka", period: "2024–2026", note: "ke-14" },
  { name: "Andi Amran Sulaiman", period: "2026–sekarang", note: "ke-15" },
];
/** Gubernur sebelumnya di provinsi percontohan (Pj = penjabat). Provinsi lain menyusul dari tim data. */
const PAST_GOV: Record<string, Past[]> = {
  "kalimantan-tengah": [{ name: "Sugianto Sabran", period: "2016–2024", note: "dua periode; wakil Edy Pratowo pada 2021–2024" }],
  "jawa-barat": [{ name: "Ridwan Kamil", period: "2018–2023" }, { name: "Bey Triadi Machmudin", period: "2023–2025", note: "Pj Gubernur" }],
  "dki-jakarta": [{ name: "Anies Baswedan", period: "2017–2022" }, { name: "Heru Budi Hartono", period: "2022–2024", note: "Pj Gubernur" }, { name: "Teguh Setyabudi", period: "2024–2025", note: "Pj Gubernur" }],
};

const NATIONAL: Official[] = [
  { id: "presiden", level: "nasional", region: "indonesia", regionName: "Indonesia", role: "Presiden Republik Indonesia",
    name: "Prabowo Subianto", period: "2024–2029", background: "Presiden ke-8 Republik Indonesia. Melantik kepala daerah hasil Pilkada 2024 secara serentak pada 20 Februari 2025.",
    sources: [KABAR24, SETKAB_2025], policies: [], keywords: ["presiden", "prabowo", "nasional", "pemerintah pusat"], history: PRESIDENTS },
  { id: "wapres", level: "nasional", region: "indonesia", regionName: "Indonesia", role: "Wakil Presiden Republik Indonesia", parent: "presiden",
    name: "Andi Amran Sulaiman", period: "2026–2029 (sisa masa jabatan 2024–2029)",
    background: "Wakil Presiden ke-15 Republik Indonesia. Ditetapkan MPR lewat musyawarah mufakat dan dilantik pada 11 Desember 2026, menggantikan Gibran Rakabuming Raka. Sebelumnya Menteri Pertanian.",
    sources: [{ t: "Bisnis.com · Amran terpilih jadi wapres (11 Des 2026)", u: "https://kabar24.bisnis.com/read/20261211/15/2028836/amran-terpilih-jadi-wapres-janji-kawal-program-prabowo" },
      { t: "Republika · Amran resmi jadi wapres", u: "https://news.republika.co.id/berita/tpwpk9483/amran-resmi-jadi-wapres-pramono-orang-baik" }],
    policies: [], keywords: ["wakil presiden", "wapres", "amran", "amran sulaiman"],
    history: VICE_PRESIDENTS },
  ...([["menteri-lh", "Menteri Lingkungan Hidup", ["lingkungan hidup", "klh", "pencemaran", "sampah"]],
       ["menteri-kehutanan", "Menteri Kehutanan", ["kehutanan", "hutan", "karhutla", "gambut"]],
       ["menteri-kkp", "Menteri Kelautan dan Perikanan", ["laut", "pesisir", "perikanan"]],
       ["kepala-bnpb", "Kepala BNPB", ["bencana", "bnpb", "banjir", "karhutla"]]] as const)
    .map(([id, role, kw]) => ({ id, level: "nasional" as const, region: "indonesia", regionName: "Indonesia", role, parent: "presiden",
      name: null, period: "2024–2029", background: null, sources: [], policies: [], keywords: [...kw] })),
];

/** Kepala daerah 2025–2030 yang sudah dicek (provinsi percontohan berita). */
const GOV: Record<string, { g: string; w: string; src: Source[] }> = {
  "kalimantan-tengah": { g: "Agustiar Sabran", w: "Edy Pratowo", src: [{ t: "BPS Kalteng · Pelantikan gubernur & wakil gubernur", u: "https://kalteng.bps.go.id/en/news/2025/02/20/633/congratulations-on-the-inauguration-of-the-governor-and-deputy-governor-of-kalteng-province.html" }, SETKAB_2025] },
  "jawa-barat": { g: "Dedi Mulyadi", w: "Erwan Setiawan", src: [{ t: "Pemprov Jabar · Dedi Mulyadi–Erwan Setiawan dilantik", u: "https://jabarprov.go.id/en/berita/dedi-mulyadi-erwan-setiawan-resmi-dilantik-sebagai-gubernur-dan-wakil-gubernur-jawa-bar-17576" }, SETKAB_2025] },
  "dki-jakarta": { g: "Pramono Anung", w: "Rano Karno", src: [{ t: "Jakarta Smart City · Gubernur & wakil gubernur baru", u: "https://smartcity.jakarta.go.id/en/blog/jakarta-sambut-gubernur-dan-wakil-gubernur-baru-dki-jakarta" }, KABAR24] },
};

/** Kabupaten/kota provinsi percontohan. Provinsi lain menyusul dari kode wilayah Kemendagri. */
export const KABKOTA: Record<string, string[]> = {
  "kalimantan-tengah": ["Kota Palangka Raya", "Kabupaten Barito Selatan", "Kabupaten Barito Timur", "Kabupaten Barito Utara", "Kabupaten Gunung Mas", "Kabupaten Kapuas", "Kabupaten Katingan", "Kabupaten Kotawaringin Barat", "Kabupaten Kotawaringin Timur", "Kabupaten Lamandau", "Kabupaten Murung Raya", "Kabupaten Pulang Pisau", "Kabupaten Seruyan", "Kabupaten Sukamara"],
  "dki-jakarta": ["Kota Administrasi Jakarta Pusat", "Kota Administrasi Jakarta Utara", "Kota Administrasi Jakarta Barat", "Kota Administrasi Jakarta Selatan", "Kota Administrasi Jakarta Timur", "Kabupaten Administrasi Kepulauan Seribu"],
  "jawa-barat": ["Kota Bandung", "Kota Banjar", "Kota Bekasi", "Kota Bogor", "Kota Cimahi", "Kota Cirebon", "Kota Depok", "Kota Sukabumi", "Kota Tasikmalaya", "Kabupaten Bandung", "Kabupaten Bandung Barat", "Kabupaten Bekasi", "Kabupaten Bogor", "Kabupaten Ciamis", "Kabupaten Cianjur", "Kabupaten Cirebon", "Kabupaten Garut", "Kabupaten Indramayu", "Kabupaten Karawang", "Kabupaten Kuningan", "Kabupaten Majalengka", "Kabupaten Pangandaran", "Kabupaten Purwakarta", "Kabupaten Subang", "Kabupaten Sukabumi", "Kabupaten Sumedang", "Kabupaten Tasikmalaya"],
};
export const kabSlug = (name: string) => name.toLowerCase().replace(/^(kota administrasi|kabupaten administrasi|kabupaten|kota) /, (m) => m.startsWith("kota") ? "kota-" : "kab-").replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
export const kabBySlug = (prov: string, kab: string) => KABKOTA[prov]?.find(n => kabSlug(n) === kab);
const bare = (name: string) => name.replace(/^(Kota Administrasi|Kabupaten Administrasi|Kabupaten|Kota) /, "");

function provincial(slug: string): Official[] {
  const p = bySlug(slug)!, k = GOV[slug];
  const kw = [p.name.toLowerCase(), ...(KABKOTA[slug] ?? []).map(n => bare(n).toLowerCase())];
  return [
    { id: "gubernur-" + slug, level: "provinsi", region: slug, regionName: p.name, role: "Gubernur " + p.name, parent: "presiden",
      name: k?.g ?? null, period: "2025–2030", background: k ? `Gubernur ${p.name} masa jabatan 2025–2030, dilantik Presiden pada 20 Februari 2025.` : null,
      sources: k?.src ?? [], policies: [], keywords: ["gubernur", ...kw], history: PAST_GOV[slug] },
    { id: "wagub-" + slug, level: "provinsi", region: slug, regionName: p.name, role: "Wakil Gubernur " + p.name, parent: "gubernur-" + slug,
      name: k?.w ?? null, period: "2025–2030", background: k ? `Wakil Gubernur ${p.name} masa jabatan 2025–2030.` : null,
      sources: k?.src ?? [], policies: [], keywords: ["wakil gubernur", ...kw] },
  ];
}
function local(slug: string, kab: string): Official {
  const p = bySlug(slug)!, isCity = kab.startsWith("Kota");
  return { id: `kepala-${slug}-${kabSlug(kab)}`, level: "kabkota", region: `${slug}/${kabSlug(kab)}`, regionName: kab,
    role: (isCity ? "Wali Kota " : "Bupati ") + bare(kab), parent: "gubernur-" + slug, name: null, period: "2025–2030",
    background: null, sources: [], policies: [], keywords: [bare(kab).toLowerCase(), p.name.toLowerCase()] };
}

export const OFFICIALS: Official[] = [
  ...NATIONAL,
  ...provinces.flatMap(p => provincial(p.slug)),
  ...Object.entries(KABKOTA).flatMap(([slug, list]) => list.map(k => local(slug, k))),
];
export const officialById = (id: string) => OFFICIALS.find(o => o.id === id);
export const officialsOf = (region: string) => OFFICIALS.filter(o => o.region === region);
export const childrenOf = (id: string) => OFFICIALS.filter(o => o.parent === id);
export const chainOf = (o: Official) => { const out: Official[] = []; let c = o.parent ? officialById(o.parent) : undefined; while (c) { out.unshift(c); c = c.parent ? officialById(c.parent) : undefined; } return out; };
export const regionHref = (o: Official) => o.level === "nasional" ? "/daerah" : "/daerah/" + o.region;
export const PENDING = "[menunggu data resmi]";
