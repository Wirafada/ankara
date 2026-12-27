import { connection } from "next/server";
import { getServerSupabaseClient } from "@/lib/server/supabase";

/** Skor terbaru per provinsi × aspek dari index_snapshots (7 hari terakhir), dengan nama aspek aplikasi.
 *  Dipakai Beranda, Peta, halaman bidang dan profil daerah untuk mengganti angka contoh bila data sudah ada. */

const ASPECT: Record<string, string> = { udara: "cuaca", hutan_gambut: "hutan", air_laut: "air", satwa: "satwa", sosial: "sosial", ekonomi: "ekonomi" };
const SOURCE: Record<string, string> = { pm25: "OpenAQ (PM2.5)", hotspot_count: "NASA FIRMS (titik panas)" };

type Snap = { region_id: string; aspect: string; value: number; coverage: number | null; computed_at: string; components: { indicators?: { indicator: string }[] } | null };

export async function GET() {
  await connection();
  try {
    const since = new Date(Date.now() - 7 * 86400_000).toISOString();
    const { data, error } = await getServerSupabaseClient()
      .from("index_snapshots")
      .select("region_id, aspect, value, coverage, computed_at, components")
      .gte("computed_at", since)
      .order("computed_at", { ascending: false })
      .limit(2000);
    if (error) return Response.json({ error: "Database error" }, { status: 503, headers: { "Cache-Control": "no-store" } });

    const regions: Record<string, Record<string, { v: number; cov: number; at: string; src: string[] }>> = {};
    for (const s of (data ?? []) as Snap[]) {
      const k = ASPECT[s.aspect];
      if (!k || regions[s.region_id]?.[k]) continue;
      const src = [...new Set((s.components?.indicators ?? []).map(i => SOURCE[i.indicator] ?? i.indicator))];
      (regions[s.region_id] ??= {})[k] = { v: Math.round(Number(s.value)), cov: Number(s.coverage ?? 0), at: s.computed_at, src };
    }
    return Response.json({ regions, computedAt: (data as Snap[] | null)?.[0]?.computed_at ?? null },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } });
  } catch {
    return Response.json({ error: "Internal error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
