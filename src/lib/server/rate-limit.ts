import { getServiceRoleSupabaseClient } from "./supabase";

const LIMITS = {
  guest: { max: 10, window: 3600000 },
  reader: { max: 30, window: 3600000 },
};

export async function checkRateLimit(identifier: string, role: "guest" | "reader" = "guest"): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const db = getServiceRoleSupabaseClient();
  const now = Date.now();
  const limit = LIMITS[role];

  try {
    await db.from("rate_limits").delete().lt("reset_at", new Date(now).toISOString());

    const { data: existing } = await db
      .from("rate_limits")
      .select("count, reset_at")
      .eq("id", `${role}:${identifier}`)
      .single();

    if (!existing || new Date(existing.reset_at).getTime() < now) {
      const resetAt = now + limit.window;
      await db.from("rate_limits").upsert({
        id: `${role}:${identifier}`,
        count: 1,
        reset_at: new Date(resetAt).toISOString(),
        updated_at: new Date(now).toISOString(),
      });
      return { allowed: true, remaining: limit.max - 1, resetAt };
    }

    const resetAt = new Date(existing.reset_at).getTime();

    if (existing.count >= limit.max) {
      return { allowed: false, remaining: 0, resetAt };
    }

    await db.from("rate_limits").update({
      count: existing.count + 1,
      updated_at: new Date(now).toISOString(),
    }).eq("id", `${role}:${identifier}`);

    return { allowed: true, remaining: limit.max - existing.count - 1, resetAt };
  } catch {
    return { allowed: true, remaining: limit.max - 1, resetAt: now + limit.window };
  }
}

export function getClientIdentifier(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : req.headers.get("x-real-ip") || "unknown";
  return ip;
}