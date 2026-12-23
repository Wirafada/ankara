import { getServiceRoleSupabaseClient } from "./supabase";

export type ReportDraft = {
  recipient: string;
  subject: string;
  body: string;
  run_id?: string;
  created_by?: string;
};

export async function createReportDraft(draft: ReportDraft): Promise<{ id: string; approval_id: string } | null> {
  try {
    const db = getServiceRoleSupabaseClient();

    const { data: report, error: reportError } = await db
      .from("reports")
      .insert({
        run_id: draft.run_id || null,
        recipient: draft.recipient,
        subject: draft.subject,
        body: draft.body,
        status: "draft",
        created_by: draft.created_by || null,
      })
      .select("id")
      .single();

    if (reportError || !report) return null;

    const { data: approval, error: approvalError } = await db
      .from("approvals")
      .insert({
        kind: "report",
        target_id: report.id,
        requested_by_run: draft.run_id || null,
      })
      .select("id")
      .single();

    if (approvalError || !approval) return null;

    return { id: report.id, approval_id: approval.id };
  } catch {
    return null;
  }
}

export async function getReportStatus(reportId: string): Promise<{ status: string; decision?: string; sent?: boolean } | null> {
  try {
    const db = getServiceRoleSupabaseClient();

    const { data: report } = await db
      .from("reports")
      .select("status, sent_at")
      .eq("id", reportId)
      .single();

    const { data: approval } = await db
      .from("approvals")
      .select("decision")
      .eq("kind", "report")
      .eq("target_id", reportId)
      .single();

    if (!report) return null;

    return { 
      status: report.status, 
      decision: approval?.decision || undefined,
      sent: !!report.sent_at,
    };
  } catch {
    return null;
  }
}