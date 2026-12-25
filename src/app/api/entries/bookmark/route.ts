/** Penanda entri milik pengguna. Disimpan di tabel activity (kind 'bookmark', ref = id entri; migrasi 015). */
import { connection } from "next/server";
import { requireRole } from "@/lib/server/roles";
import { z } from "zod";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });
const entryId = z.string().uuid();

export async function GET(req: Request) {
  await connection();
  const who = await requireRole(req, "akun:milik-sendiri");
  if (!who.ok) return json({ ok: false }, who.status);
  const { data, error } = await who.db.from("activity").select("ref, title, created_at")
    .eq("user_id", who.userId).eq("kind", "bookmark").order("created_at", { ascending: false }).limit(100);
  if (error) return json({ error: "Database error" }, 503);
  return json({ bookmarks: (data ?? []).map(b => ({ entry_id: b.ref, title: b.title, created_at: b.created_at })) });
}

export async function POST(req: Request) {
  await connection();
  const who = await requireRole(req, "akun:milik-sendiri");
  if (!who.ok) return json({ ok: false }, who.status);
  const input = z.object({ entry_id: entryId }).safeParse(await req.json().catch(() => null));
  if (!input.success) return json({ error: "Invalid input" }, 400);
  // Hanya entri yang sudah terbit yang bisa ditandai; judulnya diambil dari database, bukan dari klien.
  const { data: entry } = await who.db.from("entries").select("id, title").eq("id", input.data.entry_id).eq("status", "approved").maybeSingle();
  if (!entry) return json({ error: "Entri tidak ditemukan" }, 404);
  const { data, error } = await who.db.from("activity")
    .insert({ user_id: who.userId, kind: "bookmark", ref: entry.id, title: entry.title.slice(0, 300), url: "/entries/" + entry.id })
    .select("id").single();
  if (error) return error.code === "23505" ? json({ error: "Already bookmarked" }, 409) : json({ error: "Failed to bookmark" }, 503);
  return json({ ok: true, bookmark_id: data.id }, 201);
}

export async function DELETE(req: Request) {
  await connection();
  const who = await requireRole(req, "akun:milik-sendiri");
  if (!who.ok) return json({ ok: false }, who.status);
  const id = entryId.safeParse(new URL(req.url).searchParams.get("entry_id"));
  if (!id.success) return json({ error: "entry_id required" }, 400);
  const { error } = await who.db.from("activity").delete().eq("user_id", who.userId).eq("kind", "bookmark").eq("ref", id.data);
  if (error) return json({ error: "Failed to delete bookmark" }, 503);
  return json({ ok: true });
}
