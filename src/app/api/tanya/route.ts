import { z } from "zod";
import { tanya } from "@/lib/server/tanya";
import { checkRateLimit, getClientIdentifier, tooMany } from "@/lib/server/rate-limit";

const input = z.object({ q: z.string().trim().min(2).max(300), deep: z.boolean().default(false) });
const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

export const maxDuration = 40;
export async function POST(req: Request) {
  const identifier = getClientIdentifier(req);
  const limit = await checkRateLimit(identifier, "ai", "tanya");

  if (!limit.allowed) return tooMany(limit);

  const p = input.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ ok: false }, 400);
  const { q, deep } = p.data;
  return json(await tanya(q, deep));
}
