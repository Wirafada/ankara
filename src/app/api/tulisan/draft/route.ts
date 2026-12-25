import { connection } from "next/server";
import { requireRole } from "@/lib/server/roles";
import { z } from "zod";
import { allowedImage, checkDoc } from "@/lib/tulisan/schema";

/** Isi draf diperiksa dengan aturan yang sama seperti tulisan terbit (skema, tautan, gambar), supaya draf tidak bisa menyimpan HTML/URL berbahaya. */
function invalid(d: { content?: Record<string, unknown>; cover?: string }): string | null {
  if (d.content) { try { checkDoc(d.content); } catch (e) { return (e as Error).message; } }
  if (d.cover && !allowedImage(d.cover)) return "sampul tidak diizinkan";
  return null;
}

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

const draftSchema = z.object({
  title: z.string().trim().min(3).max(140),
  content: z.record(z.string(), z.unknown()),
  cover: z.string().max(2_000_000).optional(),
  synopsis: z.string().trim().max(400).optional(),
});

export async function GET(req: Request) {
  await connection();

  const who = await requireRole(req, "tulisan:kirim");
  if (!who.ok) return json({ ok: false }, who.status);

  try {
    const { data, error } = await who.db
      .from("posts")
      .select("id, title, content, cover, synopsis, updated_at")
      .eq("author_id", who.userId)
      .eq("status", "draft")
      .order("updated_at", { ascending: false })
      .limit(20);

    if (error) {
      return json({ error: "Database error" }, 503);
    }

    return json({ drafts: data || [] }, 200);
  } catch {
    return json({ error: "Internal error" }, 500);
  }
}

export async function POST(req: Request) {
  await connection();

  const who = await requireRole(req, "tulisan:kirim");
  if (!who.ok) return json({ ok: false }, who.status);

  try {
    const body = await req.json();
    const input = draftSchema.safeParse(body);

    if (!input.success) {
      return json({ error: "Invalid input", details: input.error.flatten() }, 400);
    }
    const why = invalid(input.data);
    if (why) return json({ error: why }, 400);

    const { data, error } = await who.db
      .from("posts")
      .insert({
        author_id: who.userId,
        title: input.data.title,
        content: input.data.content,
        cover: input.data.cover || null,
        synopsis: input.data.synopsis || "",
        status: "draft",
      })
      .select("id, title, updated_at")
      .single();

    if (error) {
      return json({ error: "Failed to save draft" }, 500);
    }

    return json({ ok: true, draft: data }, 201);
  } catch {
    return json({ error: "Internal error" }, 500);
  }
}

export async function PATCH(req: Request) {
  await connection();

  const who = await requireRole(req, "tulisan:kirim");
  if (!who.ok) return json({ ok: false }, who.status);

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id || !z.string().uuid().safeParse(id).success) {
      return json({ error: "id required" }, 400);
    }

    const body = await req.json();
    const input = draftSchema.partial().safeParse(body);

    if (!input.success) {
      return json({ error: "Invalid input" }, 400);
    }
    const why = invalid(input.data);
    if (why) return json({ error: why }, 400);

    const { data, error } = await who.db
      .from("posts")
      .update({
        ...input.data,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("author_id", who.userId)
      .eq("status", "draft")
      .select("id, title, updated_at")
      .single();

    if (error) {
      return json({ error: "Failed to update draft" }, 500);
    }

    return json({ ok: true, draft: data }, 200);
  } catch {
    return json({ error: "Internal error" }, 500);
  }
}