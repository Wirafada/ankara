/** GET publik: Katalog (kolom publik saja) untuk Ruang baca di ankara-nusantara. Tanpa kunci karena isinya tautan berita publik. */
import { exportRows, notionReady } from "@/lib/notion";

export async function GET() {
  if (!notionReady()) return Response.json({ rows: [] }, { status: 503 });
  try { return Response.json({ rows: await exportRows() }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600" } }); }
  catch { return Response.json({ rows: [] }, { status: 502 }); }
}
