import { connection } from "next/server";
import { getServerSupabaseClient } from "@/lib/server/supabase";
import { z } from "zod";

const querySchema = z.object({
  level: z.enum(["province", "kabupaten", "kota"]).optional(),
  mvp: z.enum(["true", "false"]).optional(),
  parent: z.string().optional(),
});

export async function GET(req: Request) {
  await connection();
  
  const { searchParams } = new URL(req.url);
  const params = querySchema.safeParse({
    level: searchParams.get("level") ?? undefined,
    mvp: searchParams.get("mvp") ?? undefined,
    parent: searchParams.get("parent") ?? undefined,
  });
  
  if (!params.success) {
    return Response.json(
      { error: { code: "INVALID_PARAMS", message: "Parameter tidak valid" } },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
  
  try {
    const db = getServerSupabaseClient();
    let query = db.from("regions").select("id, name, bps_code, level, parent_id, centroid_lat, centroid_lng, bbox, population, is_mvp");
    
    if (params.data.level) {
      query = query.eq("level", params.data.level);
    }
    
    if (params.data.mvp === "true") {
      query = query.eq("is_mvp", true);
    }
    
    if (params.data.parent) {
      query = query.eq("parent_id", params.data.parent);
    }
    
    query = query.order("name", { ascending: true });
    
    const { data, error } = await query;
    
    if (error) {
      return Response.json(
        { error: { code: "DATABASE_ERROR", message: "Gagal mengambil data wilayah" } },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }
    
    return Response.json(
      { regions: data || [] },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } }
    );
  } catch {
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Kesalahan server" } },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}