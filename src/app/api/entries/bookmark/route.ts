import { connection } from "next/server";
import { requireRole } from "@/lib/server/roles";
import { z } from "zod";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

const bookmarkSchema = z.object({
  entry_id: z.string().uuid(),
});

export async function GET(req: Request) {
  await connection();

  const who = await requireRole(req, "akun:milik-sendiri");
  if (!who.ok) return json({ ok: false }, who.status);

  try {
    const { data, error } = await who.db
      .from("activity")
      .select("entry_id, created_at")
      .eq("user_id", who.userId)
      .eq("action", "bookmark")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return json({ error: "Database error" }, 503);
    }

    return json({ bookmarks: data || [] }, 200);
  } catch {
    return json({ error: "Internal error" }, 500);
  }
}

export async function POST(req: Request) {
  await connection();

  const who = await requireRole(req, "akun:milik-sendiri");
  if (!who.ok) return json({ ok: false }, who.status);

  try {
    const body = await req.json();
    const input = bookmarkSchema.safeParse(body);

    if (!input.success) {
      return json({ error: "Invalid input" }, 400);
    }

    const { data, error } = await who.db
      .from("activity")
      .insert({
        user_id: who.userId,
        entry_id: input.data.entry_id,
        action: "bookmark",
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") {
        return json({ error: "Already bookmarked" }, 409);
      }
      return json({ error: "Failed to bookmark" }, 500);
    }

    return json({ ok: true, bookmark_id: data.id }, 201);
  } catch {
    return json({ error: "Internal error" }, 500);
  }
}

export async function DELETE(req: Request) {
  await connection();

  const who = await requireRole(req, "akun:milik-sendiri");
  if (!who.ok) return json({ ok: false }, who.status);

  try {
    const { searchParams } = new URL(req.url);
    const entryId = searchParams.get("entry_id");

    if (!entryId) {
      return json({ error: "entry_id required" }, 400);
    }

    const { error } = await who.db
      .from("activity")
      .delete()
      .eq("user_id", who.userId)
      .eq("entry_id", entryId)
      .eq("action", "bookmark");

    if (error) {
      return json({ error: "Failed to delete bookmark" }, 500);
    }

    return json({ ok: true }, 200);
  } catch {
    return json({ error: "Internal error" }, 500);
  }
}