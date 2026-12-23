import { z } from "zod";
import { createReportDraft } from "@/lib/server/report";
import { checkRateLimit, getClientIdentifier } from "@/lib/server/rate-limit";
import { getServerSupabaseClient } from "@/lib/server/supabase";

const schema = z.object({
  recipient: z.string().email(),
  subject: z.string().trim().min(5).max(200),
  body: z.string().trim().min(20).max(5000),
  run_id: z.string().uuid().optional(),
});

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const identifier = getClientIdentifier(req);
  const limit = await checkRateLimit(identifier, "reader");

  if (!limit.allowed) {
    return json({ error: "Rate limit exceeded", resetAt: limit.resetAt }, 429);
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid input" }, 400);

  const supabase = getServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  const userId = user?.id || null;

  const result = await createReportDraft({ ...parsed.data, created_by: userId || undefined });
  if (!result) return json({ error: "Failed to create report draft" }, 500);

  return json(
    {
      ok: true,
      message: "Report draft created, pending approval",
      report_id: result.id,
      approval_id: result.approval_id,
    },
    201
  );
}