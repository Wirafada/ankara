/** Hitung satu kali baca tulisan (klien memanggil sekali per sesi). Dasar papan "Pujangga". */
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 400 });
  await getServiceRoleSupabaseClient().rpc("count_post_view", { p: id });
  return new Response(null, { status: 204 });
}
