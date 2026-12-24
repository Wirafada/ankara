// No persistence or upstream calls until this endpoint is implemented.
import { connection } from "next/server";
import { getServerSupabaseClient } from "@/lib/server/supabase";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  await connection();

  const { id } = await context.params;

  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return Response.json(
      { error: { code: "INVALID_ID", message: "ID tidak valid" } },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const db = getServerSupabaseClient();
    const { data, error } = await db
      .from("entries")
      .select("id, title, summary, aspect, region_id, event_time, severity, credibility, reasoning, status, approved_at, created_at")
      .eq("id", id)
      .eq("status", "approved")
      .maybeSingle();

    if (error) {
      return Response.json(
        { error: { code: "DATABASE_ERROR", message: "Gagal mengambil data entri" } },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!data) {
      return Response.json(
        { error: { code: "NOT_FOUND", message: "Entri tidak ditemukan atau belum disetujui" } },
        { status: 404, headers: { "Cache-Control": "public, s-maxage=60" } }
      );
    }

    return Response.json(
      { entry: data },
      { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800" } }
    );
  } catch {
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Kesalahan server" } },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
