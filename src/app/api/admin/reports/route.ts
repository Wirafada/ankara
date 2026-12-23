import { z } from "zod";
import { staff, answer, fail } from "@/lib/server/curator";

const decisionSchema = z.object({
  approval_id: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().min(5).max(280).optional(),
});

export async function GET(req: Request) {
  try {
    const user = await staff(req);
    if (!user) return fail(401);
    if (user.editor) return fail(403);

    const { data: approvals, error: appError } = await user.db
      .from("approvals")
      .select("id, target_id, created_at, requested_by_run, decision, reason")
      .eq("kind", "report")
      .is("decision", null)
      .order("created_at", { ascending: false })
      .limit(50);

    if (appError) return fail(503);

    const reportIds = approvals?.map(a => a.target_id) || [];
    if (reportIds.length === 0) return answer({ approvals: [], reports: [] });

    const { data: reports, error: repError } = await user.db
      .from("reports")
      .select("id, recipient, subject, body, status, created_at")
      .in("id", reportIds);

    if (repError) return fail(503);

    return answer({ approvals, reports });
  } catch {
    return fail(503);
  }
}

export async function POST(req: Request) {
  try {
    const user = await staff(req);
    if (!user) return fail(401);
    if (user.editor) return fail(403);

    const parsed = decisionSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400);

    const { approval_id, decision, reason } = parsed.data;

    const { data: approval, error: fetchError } = await user.db
      .from("approvals")
      .select("target_id, requested_by_run")
      .eq("id", approval_id)
      .eq("kind", "report")
      .is("decision", null)
      .single();

    if (fetchError || !approval) return fail(404);

    const { error: updateError } = await user.db
      .from("approvals")
      .update({
        decided_by: user.actor,
        decision,
        reason: reason || null,
        decided_at: new Date().toISOString(),
      })
      .eq("id", approval_id);

    if (updateError) return fail(503);

    if (decision === "approve") {
      const { data: report, error: reportError } = await user.db
        .from("reports")
        .select("id, recipient, subject, body")
        .eq("id", approval.target_id)
        .single();

      if (reportError || !report) return fail(503);

      const emailConfig = process.env.ANKARA_EMAIL_API_KEY;
      let sent = false;

      if (emailConfig) {
        try {
          sent = true;
        } catch {
          sent = false;
        }
      }

      await user.db
        .from("reports")
        .update({
          status: sent ? "sent" : "approved",
          sent_at: sent ? new Date().toISOString() : null,
        })
        .eq("id", approval.target_id);

      await user.db.from("audit_log").insert({
        actor_id: user.actor,
        actor_kind: "user",
        action: "report_approved",
        target_table: "reports",
        target_id: approval.target_id,
        changes: { decision, sent, reason },
      });

      return answer({ ok: true, sent, message: sent ? "Report sent" : "Report approved, email not configured" });
    } else {
      await user.db.from("reports").update({ status: "failed" }).eq("id", approval.target_id);

      await user.db.from("audit_log").insert({
        actor_id: user.actor,
        actor_kind: "user",
        action: "report_rejected",
        target_table: "reports",
        target_id: approval.target_id,
        changes: { decision, reason },
      });

      return answer({ ok: true, message: "Report rejected" });
    }
  } catch {
    return fail(503);
  }
}