/** Hitung satu kali baca tulisan (klien memanggil sekali per sesi). Dasar papan "Pujangga". */
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
import { checkRateLimit, getClientIdentifier } from "@/lib/server/rate-limit";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 400 });
  // Satu hitungan per pengunjung per tulisan per hari, supaya angka papan penghargaan tidak bisa digelembungkan.
  const once = await checkRateLimit(getClientIdentifier(req) + (req.headers.get("user-agent") ?? ""), "once", "baca:" + id);
  if (once.allowed) await getServiceRoleSupabaseClient().rpc("count_post_view", { p: id });
  return new Response(null, { status: 204 });
}
