/** Donatur mengunggah bukti transfer (gambar). Status → menunggu verifikasi. Bukti hanya dilihat staf. */
import { z } from "zod";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
import { hashToken, rasterDataUrl } from "@/lib/server/donasi";

const input = z.object({ kode: z.string().regex(/^AK-[A-Z0-9]{6}$/), t: z.string().min(16).max(64), proof: z.string().max(2_100_000) });
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > 2_300_000) return Response.json({ ok: false, error: "Berkas terlalu besar (maks 1,5 MB)." }, { status: 413 });
  const p = input.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ ok: false, error: "isian tidak valid" }, { status: 400 });
  const proof = rasterDataUrl(p.data.proof);
  if (!proof) return Response.json({ ok: false, error: "Bukti harus foto JPG/PNG/WebP maksimal 1,5 MB." }, { status: 400 });
  const db = getServiceRoleSupabaseClient();
  const { data: d } = await db.from("donations").select("id,access_hash,status,kind").eq("code", p.data.kode).maybeSingle();
  if (!d || d.access_hash !== hashToken(p.data.t)) return Response.json({ ok: false }, { status: 404 });
  if (!["menunggu_bayar", "menunggu_verifikasi", "kedaluwarsa"].includes(d.status)) return Response.json({ ok: false, error: "Donasi ini sudah diproses." }, { status: 409 });
  const { error } = await db.from("donations").update({ proof, status: "menunggu_verifikasi", updated_at: new Date().toISOString() }).eq("id", d.id).in("status", ["menunggu_bayar", "menunggu_verifikasi", "kedaluwarsa"]);
  if (!error) await db.from("audit_donasi").insert({ action: "unggah_bukti", entity: "donation", entity_id: p.data.kode, detail: {} });
  return Response.json({ ok: !error }, { status: error ? 500 : 200 });
}
