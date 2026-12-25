import { connection } from "next/server";
import { requireRole } from "@/lib/server/roles";
import { z } from "zod";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

const updateSchema = z.object({
  current_amount: z.number().int().min(0).optional(),
  status: z.enum(["draft", "active", "completed", "cancelled"]).optional(),
});

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  await connection();

  const who = await requireRole(req, "kurasi:ajukan");
  if (!who.ok) return json({ ok: false }, who.status);

  const { id } = await context.params;

  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return json({ error: "Invalid ID" }, 400);
  }

  try {
    const body = await req.json();
    const input = updateSchema.safeParse(body);

    if (!input.success) {
      return json({ error: "Invalid input", details: input.error.flatten() }, 400);
    }

    const { data: campaign, error: fetchError } = await who.db
      .from("campaigns")
      .select("id, created_by, current_amount, target_amount")
      .eq("id", id)
      .single();

    if (fetchError || !campaign) {
      return json({ error: "Campaign not found" }, 404);
    }

    if (campaign.created_by !== who.userId) {
      const { data: profile } = await who.db
        .from("profiles")
        .select("role")
        .eq("id", who.userId)
        .single();

      if (!profile || !["moderator", "admin"].includes(profile.role)) {
        return json({ error: "Unauthorized" }, 403);
      }
    }

    // Empat mata: kampanye tidak boleh diaktifkan oleh pembuatnya sendiri.
    if (input.data.status === "active" && campaign.created_by === who.userId) {
      return json({ error: "Kampanye harus diaktifkan oleh moderator lain" }, 403);
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (input.data.current_amount !== undefined) {
      updates.current_amount = input.data.current_amount;
      
      if (campaign.target_amount && input.data.current_amount >= campaign.target_amount) {
        updates.status = "completed";
      }
    }

    if (input.data.status !== undefined) {
      updates.status = input.data.status;
    }

    const { data, error } = await who.db
      .from("campaigns")
      .update(updates)
      .eq("id", id)
      .select("id, title, current_amount, target_amount, status, updated_at")
      .single();

    if (error) {
      return json({ error: "Failed to update campaign" }, 500);
    }

    await who.db.from("audit_log").insert({
      actor_id: who.userId,
      actor_kind: "user",
      action: "campaign_updated",
      target: "campaigns:" + id,
      detail: input.data,
    });

    return json({ ok: true, campaign: data }, 200);
  } catch {
    return json({ error: "Internal error" }, 500);
  }
}