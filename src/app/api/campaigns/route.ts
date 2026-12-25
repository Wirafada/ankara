import { connection } from "next/server";
import { requireRole } from "@/lib/server/roles";
import { getServerSupabaseClient } from "@/lib/server/supabase";
import { z } from "zod";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

const createSchema = z.object({
  title: z.string().trim().min(10).max(140),
  description: z.string().trim().min(20).max(1000),
  region_id: z.string().min(1),
  entry_id: z.string().uuid(),
  target_amount: z.number().int().positive().optional(),
});

export async function GET(req: Request) {
  await connection();

  const { searchParams } = new URL(req.url);
  const q = z.object({ region: z.string().max(40).optional(), status: z.enum(["active", "completed"]).default("active") })
    .safeParse({ region: searchParams.get("region") ?? undefined, status: searchParams.get("status") ?? undefined });
  if (!q.success) return json({ error: "Invalid params" }, 400);
  const { region, status } = q.data;

  try {
    const db = getServerSupabaseClient();
    let query = db
      .from("campaigns")
      .select("id, title, description, region_id, entry_id, target_amount, current_amount, status, created_at");

    if (region) {
      query = query.eq("region_id", region);
    }

    if (status) {
      query = query.eq("status", status);
    }

    query = query.order("created_at", { ascending: false }).limit(50);

    const { data, error } = await query;

    if (error) {
      return json({ error: "Database error" }, 503);
    }

    return Response.json({ campaigns: data || [] }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
  } catch {
    return json({ error: "Internal error" }, 500);
  }
}

export async function POST(req: Request) {
  const who = await requireRole(req, "kurasi:ajukan");
  if (!who.ok) return json({ ok: false }, who.status);

  try {
    const body = await req.json();
    const input = createSchema.safeParse(body);

    if (!input.success) {
      return json({ error: "Invalid input", details: input.error.flatten() }, 400);
    }

    const { data: entry } = await who.db
      .from("entries")
      .select("id, status, credibility")
      .eq("id", input.data.entry_id)
      .maybeSingle();

    if (!entry || entry.status !== "approved" || !["A", "B"].includes(entry.credibility)) {
      return json({ error: "Entry must be approved with credibility A or B" }, 400);
    }

    const { data, error } = await who.db
      .from("campaigns")
      .insert({
        ...input.data,
        created_by: who.userId,
        status: "draft",
      })
      .select("id, title, status, created_at")
      .single();

    if (error) {
      return json({ error: "Failed to create campaign" }, 500);
    }

    return json({ ok: true, campaign: data }, 201);
  } catch {
    return json({ error: "Internal error" }, 500);
  }
}