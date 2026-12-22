/** Ruang tulis · kirim & daftar tulisan milik sendiri.
 *  POST: buat/ubah tulisan → selalu berstatus "review" sampai moderator menerbitkan (gerbang persetujuan manusia).
 *  GET:  daftar tulisan milik pengguna yang masuk. */
import { z } from "zod";
import { requireRole } from "@/lib/server/roles";
import { allowedImage, checkDoc } from "@/lib/tulisan/schema";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });
const input = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(140),
  synopsis: z.string().trim().max(400).optional().default(""),
  cover: z.string().max(2_000_000).optional().default(""),
  coverAlt: z.string().max(160).optional().default(""),
  coverCredit: z.string().max(240).optional().default(""),
  content: z.record(z.string(), z.unknown()),
  font: z.enum(["serif", "sans", "mono", "klasik"]).default("serif"),
  aspect: z.enum(["cuaca", "hutan", "air", "satwa", "sosial", "ekonomi"]).nullable().optional(),
  region: z.string().max(80).nullable().optional(),
  adsMode: z.enum(["none", "personal", "donasi", "platform"]).default("platform"),
  donationTarget: z.string().max(40).nullable().optional(),
});

export async function GET(req: Request) {
  const who = await requireRole(req, "tulisan:kirim");
  if (!who.ok) return json({ ok: false }, who.status);
  const [{ data }, { data: me }] = await Promise.all([
    who.db.from("posts").select("id,title,status,review_note,updated_at,published_at,ads_mode,ad_views,words").eq("author_id", who.userId).order("updated_at", { ascending: false }).limit(50),
    who.db.from("profiles").select("verified_writer,display_name").eq("id", who.userId).maybeSingle(),
  ]);
  return json({ posts: data ?? [], verified: !!me?.verified_writer, name: me?.display_name ?? "" });
}

export async function POST(req: Request) {
  const who = await requireRole(req, "tulisan:kirim");
  if (!who.ok) return json({ ok: false }, who.status);
  if (Number(req.headers.get("content-length") ?? 0) > 6_000_000) return json({ ok: false, error: "terlalu besar" }, 413);
  const p = input.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ ok: false, error: "isian tidak valid" }, 400);
  const d = p.data;
  let words = 0;
  try { words = checkDoc(d.content).words; } catch (e) { return json({ ok: false, error: (e as Error).message }, 400); }
  if (words < 30) return json({ ok: false, error: "tulisan minimal 30 kata" }, 400);
  if (d.cover && !allowedImage(d.cover)) return json({ ok: false, error: "sampul tidak diizinkan" }, 400);
  const { data: me } = await who.db.from("profiles").select("verified_writer").eq("id", who.userId).maybeSingle();
  // Penulis belum terverifikasi: iklan platform (UMKM mitra). Terverifikasi: bebas pilih tanpa iklan / pribadi / donasi.
  const adsMode = me?.verified_writer ? (d.adsMode === "platform" ? "none" : d.adsMode) : "platform";
  const row = {
    author_id: who.userId, title: d.title, synopsis: d.synopsis || null, cover: d.cover || null, cover_alt: d.coverAlt || null,
    cover_credit: d.coverCredit || null, content: d.content, font: d.font, aspect: d.aspect ?? null, region: d.region ?? null, words,
    ads_mode: adsMode, donation_target: adsMode === "donasi" ? d.donationTarget ?? null : null,
    status: "review", review_note: null, updated_at: new Date().toISOString(),
  };
  if (d.id) {
    const { data: old } = await who.db.from("posts").select("author_id").eq("id", d.id).maybeSingle();
    if (!old) return json({ ok: false }, 404);
    if (old.author_id !== who.userId) return json({ ok: false }, 403);
    const { error } = await who.db.from("posts").update(row).eq("id", d.id);
    return error ? json({ ok: false, error: "gagal menyimpan" }, 500) : json({ ok: true, id: d.id, status: "review", adsMode });
  }
  const { data, error } = await who.db.from("posts").insert(row).select("id").single();
  return error ? json({ ok: false, error: "gagal menyimpan" }, 500) : json({ ok: true, id: data.id, status: "review", adsMode });
}
