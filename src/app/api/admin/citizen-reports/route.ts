import { connection } from "next/server";
import { staff, answer, fail } from "@/lib/server/curator";
import { z } from "zod";

const decisionSchema = z.object({
  report_id: z.string().uuid(),
  decision: z.enum(["verified", "rejected"]),
  reason: z.string().trim().min(5).max(280).optional(),
});

export async function GET(req: Request) {
  await connection();

  try {
    const user = await staff(req);
    if (!user) return fail(401);
    if (user.editor) return fail(403);

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "pending";

    const { data, error } = await user.db
      .from("citizen_reports")
      .select("id, user_id, region_id, lat_round, lng_round, text, photo_path, status, created_at")
      .eq("status", status)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return fail(503);
    }

    return answer({ reports: data || [] });
  } catch {
    return fail(503);
  }
}

export async function POST(req: Request) {
  await connection();

  try {
    const user = await staff(req);
    if (!user) return fail(401);
    if (user.editor) return fail(403);

    const parsed = decisionSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400);

    const { report_id, decision, reason } = parsed.data;

    const { data: report, error: fetchError } = await user.db
      .from("citizen_reports")
      .select("id, user_id, status")
      .eq("id", report_id)
      .eq("status", "pending")
      .single();

    if (fetchError || !report) return fail(404);

    if (report.user_id === user.actor) {
      return answer({ ok: false, error: "Four-eyes rule: creator cannot moderate own report" }, 403);
    }

    const { data: updated, error: updateError } = await user.db
      .from("citizen_reports")
      .update({ status: decision })
      .eq("id", report_id)
      .eq("status", "pending") // dua moderator bersamaan: hanya keputusan pertama yang berlaku
      .select("id");

    if (updateError) return fail(503);
    if (!updated?.length) return answer({ ok: false, error: "Sudah diputuskan moderator lain" }, 409);

    await user.db.from("audit_log").insert({
      actor_id: user.actor,
      actor_kind: "user",
      action: `citizen_report_${decision}`,
      target: "citizen_reports:" + report_id,
      detail: { decision, reason },
    });

    return answer({ ok: true, status: decision });
  } catch {
    return fail(503);
  }
}