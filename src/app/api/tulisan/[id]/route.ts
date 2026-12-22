/** Satu tulisan. Publik hanya bila terbit; penulis dan moderator bisa melihat yang masih ditinjau (pakai Bearer). */
import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
import { requireRole } from "@/lib/server/roles";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return json({ ok: false }, 404);
  const db = getServiceRoleSupabaseClient();
  const { data: post } = await db.from("posts").select("id,author_id,title,synopsis,cover,cover_alt,cover_credit,content,font,aspect,region,words,ads_mode,donation_target,status,published_at,updated_at").eq("id", id).maybeSingle();
  if (!post) return json({ ok: false }, 404);
  if (post.status !== "published") {
    const mod = await requireRole(req, "tulisan:moderasi");
    const own = mod.ok ? null : await requireRole(req, "tulisan:kirim");
    if (!mod.ok && !(own?.ok && own.userId === post.author_id)) return json({ ok: false }, 404);
  }
  const { data: author } = await db.from("profiles").select("display_name,avatar_url,verified_writer").eq("id", post.author_id).maybeSingle();
  const { author_id: _hidden, ...rest } = post; void _hidden;
  return json({ post: rest, author: { name: author?.display_name || "Penulis ANKARA", avatar: author?.avatar_url ?? null, verified: !!author?.verified_writer } });
}
