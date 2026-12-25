import { connection } from "next/server";
import { getServerSupabaseClient } from "@/lib/server/supabase";
import { z } from "zod";

const querySchema = z.object({
  region: z.enum(["Kalimantan Tengah", "Jawa Barat", "DKI Jakarta"]).optional(),
  status: z.enum(["approved", "rejected"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});

export async function GET(req: Request) {
  await connection();

  const { searchParams } = new URL(req.url);
  const params = querySchema.safeParse({
    region: searchParams.get("region") ?? undefined,
    status: searchParams.get("status") ?? undefined,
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
      .from("ankara_log")
      .select("region, version, status, created_at, reason")
      .in("status", ["approved", "rejected"]);

    if (params.data.region) {
      query = query.eq("region", params.data.region);
    }

    if (params.data.status) {
      query = query.eq("status", params.data.status);
    }

    query = query.order("created_at", { ascending: false }).limit(params.data.limit);

    const { data, error } = await query;

    if (error) {
      return Response.json(
        { error: { code: "DATABASE_ERROR", message: "Gagal mengambil data log keputusan" } },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    return Response.json(
      { logs: data || [], count: data?.length || 0 },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
    );
  } catch {
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Kesalahan server" } },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}