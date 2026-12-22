/** Laporan pembaca → antrean moderator (isi tulisan) atau pengembang (masalah teknis). Tidak perlu masuk akun. */
import { createHash } from "node:crypto";
import { z } from "zod";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";

const input = z.object({ target: z.enum(["moderator", "pengembang"]), reason: z.enum(["hoaks", "kebencian", "plagiat", "data-pribadi", "iklan", "teknis", "lainnya"]), note: z.string().trim().max(1000).optional() });
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = input.safeParse(await req.json().catch(() => null));
  if (!p.success || !/^[0-9a-f-]{36}$/.test(id)) return Response.json({ ok: false }, { status: 400 });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const hash = createHash("sha256").update(ip + new Date().toISOString().slice(0, 10) + (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").slice(-8)).digest("hex").slice(0, 32);
  const db = getServiceRoleSupabaseClient();
  const { count } = await db.from("post_reports").select("id", { count: "exact", head: true }).eq("reporter_hash", hash).gte("created_at", new Date(Date.now() - 3600_000).toISOString());
  if ((count ?? 0) >= 5) return Response.json({ ok: false, error: "terlalu sering" }, { status: 429 });
  const { error } = await db.from("post_reports").insert({ post_id: id, target: p.data.target, reason: p.data.reason, note: p.data.note || null, reporter_hash: hash });
  return Response.json({ ok: !error }, { status: error ? 500 : 200 });
}
