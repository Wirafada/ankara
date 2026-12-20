import { authed, deny } from "@/lib/auth";
import { endpoints } from "@config";
import { z } from "zod";

// Hanya meneruskan ke aplikasi target dan hanya untuk endpoint yang terdokumentasi (bukan proxy bebas).
const req = z.object({ id: z.string(), body: z.unknown().optional(), token: z.string().max(4000).optional() }).strict();

export async function POST(request: Request) {
  if (!(await authed())) return deny();
  const parsed = req.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Permintaan tidak valid." }, { status: 400 });
  const ep = endpoints.find(e => e.id === parsed.data.id);
  if (!ep) return Response.json({ error: "Endpoint tidak dikenal." }, { status: 404 });
  const base = process.env.PORTAL_TARGET_URL || "https://ankara-nusantara.vercel.app";
  const started = Date.now();
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (ep.method === "POST") headers["Content-Type"] = "application/json";
    if (parsed.data.token) headers.Authorization = `Bearer ${parsed.data.token}`;
    const res = await fetch(base + ep.path, {
      method: ep.method, headers, cache: "no-store", redirect: "manual",
      body: ep.method === "POST" ? JSON.stringify(parsed.data.body ?? {}) : undefined,
      signal: AbortSignal.timeout(15000),
    });
    const text = (await res.text()).slice(0, 200000);
    let body: unknown = text;
    try { body = JSON.parse(text); } catch { /* bukan JSON */ }
    return Response.json({ status: res.status, ms: Date.now() - started, url: base + ep.path, body });
  } catch {
    return Response.json({ status: 0, ms: Date.now() - started, url: base + ep.path, body: "Tidak terjangkau / waktu habis" });
  }
}
