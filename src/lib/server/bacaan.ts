/** Sumber bacaan di server: artikel kurasi statis + tabel `articles` (Supabase, migrasi 006)
 *  + Katalog tim data (ekspor publik portal, ANKARA_PORTAL_URL). Semua gagal-aman: bila satu sumber mati, sisanya tetap jalan. */
import { generateText } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { ARTICLES, sourceOf, type Article } from "@/app/baca/articles";
import type { Aspect, Grade } from "@/app/atlas/data";
import { provinces } from "@/app/atlas/data";
import { getServerSupabaseClient } from "./supabase";

const ASPECT_OF: Record<string, Aspect> = { udara: "cuaca", cuaca: "cuaca", hutan: "hutan", gambut: "hutan", air: "air", laut: "air", satwa: "satwa", sosial: "sosial", ekonomi: "ekonomi" };
const toAspect = (s?: string | null): Aspect => { const k = Object.keys(ASPECT_OF).find(w => (s ?? "").toLowerCase().includes(w)); return k ? ASPECT_OF[k] : "sosial"; };
const toGrade = (s?: string | null): Grade => (["A", "B", "C", "D"].find(g => (s ?? "").trim().toUpperCase().startsWith(g)) ?? "C") as Grade;
const toRegion = (s?: string | null) => provinces.find(p => p.name.toLowerCase() === (s ?? "").toLowerCase().trim())?.slug ?? "indonesia";
const okUrl = (u?: string | null) => { try { const x = new URL(u ?? ""); return x.protocol === "https:" || x.protocol === "http:" ? x.href : null; } catch { return null; } };
const host = (u: string) => new URL(u).hostname.replace(/^www\./, "");

type Row = Record<string, string | null | undefined>;

export async function fromSupabase(signal:AbortSignal = AbortSignal.timeout(6000)): Promise<Article[]> {
  try {
    const { data, error } = await getServerSupabaseClient().from("articles")
      .select("id,kind,title,url,summary,region,aspect,label,image_url,image_credit,discussion_url,author,published_at,type")
      .eq("status", "published").order("published_at", { ascending: false }).limit(200).abortSignal(signal);
    if (error || !data) return [];
    return (data as Row[]).flatMap(r => { const url = okUrl(r.url); return url && r.title ? [{
      id: "db-" + r.id, kind: (r.kind === "penulis" ? "penulis" : "katalog") as Article["kind"], title: r.title, url, host: host(url), source: sourceOf(host(url)),
      region: r.region || "indonesia", aspect: toAspect(r.aspect), label: toGrade(r.label), reason: r.summary ?? "",
      image: okUrl(r.image_url), imageCredit: r.image_credit ?? null, discussion: okUrl(r.discussion_url), author: r.author ?? null, date: r.published_at?.slice(0, 10) ?? null, type: r.type ?? null,
    }] : []; });
  } catch { return []; }
}

async function fromKatalog(): Promise<Article[]> {
  const base = process.env.ANKARA_PORTAL_URL;
  if (!base) return [];
  try {
    const res = await fetch(new URL("/api/ekspor", base), { next: { revalidate: 600 }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) return [];
    const { rows } = await res.json() as { rows: Row[] };
    return rows.flatMap(r => { const url = okUrl(r.sumber); return url && r.judul ? [{
      id: "kt-" + (r.id ?? "").replace(/-/g, "").slice(0, 12), kind: "katalog" as const, title: r.judul, url, host: host(url), source: sourceOf(host(url)),
      region: toRegion(r.provinsi), aspect: toAspect(r.aspek), label: toGrade(r.label), type: r.jenis ?? null, date: r.dibuat?.slice(0, 10) ?? null,
      // Alasan label dari Katalog (kolom "Alasan label") bila portal mengirimnya.
      reason: [r.alasan?.trim(), [r.jenis, r.wilayah].filter(Boolean).join(" · ") + " · dikumpulkan Tim Data ANKARA, label sementara menunggu moderator."].filter(Boolean).join(" "),
      discussion: okUrl(r.diskusi), author: "Tim Data ANKARA",
      // Gambar hanya dipakai bila https dan berkredit (aturan lisensi Katalog).
      image: r.kredit && okUrl(r.gambar)?.startsWith("https://") ? okUrl(r.gambar) : null, imageCredit: r.kredit || null,
    }] : []; });
  } catch { return []; }
}

/** Tulisan penulis yang sudah disetujui moderator (tabel posts, migrasi 007). */
async function fromPosts(): Promise<Article[]> {
  try {
    const db = getServerSupabaseClient();
    const { data, error } = await db.from("posts").select("id,title,synopsis,aspect,region,published_at,author_id").eq("status", "published").order("published_at", { ascending: false }).limit(100);
    if (error || !data?.length) return [];
    const { data: people } = await db.from("profiles").select("id,display_name").in("id", Array.from(new Set(data.map(p => p.author_id))));
    return data.map(p => ({ id: "t-" + p.id, kind: "penulis" as const, title: p.title, url: "/baca/tulisan?id=" + p.id, host: "ankara", source: "Ruang tulis ANKARA",
      region: p.region || "indonesia", aspect: toAspect(p.aspect), label: "B" as Grade, reason: p.synopsis || "Tulisan penulis ANKARA yang sudah ditinjau moderator.",
      author: people?.find(x => x.id === p.author_id)?.display_name || "Penulis ANKARA", date: p.published_at?.slice(0, 10) ?? null, image: null, type: "Tulisan" }));
  } catch { return []; }
}

export async function allArticles(): Promise<Article[]> {
  const [posts, db, kt] = await Promise.all([fromPosts(), fromSupabase(), fromKatalog()]);
  const seen = new Set<string>(), out: Article[] = [];
  for (const a of [...posts, ...db, ...kt, ...ARTICLES]) { if (seen.has(a.url)) continue; seen.add(a.url); out.push(a); }
  return out;
}

/** Panggil Gemini dengan batas waktu; null bila tidak dikonfigurasi atau gagal. */
export async function gemini(system: string, prompt: string, ms = 15000): Promise<string | null> {
  const model = process.env.ANKARA_GEMINI_MODEL, apiKey = process.env.GEMINI_API_KEY;
  if (!model || !apiKey) return null;
  try {
    const { text } = await generateText({ model: createGoogleGenerativeAI({ apiKey })(model), system, prompt, maxRetries: 0, abortSignal: AbortSignal.timeout(ms) });
    if (!text.trim()) console.warn("[gemini] jawaban kosong", { model });
    return text.trim() || null;
  } catch (e) {
    // Catat penyebab tanpa membocorkan kunci: nama model, jenis error, status HTTP dan potongan pesan.
    const err = e as { name?: string; statusCode?: number; message?: string };
    console.error("[gemini] gagal", { model, name: err?.name, status: err?.statusCode, message: String(err?.message ?? "").replace(apiKey, "***").slice(0, 300) });
    return null;
  }
}
export const jsonOf = <T,>(text: string | null): T | null => {
  if (!text) return null;
  const m = text.match(/[[{][\s\S]*[\]}]/);
  try { return m ? JSON.parse(m[0]) as T : null; } catch { return null; }
};

/** Kriteria label yang dipakai semua prompt (sama dengan AGENTS.md). */
export const CRITERIA = `Label kredibilitas ANKARA:
A Terverifikasi: data/dokumen resmi lembaga primer (BPS, KLHK/KLH, BMKG, BNPB, pemda) atau ≥2 sumber independen yang cocok.
B Dapat dipertanggungjawabkan: media kredibel dengan narasumber jelas, belum dicek silang ke data primer.
C Perlu verifikasi: satu sumber, angka tanpa rujukan, unggahan media sosial, atau informasi yang belum dikonfirmasi.
D Tidak kredibel: dibantah sumber resmi, bertentangan dengan data, atau tidak ada sumber.`;
