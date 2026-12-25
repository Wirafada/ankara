import { connection } from "next/server";
import { getServerSupabaseClient } from "@/lib/server/supabase";
import { z } from "zod";

const querySchema = z.object({
  region: z.string().optional(),
  aspect: z.enum(["udara", "hutan_gambut", "air_laut", "satwa", "sosial", "ekonomi"]).optional(),
  since: z.string().datetime().optional(),
  until: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function GET(req: Request) {
  await connection();

  const { searchParams } = new URL(req.url);
  const params = querySchema.safeParse({
    region: searchParams.get("region") ?? undefined,
    aspect: searchParams.get("aspect") ?? undefined,
    since: searchParams.get("since") ?? undefined,
    until: searchParams.get("until") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
  });

  if (!params.success) {
    return Response.json(
      { error: "Invalid params", details: params.error.flatten() },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const db = getServerSupabaseClient();
    let query = db
      .from("index_snapshots")
      .select("id, region_id, aspect, value, components, weights, coverage, computed_at");

    if (params.data.region) {
      query = query.eq("region_id", params.data.region);
    }

    if (params.data.aspect) {
      query = query.eq("aspect", params.data.aspect);
    }

    if (params.data.since) {
      query = query.gte("computed_at", params.data.since);
    }

    if (params.data.until) {
      query = query.lte("computed_at", params.data.until);
    }

    query = query.order("computed_at", { ascending: false }).limit(params.data.limit);

    const { data, error } = await query;

    if (error) {
      return Response.json(
        { error: "Database error" },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    return Response.json(
      { snapshots: data || [] },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } }
    );
  } catch {
    return Response.json(
      { error: "Internal error" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}