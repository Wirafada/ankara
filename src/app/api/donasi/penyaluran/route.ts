/** Laporan penyaluran yang sudah disetujui pemeriksa: foto, penerima (lembaga), lokasi umum, nominal/buku. */
import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
export async function GET(req: Request) {
  await connection();
  const u = new URL(req.url), id = u.searchParams.get("id"), program = u.searchParams.get("program");
  const db = getServiceRoleSupabaseClient();
  let q = db.from("distributions").select("id,program,title,occurred,amount,books,recipient,location,description,photos,decided_at").eq("status", "disetujui").order("occurred", { ascending: false }).limit(id ? 1 : 60);
  if (id && /^[0-9a-f-]{36}$/.test(id)) q = q.eq("id", id);
  if (program && /^[a-z0-9-]{3,40}$/.test(program)) q = q.eq("program", program);
  const { data, error } = await q;
  if (error) return Response.json({ rows: null }, { status: 503 });
  return Response.json({ rows: (data ?? []).map(r => id ? r : { ...r, photos: (r.photos as unknown[]).slice(0, 1), photoCount: (r.photos as unknown[]).length }) }, { headers: { "Cache-Control": "public, s-maxage=60" } });
}
