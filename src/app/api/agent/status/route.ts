import { requireRole } from "@/lib/server/roles";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const who = await requireRole(req, "kurasi:lihat");
  if (!who.ok) return json({ ok: false }, who.status);

  try {
    const { data, error } = await who.db
      .from("ankara_current")
      .select("region, version, status, note, created_at")
      .order("created_at", { ascending: false });

    if (error) return json({ ok: false, error: "Database error" }, 503);

    const { data: logs } = await who.db
      .from("ankara_log")
      .select("region, version, status, actor, reason, created_at")
      .order("created_at", { ascending: false })
      .limit(10);

    return json({ current: data || [], logs: logs || [] });
  } catch {
    return json({ ok: false, error: "Internal error" }, 503);
  }
}