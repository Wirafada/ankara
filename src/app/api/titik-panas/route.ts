import { connection } from "next/server";
import { getServerSupabaseClient } from "@/lib/server/supabase";
import { wibDays } from "@/lib/curation";
import { summarize, type HotRow } from "@/lib/titik-panas";

/** Titik panas tujuh hari WIB terakhir untuk halaman Isu Karhutla. Data publik (kebijakan baca hotspots_read_public). */
const PAGE = 1000, MAX_PAGES = 40;

export async function GET() {
  await connection();
  try {
    const db = getServerSupabaseClient(), dates = wibDays(), since = new Date(dates[0] + "T00:00:00+07:00").toISOString();
    const rows: HotRow[] = [];
    for (let p = 0; ; p++) {
      // Lebih baik gagal daripada menampilkan jumlah yang terpotong.
      if (p === MAX_PAGES) throw Error("titik panas melebihi batas baca");
      const { data, error } = await db.from("hotspots").select("region_id, lat, lng, acq_time, frp")
        .gte("acq_time", since).order("id").range(p * PAGE, (p + 1) * PAGE - 1);
      if (error) throw error;
      rows.push(...(data as HotRow[]));
      if (data.length < PAGE) break;
    }
    return Response.json(summarize(rows, dates), { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } });
  } catch (e) {
    console.error("[titik-panas]", { message: String((e as Error)?.message ?? e).slice(0, 200) });
    return Response.json({ error: "Data titik panas belum bisa dibaca" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
