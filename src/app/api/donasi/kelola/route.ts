/** Konsol staf donasi. Admin & pemeriksa: verifikasi, catat donasi manual, rekening/QRIS, program, rekap, log.
 *  Penyelenggara: hanya mengajukan laporan penyaluran. Semua perubahan uang lewat fungsi database berlog audit. */
import { connection } from "next/server";
import { z } from "zod";
import { requireRole, type Allowed } from "@/lib/server/roles";
import { hashToken, newCode, newToken, programTotals, rasterDataUrl } from "@/lib/server/donasi";
import { MAX_AMOUNT, MAX_BOOKS, MIN_AMOUNT } from "@/lib/donasi";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });
async function who(req: Request): Promise<Allowed | null> {
  for (const p of ["donasi:kelola", "penyaluran:ajukan"] as const) { const w = await requireRole(req, p); if (w.ok) return w; }
  return null;
}
const money = (w: Allowed) => w.role === "admin" || w.role === "reviewer";
const log = (w: Allowed, action: string, entity: string, id: string, detail: object = {}) => w.db.from("audit_donasi").insert({ actor: w.userId, action, entity, entity_id: id, detail });

export async function GET(req: Request) {
  await connection();
  const w = await who(req);
  if (!w) return json({ ok: false }, 401);
  const u = new URL(req.url), tab = u.searchParams.get("tab") ?? "donasi";
  if (tab !== "penyaluran" && !money(w)) return json({ ok: false }, 403);
  const db = w.db;
  if (tab === "donasi") {
    // Tandai janji kedaluwarsa (tanpa bukti) supaya antrean bersih.
    await db.from("donations").update({ status: "kedaluwarsa", updated_at: new Date().toISOString() }).eq("status", "menunggu_bayar").lt("expires_at", new Date().toISOString());
    const { data } = await db.from("donations").select("id,code,program,kind,amount,unique_add,books,book_note,method,source,donor_name,donor_contact,show_name,message,status,created_by,created_at,expires_at,proof,channel")
      .in("status", ["menunggu_bayar", "menunggu_verifikasi"]).order("created_at").limit(200);
    return json({ me: w.userId, role: w.role, rows: (data ?? []).map(({ proof, ...r }) => ({ ...r, hasProof: !!proof })) });
  }
  if (tab === "bukti") {
    const id = z.string().uuid().safeParse(u.searchParams.get("id"));
    if (!id.success) return json({ ok: false }, 400);
    const { data } = await db.from("donations").select("proof").eq("id", id.data).maybeSingle();
    return json({ proof: data?.proof ?? null });
  }
  if (tab === "riwayat") {
    const { data } = await db.from("donations").select("id,code,program,kind,amount,unique_add,books,method,source,donor_name,donor_contact,show_name,status,received_amount,received_books,verified_by,verified_at,reason,created_at").not("status", "in", "(menunggu_bayar,menunggu_verifikasi)").order("updated_at", { ascending: false }).limit(300);
    if (u.searchParams.get("format") === "csv") {
      const head = ["kode", "program", "jenis", "metode", "sumber", "nama", "kontak", "status", "dijanjikan_rp", "kode_unik", "diterima_rp", "buku_dijanjikan", "buku_diterima", "diverifikasi", "alasan"];
      const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`;
      const body = (data ?? []).map(r => [r.code, r.program, r.kind, r.method, r.source, r.donor_name, r.donor_contact, r.status, r.amount, r.unique_add, r.received_amount, r.books, r.received_books, r.verified_at, r.reason].map(esc).join(","));
      await log(w, "ekspor", "donation", "csv", { rows: body.length });
      return new Response([head.join(","), ...body].join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="ankara-donasi-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
    }
    return json({ rows: data ?? [] });
  }
  if (tab === "penyaluran") {
    let q = db.from("distributions").select("id,program,title,occurred,amount,books,recipient,location,description,photos,status,created_by,reviewed_by,reason,created_at").order("created_at", { ascending: false }).limit(100);
    if (!money(w)) q = q.eq("created_by", w.userId);
    const { data } = await q;
    return json({ me: w.userId, role: w.role, rows: data ?? [] });
  }
  if (tab === "rekening") {
    const { data } = await db.from("payment_channels").select("id,kind,label,bank_name,account_name,account_number,partner_url,note,status,created_by,activated_by,activated_at,created_at,qris_image").order("created_at", { ascending: false });
    return json({ me: w.userId, rows: data ?? [] });
  }
  if (tab === "program") {
    const [{ data }, totals] = await Promise.all([db.from("programs").select("*").order("sort"), programTotals(db).catch(() => null)]);
    return json({ rows: data ?? [], totals });
  }
  if (tab === "rekap") {
    const totals = await programTotals(db).catch(() => null);
    const { data } = await db.from("donations").select("program,method,status,received_amount,received_books,verified_at").eq("status", "terverifikasi").limit(10000);
    const byMethod: Record<string, number> = {}, byDay: Record<string, number> = {};
    for (const r of data ?? []) { byMethod[r.method] = (byMethod[r.method] ?? 0) + Number(r.received_amount ?? 0); const d = String(r.verified_at).slice(0, 10); byDay[d] = (byDay[d] ?? 0) + Number(r.received_amount ?? 0); }
    return json({ totals, byMethod, byDay });
  }
  if (tab === "log") {
    const { data } = await db.from("audit_donasi").select("at,actor,action,entity,entity_id,detail").order("at", { ascending: false }).limit(200);
    return json({ rows: data ?? [] });
  }
  return json({ ok: false }, 400);
}

const photo = z.string().max(1_400_000);
const act = z.discriminatedUnion("action", [
  z.object({ action: z.literal("verify"), id: z.string().uuid(), decision: z.enum(["terverifikasi", "ditolak"]), amount: z.number().int().positive().max(MAX_AMOUNT * 2).optional(), books: z.number().int().min(0).max(MAX_BOOKS * 10).optional(), reason: z.string().trim().max(300).optional() }),
  z.object({ action: z.literal("manual"), program: z.string().regex(/^[a-z0-9-]{3,40}$/), kind: z.enum(["dana", "buku"]), amount: z.number().int().min(1).max(MAX_AMOUNT).optional(), books: z.number().int().min(1).max(MAX_BOOKS).optional(),
    method: z.enum(["tunai", "bank", "qris", "barang"]), donorName: z.string().trim().max(80).optional(), donorContact: z.string().trim().max(120).optional(), showName: z.boolean().default(false), message: z.string().trim().max(280).optional(), reference: z.string().trim().min(4).max(120), proof: z.string().max(2_100_000).optional() }),
  z.object({ action: z.literal("channel_create"), kind: z.enum(["bank", "qris", "mitra"]), label: z.string().trim().min(3).max(80), bank_name: z.string().trim().max(60).optional(), account_name: z.string().trim().max(80).optional(),
    account_number: z.string().trim().regex(/^[0-9 -]{6,30}$/).optional(), qris_image: z.string().max(1_400_000).optional(), partner_url: z.string().url().startsWith("https://").optional(), note: z.string().trim().max(300).optional() }),
  z.object({ action: z.literal("channel_activate"), id: z.string().uuid() }),
  z.object({ action: z.literal("channel_disable"), id: z.string().uuid() }),
  z.object({ action: z.literal("program_update"), slug: z.string().regex(/^[a-z0-9-]{3,40}$/), status: z.enum(["pratinjau", "buka", "tutup"]), target_amount: z.number().int().positive().nullable(), target_books: z.number().int().positive().nullable(), book_dropoff: z.string().trim().max(300).nullable() }),
  z.object({ action: z.literal("distribution_create"), program: z.string().regex(/^[a-z0-9-]{3,40}$/), title: z.string().trim().min(5).max(140), occurred: z.iso.date(), amount: z.number().int().min(0).max(1_000_000_000), books: z.number().int().min(0).max(100_000),
    recipient: z.string().trim().min(3).max(140), location: z.string().trim().min(3).max(140), description: z.string().trim().min(20).max(2000), photos: z.array(z.object({ src: photo, caption: z.string().trim().max(160).default("") })).min(1).max(8) }),
  z.object({ action: z.literal("distribution_review"), id: z.string().uuid(), decision: z.enum(["disetujui", "ditolak"]), reason: z.string().trim().min(5).max(300) }),
]);

export async function POST(req: Request) {
  const w = await who(req);
  if (!w) return json({ ok: false }, 401);
  if (Number(req.headers.get("content-length") ?? 0) > 12_000_000) return json({ ok: false, error: "terlalu besar" }, 413);
  const p = act.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ ok: false, error: p.error.issues[0]?.message ?? "isian tidak valid" }, 400);
  const a = p.data, db = w.db;
  const need = (ok: boolean) => ok ? null : json({ ok: false, error: "Peranmu tidak boleh melakukan ini." }, 403);

  if (a.action === "verify") {
    const deny = need(money(w)); if (deny) return deny;
    if (a.decision === "ditolak" && (!a.reason || a.reason.length < 5)) return json({ ok: false, error: "Tulis alasan penolakan." }, 400);
    const { data, error } = await db.rpc("ankara_donation_decide", { d: a.id, actor: w.userId, decision: a.decision, got_amount: a.amount ?? null, got_books: a.books ?? null, why: a.reason ?? null });
    return error || data !== true ? json({ ok: false, error: "Ditolak sistem: sudah diproses, kamu pencatatnya sendiri, atau nominal belum diisi." }, 409) : json({ ok: true });
  }
  if (a.action === "manual") {
    const deny = need(money(w)); if (deny) return deny;
    if (a.kind === "dana" && (!a.amount || a.amount < MIN_AMOUNT && a.method !== "tunai")) return json({ ok: false, error: "Nominal wajib diisi." }, 400);
    if (a.kind === "buku" && !a.books) return json({ ok: false, error: "Jumlah buku wajib diisi." }, 400);
    const proof = a.proof ? rasterDataUrl(a.proof) : null;
    if (a.proof && !proof) return json({ ok: false, error: "Bukti harus foto JPG/PNG/WebP ≤1,5 MB." }, 400);
    const code = newCode();
    const { error } = await db.from("donations").insert({ code, access_hash: hashToken(newToken()), program: a.program, kind: a.kind, amount: a.kind === "dana" ? a.amount : null, books: a.kind === "buku" ? a.books : null,
      method: a.kind === "buku" ? "barang" : a.method, source: "manual", donor_name: a.donorName || null, donor_contact: a.donorContact || null, show_name: a.showName && !!a.donorName, message: a.message || null,
      proof, status: "menunggu_verifikasi", created_by: w.userId, idempotency: crypto.randomUUID(), book_note: "Referensi: " + a.reference });
    if (error) return json({ ok: false, error: "Gagal menyimpan." }, 500);
    await log(w, "catat_manual", "donation", code, { program: a.program, kind: a.kind, amount: a.amount ?? null, books: a.books ?? null, reference: a.reference });
    return json({ ok: true, code });
  }
  if (a.action === "channel_create") {
    const deny = need(money(w)); if (deny) return deny;
    const qris = a.qris_image ? rasterDataUrl(a.qris_image, 1_000_000) : null;
    if (a.kind === "qris" && !qris) return json({ ok: false, error: "Unggah gambar QRIS (PNG/JPG/WebP)." }, 400);
    const { data, error } = await db.from("payment_channels").insert({ kind: a.kind, label: a.label, bank_name: a.bank_name || null, account_name: a.account_name || null, account_number: a.account_number || null,
      qris_image: qris, partner_url: a.partner_url || null, note: a.note || null, created_by: w.userId }).select("id").single();
    if (error) return json({ ok: false, error: "Data rekening tidak lengkap (bank: nama bank, nama pemilik, nomor; QRIS: gambar + nama merchant; mitra: tautan https)." }, 400);
    await log(w, "buat", "channel", data.id, { label: a.label, kind: a.kind, account_number: a.account_number ?? null });
    return json({ ok: true, id: data.id });
  }
  if (a.action === "channel_activate") {
    const deny = need(money(w)); if (deny) return deny;
    const { data, error } = await db.rpc("ankara_channel_activate", { c: a.id, actor: w.userId });
    return error || data !== true ? json({ ok: false, error: "Hanya staf lain (bukan pembuat) yang bisa mengaktifkan." }, 409) : json({ ok: true });
  }
  if (a.action === "channel_disable") {
    const deny = need(money(w)); if (deny) return deny;
    const { error } = await db.from("payment_channels").update({ status: "nonaktif" }).eq("id", a.id);
    if (!error) await log(w, "nonaktifkan", "channel", a.id);
    return json({ ok: !error });
  }
  if (a.action === "program_update") {
    const deny = need(w.role === "admin"); if (deny) return deny;
    const { error } = await db.from("programs").update({ status: a.status, target_amount: a.target_amount, target_books: a.target_books, book_dropoff: a.book_dropoff, updated_at: new Date().toISOString() }).eq("slug", a.slug);
    if (!error) await log(w, "ubah_program", "program", a.slug, { status: a.status, target_amount: a.target_amount, target_books: a.target_books });
    return json({ ok: !error });
  }
  if (a.action === "distribution_create") {
    const deny = need(w.role === "admin" || w.role === "organizer"); if (deny) return deny;
    if (a.amount === 0 && a.books === 0) return json({ ok: false, error: "Isi nominal atau jumlah buku yang disalurkan." }, 400);
    const photos = a.photos.map(x => ({ src: rasterDataUrl(x.src, 1_000_000), caption: x.caption }));
    if (photos.some(x => !x.src)) return json({ ok: false, error: "Foto harus JPG/PNG/WebP ≤1 MB (diperkecil otomatis)." }, 400);
    const { data, error } = await db.from("distributions").insert({ program: a.program, title: a.title, occurred: a.occurred, amount: a.amount, books: a.books, recipient: a.recipient, location: a.location, description: a.description, photos, created_by: w.userId }).select("id").single();
    if (error) return json({ ok: false, error: "Gagal menyimpan laporan." }, 500);
    await log(w, "ajukan", "distribution", data.id, { program: a.program, amount: a.amount, books: a.books });
    return json({ ok: true, id: data.id });
  }
  if (a.action === "distribution_review") {
    const deny = need(money(w)); if (deny) return deny;
    const { data, error } = await db.rpc("ankara_distribution_review", { x: a.id, actor: w.userId, decision: a.decision, why: a.reason });
    return error || data !== true ? json({ ok: false, error: "Ditolak sistem: kamu pengunggahnya, sudah diputuskan, atau melebihi saldo program." }, 409) : json({ ok: true });
  }
  return json({ ok: false }, 400);
}
