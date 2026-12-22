/** Daftar bacaan gabungan untuk Ruang baca (statis + Supabase + Katalog tim data). */
import { allArticles } from "@/lib/server/bacaan";
export async function GET() {
  const rows = await allArticles();
  return Response.json({ rows, counts: { luar: rows.filter(r => r.kind === "luar").length, katalog: rows.filter(r => r.kind === "katalog").length, penulis: rows.filter(r => r.kind === "penulis").length } }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } });
}
