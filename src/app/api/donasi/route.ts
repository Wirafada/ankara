/** Donasi publik.
 *  GET  → program, rekap terverifikasi, metode bayar aktif, pendukung terbaru (hanya yang setuju namanya tampil).
 *  POST → buat janji donasi (uang/buku). Tidak ada uang yang "masuk" di sini: status baru berubah setelah staf
 *         mencocokkan mutasi rekening/QRIS dan memverifikasi (fungsi ankara_donation_decide). */
import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
import { hashToken, ipHash, newCode, newToken, programTotals } from "@/lib/server/donasi";
import { HOLD_HOURS, pledge } from "@/lib/donasi";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  await connection();
  const db = getServiceRoleSupabaseClient();
  try {
    const [{ data: programs, error }, { data: channels }, { data: recent }, totals] = await Promise.all([
      db.from("programs").select("*").order("sort"),
      db.from("payment_channels").select("id,kind,label,bank_name,account_name,account_number,qris_image,partner_url,note").eq("status", "aktif").order("created_at"),
      db.from("donations").select("program,kind,donor_name,show_name,message,verified_at,received_books").eq("status", "terverifikasi").order("verified_at", { ascending: false }).limit(12),
      programTotals(db),
    ]);
    if (error) throw error;
    return json({ programs, totals, channels: channels ?? [],
      recent: (recent ?? []).map(r => ({ program: r.program, kind: r.kind, name: r.show_name && r.donor_name ? r.donor_name : "Anonim", message: r.show_name ? r.message : null, at: r.verified_at, books: r.received_books })) });
  } catch { return json({ programs: null }, 503); }
}

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > 4000) return json({ ok: false, error: "permintaan terlalu besar" }, 413);
  const p = pledge.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ ok: false, error: p.error.issues[0]?.message ?? "isian tidak valid" }, 400);
  const d = p.data, db = getServiceRoleSupabaseClient(), ip = ipHash(req);

  // Kirim ulang dengan kunci yang sama (mis. klik dua kali / jaringan putus) → kembalikan janji yang sama, bukan dobel.
  const { data: same } = await db.from("donations").select("code,status").eq("idempotency", d.idempotency).maybeSingle();
  if (same) return json({ ok: false, error: "Janji ini sudah dibuat. Buka halaman status dengan kode " + same.code + "." }, 409);

  const { count } = await db.from("donations").select("id", { count: "exact", head: true }).eq("ip_hash", ip).gte("created_at", new Date(Date.now() - 3600_000).toISOString());
  if ((count ?? 0) >= 10) return json({ ok: false, error: "Terlalu banyak janji dari jaringan ini dalam satu jam." }, 429);

  const { data: prog } = await db.from("programs").select("slug,kind,status").eq("slug", d.program).maybeSingle();
  if (!prog) return json({ ok: false, error: "program tidak ditemukan" }, 404);
  if (prog.status !== "buka") return json({ ok: false, error: "Program ini belum dibuka untuk donasi." }, 409);
  if (d.kind === "buku" && prog.kind === "dana") return json({ ok: false, error: "Program ini hanya menerima donasi uang." }, 400);
  if (d.kind === "dana" && prog.kind === "buku") return json({ ok: false, error: "Program ini hanya menerima buku." }, 400);

  let method: "bank" | "qris" | "mitra" | "barang" = "barang", uniqueAdd = 0;
  if (d.kind === "dana") {
    const { data: ch } = await db.from("payment_channels").select("id,kind,status").eq("id", d.channel!).maybeSingle();
    if (!ch || ch.status !== "aktif") return json({ ok: false, error: "Metode pembayaran tidak aktif." }, 409);
    method = ch.kind;
    // Kode unik (1–999) hanya untuk transfer bank, supaya mutasi bisa dicocokkan. Hindari bentrok dengan janji lain yang masih terbuka.
    if (ch.kind === "bank") {
      const { data: open } = await db.from("donations").select("unique_add").eq("amount", d.amount!).eq("channel", ch.id).in("status", ["menunggu_bayar", "menunggu_verifikasi"]).limit(999);
      const used = new Set((open ?? []).map(o => o.unique_add));
      const free = Array.from({ length: 999 }, (_, i) => i + 1).filter(n => !used.has(n));
      if (!free.length) return json({ ok: false, error: "Coba nominal lain." }, 409);
      uniqueAdd = free[Math.floor(Math.random() * free.length)];
    }
  }
  let user: string | null = null;
  const tok = req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if (tok) { const { data } = await db.auth.getUser(tok); user = data.user?.id ?? null; }

  const token = newToken();
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = newCode();
    const { error } = await db.from("donations").insert({
      code, access_hash: hashToken(token), program: d.program, kind: d.kind, amount: d.kind === "dana" ? d.amount : null, unique_add: uniqueAdd,
      books: d.kind === "buku" ? d.books : null, book_note: d.bookNote || null, channel: d.kind === "dana" ? d.channel : null, method, source: "online",
      donor_name: d.donorName || null, donor_contact: d.donorContact || null, show_name: d.showName && !!d.donorName, message: d.message || null, user_id: user,
      status: "menunggu_bayar", idempotency: d.idempotency, ip_hash: ip, expires_at: new Date(Date.now() + HOLD_HOURS * 3600_000).toISOString(),
    });
    if (!error) {
      await db.from("audit_donasi").insert({ actor: user, action: "janji", entity: "donation", entity_id: code, detail: { program: d.program, kind: d.kind, amount: d.amount ?? null, books: d.books ?? null, method } });
      return json({ ok: true, code, token, total: d.kind === "dana" ? d.amount! + uniqueAdd : null, uniqueAdd }, 201);
    }
    if (error.code === "23505" && /idempotency/.test(error.message)) return json({ ok: false, error: "Janji ini sudah dibuat." }, 409);
    if (error.code !== "23505") return json({ ok: false, error: "Gagal menyimpan. Coba lagi." }, 500);
  }
  return json({ ok: false, error: "Gagal membuat kode. Coba lagi." }, 500);
}
