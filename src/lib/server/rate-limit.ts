import { createHash } from "node:crypto";
import { getServiceRoleSupabaseClient } from "./supabase";

/** Batas laju per jam. `ask` untuk pencarian arsip lokal (murah), `ai` untuk endpoint yang memanggil Gemini (berbiaya), `write` untuk kiriman publik. */
const LIMITS = {
  guest: { max: 10, window: 3600 },
  ask: { max: 60, window: 3600 },
  reader: { max: 30, window: 3600 },
  ai: { max: 20, window: 3600 },
  write: { max: 8, window: 3600 },
  once: { max: 1, window: 86400 },
} as const;
export type LimitKind = keyof typeof LIMITS;
export type RateResult = { allowed: boolean; remaining: number; resetAt: number };

// Cadangan per instance bila database tidak terjangkau: tetap membatasi, hanya tidak dibagi antar instance.
const local = new Map<string, { count: number; reset: number }>();
function localHit(key: string, max: number, windowS: number): RateResult {
  const now = Date.now();
  if (local.size > 5000) for (const [k, v] of local) if (v.reset < now) local.delete(k);
  const cur = local.get(key);
  const e = !cur || cur.reset < now ? { count: 1, reset: now + windowS * 1000 } : { count: cur.count + 1, reset: cur.reset };
  local.set(key, e);
  return { allowed: e.count <= max, remaining: Math.max(max - e.count, 0), resetAt: e.reset };
}

/**
 * Satu panggilan atomik ke fungsi `ankara_hit` (migrasi 015): aman dari balapan antar instance serverless.
 * Kunci disimpan sebagai hash, jadi alamat IP tidak tersimpan di database.
 */
export async function checkRateLimit(identifier: string, kind: LimitKind = "guest", scope = ""): Promise<RateResult> {
  const { max, window } = LIMITS[kind];
  const key = `${kind}:${scope}:` + createHash("sha256").update(identifier).digest("hex").slice(0, 32);
  try {
    const { data, error } = await getServiceRoleSupabaseClient().rpc("ankara_hit" as never, { k: key, max_hits: max, window_s: window } as never);
    const row = (data as unknown as { allowed: boolean; remaining: number; reset_at: string }[] | null)?.[0];
    if (error || !row) return localHit(key, max, window);
    return { allowed: row.allowed, remaining: row.remaining, resetAt: new Date(row.reset_at).getTime() };
  } catch {
    return localHit(key, max, window);
  }
}

/** Jawaban 429 standar dengan Retry-After. */
export function tooMany(r: RateResult, message = "Terlalu banyak permintaan. Coba lagi nanti.") {
  const retry = Math.max(1, Math.ceil((r.resetAt - Date.now()) / 1000));
  return Response.json({ error: { code: "RATE_LIMITED", message } }, { status: 429, headers: { "Retry-After": String(retry), "Cache-Control": "no-store" } });
}

export function getClientIdentifier(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : req.headers.get("x-real-ip") || "unknown";
  return ip;
}
