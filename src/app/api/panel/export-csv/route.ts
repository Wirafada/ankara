import { connection } from "next/server";
import { getServerSupabaseClient } from "@/lib/server/supabase";
import { z } from "zod";

const querySchema = z.object({
  indicator: z.string().optional(),
  region: z.string().optional(),
  start: z.string().optional(),
  end: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(5000).optional().default(1000),
});

function escapeCSV(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.startsWith("=") || str.startsWith("+") || str.startsWith("-") || str.startsWith("@")) {
    return `"'${str.replace(/"/g, '""')}"`;
  }
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: Request) {
  await connection();

  const { searchParams } = new URL(req.url);
  const params = querySchema.safeParse({
    indicator: searchParams.get("indicator") ?? undefined,
    region: searchParams.get("region") ?? undefined,
    start: searchParams.get("start") ?? undefined,
    end: searchParams.get("end") ?? undefined,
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
      .from("observations")
      .select("indicator_id, region_id, value, observed_at, method")
      .order("observed_at", { ascending: false });

    if (params.data.indicator) {
      query = query.eq("indicator_id", params.data.indicator);
    }

    if (params.data.region) {
      query = query.eq("region_id", params.data.region);
    }

    if (params.data.start) {
      query = query.gte("observed_at", params.data.start);
    }

    if (params.data.end) {
      query = query.lte("observed_at", params.data.end);
    }

    query = query.limit(params.data.limit);

    const { data, error } = await query;

    if (error) {
      return Response.json(
        { error: { code: "DATABASE_ERROR", message: "Gagal mengambil data observasi" } },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!data || data.length === 0) {
      return Response.json(
        { error: { code: "NO_DATA", message: "Tidak ada data untuk parameter yang diberikan" } },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    const headers = ["Indikator", "Wilayah", "Nilai", "Waktu Observasi", "Metode"];
    const rows = data.map((row) => [
      escapeCSV(row.indicator_id),
      escapeCSV(row.region_id),
      escapeCSV(row.value),
      escapeCSV(row.observed_at),
      escapeCSV(row.method),
    ]);

    const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");

    const filename = `panel-data-${new Date().toISOString().slice(0, 10)}.csv`;

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Kesalahan server" } },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}