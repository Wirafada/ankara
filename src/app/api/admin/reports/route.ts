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
      .select("id, recipient, subject, body, status, created_at, created_by")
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

    const { data: result, error } = await user.db.rpc("ankara_approve_report", {
      p_approval_id: approval_id,
      p_actor_id: user.actor,
      p_decision: decision,
      p_reason: reason || null,
    });

    if (error) return fail(503);

    if (!result || typeof result !== "object" || !("ok" in result)) {
      return fail(503);
    }

    const resultObj = result as { ok: boolean; error?: string; status?: string; message?: string };

    if (!resultObj.ok) {
      if (resultObj.error?.includes("Four-eyes")) {
        return answer({ ok: false, error: resultObj.error }, 403);
      }
      if (resultObj.error?.includes("not found")) {
        return fail(404);
      }
      return fail(400);
    }

    return answer({ 
      ok: true, 
      status: resultObj.status, 
      message: resultObj.message 
    });
  } catch {
    return fail(503);
  }
}