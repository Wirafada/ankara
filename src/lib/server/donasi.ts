/** Utilitas server untuk donasi: kode, token akses, pemeriksaan gambar, rekap program. */
import { createHash, randomBytes, randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Totals } from "@/lib/donasi";

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa 0/O/1/I agar tidak tertukar saat dibacakan
export const newCode = () => "AK-" + Array.from({ length: 6 }, () => ALPHA[randomInt(ALPHA.length)]).join("");
export const newToken = () => randomBytes(18).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const ipHash = (req: Request) => createHash("sha256").update((req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() + new Date().toISOString().slice(0, 10) + (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").slice(-8)).digest("hex").slice(0, 32);

/** Data URL gambar raster yang benar-benar JPEG/PNG/WebP (cek byte awal), ukuran ≤ max. */
export function rasterDataUrl(s: unknown, max = 1_500_000): string | null {
  if (typeof s !== "string" || s.length > max * 1.4) return null;
  const m = s.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+=*)$/);
  if (!m) return null;
  const b = Buffer.from(m[2], "base64");
  if (b.length < 32 || b.length > max) return null;
  const ok = m[1] === "jpeg" ? b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
    : m[1] === "png" ? b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    : b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP";
  return ok ? s : null;
}

/** Rekap per program dari catatan yang sudah diverifikasi/disetujui. Melempar bila data terpotong (jangan tampilkan angka parsial). */
export async function programTotals(db: SupabaseClient): Promise<Record<string, Totals>> {
  const [don, dis] = await Promise.all([
    db.from("donations").select("program,status,received_amount,received_books,donor_contact,code", { count: "exact" }).in("status", ["terverifikasi", "menunggu_verifikasi"]).limit(10000),
    db.from("distributions").select("program,amount,books", { count: "exact" }).eq("status", "disetujui").limit(10000),
  ]);
  if (don.error || dis.error || (don.count ?? 0) > (don.data?.length ?? 0) || (dis.count ?? 0) > (dis.data?.length ?? 0)) throw Error("rekap tidak lengkap");
  const out: Record<string, Totals> = {};
  const get = (p: string) => (out[p] ??= { money: 0, books: 0, donors: 0, outMoney: 0, outBooks: 0, pending: 0 });
  const seen: Record<string, Set<string>> = {};
  for (const d of don.data ?? []) {
    const t = get(d.program);
    if (d.status === "menunggu_verifikasi") { t.pending++; continue; }
    t.money += Number(d.received_amount ?? 0); t.books += Number(d.received_books ?? 0);
    (seen[d.program] ??= new Set()).add(d.donor_contact || d.code);
  }
  for (const [p, s] of Object.entries(seen)) get(p).donors = s.size;
  for (const x of dis.data ?? []) { const t = get(x.program); t.outMoney += Number(x.amount); t.outBooks += Number(x.books); }
  for (const t of Object.values(out)) if (!Number.isSafeInteger(t.money) || t.outMoney > t.money || t.outBooks > t.books) throw Error("saldo tidak konsisten");
  return out;
}
