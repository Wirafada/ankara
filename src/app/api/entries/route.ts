import { connection } from "next/server";
import { getServerSupabaseClient } from "@/lib/server/supabase";
import { z } from "zod";

const querySchema = z.object({
  region: z.string().optional(),
  aspect: z.enum(["udara", "hutan_gambut", "air_laut", "satwa", "sosial", "ekonomi"]).optional(),
  credibility: z.enum(["A", "B", "C", "D"]).optional(),
  search: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});

export async function GET(req: Request) {
  await connection();

  const { searchParams } = new URL(req.url);
  const params = querySchema.safeParse({
    region: searchParams.get("region") ?? undefined,
    aspect: searchParams.get("aspect") ?? undefined,
    credibility: searchParams.get("credibility") ?? undefined,
    search: searchParams.get("search") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
  });

  if (!params.success) {
    return Response.json(
      { error: { code: "INVALID_PARAMS", message: "Parameter tidak valid" } },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const db = getServerSupabaseClient();
    let query = db
      .from("entries")
      .select("id, title, summary, aspect, region_id, event_time, severity, credibility, status, approved_at")
      .eq("status", "approved");

    if (params.data.region) {
      query = query.eq("region_id", params.data.region);
    }

    if (params.data.aspect) {
      query = query.eq("aspect", params.data.aspect);
    }

    if (params.data.credibility) {
      query = query.eq("credibility", params.data.credibility);
    }

    if (params.data.search) {
      query = query.or(`title.ilike.%${params.data.search}%,summary.ilike.%${params.data.search}%`);
    }

    query = query.order("approved_at", { ascending: false }).limit(params.data.limit);

    const { data, error } = await query;

    if (error) {
      return Response.json(
        { error: { code: "DATABASE_ERROR", message: "Gagal mengambil data entri" } },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    return Response.json(
      { entries: data || [], count: data?.length || 0 },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  } catch {
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Kesalahan server" } },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
