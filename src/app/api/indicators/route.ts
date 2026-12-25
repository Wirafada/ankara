import { connection } from "next/server";
import { getServerSupabaseClient } from "@/lib/server/supabase";
import { z } from "zod";

const querySchema = z.object({
  aspect: z.enum(["udara", "hutan_gambut", "air_laut", "satwa", "sosial", "ekonomi"]).optional(),
});

export async function GET(req: Request) {
  await connection();
  
  const { searchParams } = new URL(req.url);
  const params = querySchema.safeParse({
    aspect: searchParams.get("aspect") ?? undefined,
  });
  
  if (!params.success) {
    return Response.json(
      { error: { code: "INVALID_PARAMS", message: "Parameter tidak valid" } },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }
  
  try {
    const db = getServerSupabaseClient();
    let query = db.from("indicators").select("id, aspect, name, unit, higher_is_worse, critical_value");
    
    if (params.data.aspect) {
      query = query.eq("aspect", params.data.aspect);
    }
    
    query = query.order("aspect", { ascending: true }).order("name", { ascending: true });
    
    const { data, error } = await query;
    
    if (error) {
      return Response.json(
        { error: { code: "DATABASE_ERROR", message: "Gagal mengambil data indikator" } },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }
    
    return Response.json(
      { indicators: data || [] },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } }
    );
  } catch {
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Kesalahan server" } },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}