/** Meja moderasi Ruang tulis: antrean tulisan, laporan pembaca, verifikasi penulis. Hanya moderator/admin. */
import { z } from "zod";
import { requireRole } from "@/lib/server/roles";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });
export async function GET(req: Request) {
  const who = await requireRole(req, "tulisan:moderasi");
  if (!who.ok) return json({ ok: false }, who.status);
  const [{ data: posts }, { data: reports }] = await Promise.all([
    who.db.from("posts").select("id,author_id,title,synopsis,status,words,ads_mode,updated_at,review_note").in("status", ["review", "published"]).order("updated_at", { ascending: false }).limit(100),
    who.db.from("post_reports").select("id,post_id,target,reason,note,status,created_at").eq("status", "baru").order("created_at", { ascending: false }).limit(100),
  ]);
  const ids = Array.from(new Set((posts ?? []).map(p => p.author_id)));
  const { data: authors } = ids.length ? await who.db.from("profiles").select("id,display_name,verified_writer").in("id", ids) : { data: [] };
  return json({ posts: posts ?? [], reports: reports ?? [], authors: authors ?? [] });
}
const action = z.discriminatedUnion("action", [
  z.object({ action: z.enum(["publish", "reject"]), id: z.string().uuid(), note: z.string().max(500).optional() }),
  z.object({ action: z.literal("verify"), author: z.string().uuid(), value: z.boolean() }),
  z.object({ action: z.literal("report"), report: z.number().int(), status: z.enum(["ditangani", "ditolak"]) }),
]);
export async function POST(req: Request) {
  const who = await requireRole(req, "tulisan:moderasi");
  if (!who.ok) return json({ ok: false }, who.status);
  const p = action.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ ok: false }, 400);
  const a = p.data;
  let error;
  if (a.action === "publish") ({ error } = await who.db.from("posts").update({ status: "published", published_at: new Date().toISOString(), reviewed_by: who.userId, review_note: a.note ?? null }).eq("id", a.id));
  else if (a.action === "reject") ({ error } = await who.db.from("posts").update({ status: "rejected", reviewed_by: who.userId, review_note: a.note ?? "Belum memenuhi aturan komunitas" }).eq("id", a.id));
  else if (a.action === "verify") ({ error } = await who.db.from("profiles").update({ verified_writer: a.value }).eq("id", a.author));
  else if (a.action === "report") ({ error } = await who.db.from("post_reports").update({ status: a.status }).eq("id", a.report));
  return json({ ok: !error }, error ? 500 : 200);
}
