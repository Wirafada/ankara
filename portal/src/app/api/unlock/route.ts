import { COOKIE, checkKey, configured, issue } from "@/lib/auth";

const attempts = new Map<string, { n: number; until: number }>();

export async function POST(req: Request) {
  if (!configured()) return Response.json({ error: "PORTAL_ACCESS_KEY belum diatur di server." }, { status: 503 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";
  const now = Date.now();
  const a = attempts.get(ip);
  if (a && a.n >= 8 && a.until > now) return Response.json({ error: "Terlalu banyak percobaan. Coba lagi 10 menit lagi." }, { status: 429 });
  const body = await req.json().catch(() => null) as { key?: unknown } | null;
  const key = typeof body?.key === "string" ? body.key.slice(0, 200) : "";
  if (!checkKey(key)) {
    attempts.set(ip, { n: (a && a.until > now ? a.n : 0) + 1, until: now + 10 * 60 * 1000 });
    return Response.json({ error: "Kunci akses salah." }, { status: 401 });
  }
  attempts.delete(ip);
  const { value, maxAge } = issue();
  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`,
    },
  });
}
