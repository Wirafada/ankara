/** Aturan donasi yang sama di browser dan server. Semua nominal dalam rupiah bulat (bigint di database). */
import { z } from "zod";

export const MIN_AMOUNT = 10_000, MAX_AMOUNT = 100_000_000, MAX_BOOKS = 1000;
export const PRESETS = [25_000, 50_000, 100_000, 250_000, 500_000];
export const HOLD_HOURS = 48;
export const rupiah = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
/** "Rp 1.250.000" / "1250000" / "1.250.000,00" → 1250000; selain itu NaN. */
export function parseRupiah(s: string) {
  const t = s.replace(/rp|\s/gi, "").replace(/,00$/, "");
  if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(t)) return NaN;
  return Number(t.replace(/\./g, ""));
}

export type ProgramKind = "dana" | "buku" | "campuran";
export type Program = { slug: string; title: string; lead: string | null; body: string | null; kind: ProgramKind; region: string; target_amount: number | null; target_books: number | null; status: "pratinjau" | "buka" | "tutup"; book_dropoff: string | null; sort: number };
export type Totals = { money: number; books: number; donors: number; outMoney: number; outBooks: number; pending: number };
export type Channel = { id: string; kind: "bank" | "qris" | "mitra"; label: string; bank_name: string | null; account_name: string | null; account_number: string | null; qris_image: string | null; partner_url: string | null; note: string | null };

export const STATUS_LABEL: Record<string, string> = {
  menunggu_bayar: "Menunggu pembayaran", menunggu_verifikasi: "Menunggu verifikasi", terverifikasi: "Terverifikasi",
  ditolak: "Ditolak", kedaluwarsa: "Kedaluwarsa", dibatalkan: "Dibatalkan",
};

export const pledge = z.object({
  idempotency: z.string().uuid(),
  program: z.string().regex(/^[a-z0-9-]{3,40}$/),
  kind: z.enum(["dana", "buku"]),
  amount: z.number().int().min(MIN_AMOUNT).max(MAX_AMOUNT).optional(),
  books: z.number().int().min(1).max(MAX_BOOKS).optional(),
  bookNote: z.string().trim().max(300).optional(),
  channel: z.string().uuid().optional(),
  donorName: z.string().trim().max(80).optional(),
  donorContact: z.string().trim().max(120).optional(),
  showName: z.boolean().default(false),
  message: z.string().trim().max(280).optional(),
}).superRefine((v, ctx) => {
  if (v.kind === "dana" && (v.amount === undefined || v.books !== undefined)) ctx.addIssue({ code: "custom", message: "nominal wajib untuk donasi uang" });
  if (v.kind === "dana" && !v.channel) ctx.addIssue({ code: "custom", message: "pilih metode pembayaran" });
  if (v.kind === "buku" && (v.books === undefined || v.amount !== undefined)) ctx.addIssue({ code: "custom", message: "jumlah buku wajib" });
  if (v.donorContact && !/^[^\s@]+@[^\s@]+\.[^\s@]+$|^\+?\d[\d\s-]{7,16}$/.test(v.donorContact)) ctx.addIssue({ code: "custom", message: "kontak harus email atau nomor HP" });
});
export type Pledge = z.infer<typeof pledge>;
