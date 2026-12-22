/** Status satu donasi untuk donaturnya (kode + token rahasia dari saat membuat janji). Tidak membuka data pribadi orang lain. */
import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
import { hashToken } from "@/lib/server/donasi";

export async function GET(req: Request) {
  await connection();
  const u = new URL(req.url), code = u.searchParams.get("kode") ?? "", t = u.searchParams.get("t") ?? "";
  if (!/^AK-[A-Z0-9]{6}$/.test(code) || t.length < 16 || t.length > 64) return Response.json({ ok: false }, { status: 404 });
  const db = getServiceRoleSupabaseClient();
  const { data: d } = await db.from("donations").select("code,access_hash,program,kind,amount,unique_add,books,book_note,channel,method,donor_name,show_name,message,status,received_amount,received_books,reason,created_at,verified_at,expires_at,proof").eq("code", code).maybeSingle();
  if (!d || d.access_hash !== hashToken(t)) return Response.json({ ok: false }, { status: 404, headers: { "Cache-Control": "no-store" } });
  const [{ data: ch }, { data: prog }] = await Promise.all([
    d.channel ? db.from("payment_channels").select("kind,label,bank_name,account_name,account_number,qris_image,partner_url,note,status").eq("id", d.channel).maybeSingle() : Promise.resolve({ data: null }),
    db.from("programs").select("title,book_dropoff,region").eq("slug", d.program).maybeSingle(),
  ]);
  // Janji yang lewat batas waktu tanpa bukti ditandai kedaluwarsa (bukti yang sudah diunggah tetap diperiksa staf).
  if (d.status === "menunggu_bayar" && d.expires_at && new Date(d.expires_at) < new Date()) {
    await db.from("donations").update({ status: "kedaluwarsa", updated_at: new Date().toISOString() }).eq("code", code).eq("status", "menunggu_bayar");
    d.status = "kedaluwarsa";
  }
  const { access_hash: _h, proof, ...rest } = d; void _h;
  return Response.json({ ok: true, donation: { ...rest, hasProof: !!proof, total: d.amount ? d.amount + d.unique_add : null }, channel: ch, program: prog }, { headers: { "Cache-Control": "no-store" } });
}
