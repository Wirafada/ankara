/** Papan peringkat dari data nyata (fungsi ankara_board, migrasi 008). Nama mengikuti pilihan privasi pengguna. */
import { connection } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
import { requireRole } from "@/lib/server/roles";

const BOARDS = ["keseluruhan", "dana", "buku", "tulis", "iklan", "baca", "kontribusi"] as const;
export async function GET(req: Request) {
  await connection();
  const u = new URL(req.url);
  if (u.searchParams.get("saya") === "1") {
    const w = await requireRole(req, "akun:milik-sendiri");
    if (!w.ok) return Response.json({ ok: false }, { status: w.status });
    const { data } = await w.db.from("profiles").select("leaderboard_name").eq("id", w.userId).maybeSingle();
    const mine = await w.db.rpc("ankara_board", { board: "keseluruhan", since: "1970-01-01T00:00:00Z" });
    const row = ((mine.data ?? []) as { user_id: string; score: number; parts: Record<string, number> }[]).find(r => r.user_id === w.userId);
    return Response.json({ leaderboard_name: data?.leaderboard_name ?? "nama", score: row ? Number(row.score) : 0, parts: row?.parts ?? {} }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const board = BOARDS.find(b => b === u.searchParams.get("board")) ?? "keseluruhan";
  const period = u.searchParams.get("period") ?? "30";
  const since = period === "semua" ? "1970-01-01T00:00:00Z" : new Date(Date.now() - (period === "7" ? 7 : 30) * 86400_000).toISOString();
  const db = getServiceRoleSupabaseClient();
  const { data, error } = await db.rpc("ankara_board", { board, since });
  if (error) return Response.json({ rows: null }, { status: 503 });
  const rows = (data ?? []) as { user_id: string; score: number; parts: Record<string, number> }[];
  const { data: people } = rows.length ? await db.from("profiles").select("id,display_name,avatar_url,leaderboard_name,verified_writer").in("id", rows.map(r => r.user_id)) : { data: [] };
  const out = rows.flatMap(r => {
    const p = people?.find(x => x.id === r.user_id);
    if (p?.leaderboard_name === "sembunyi") return [];
    const anon = !p || p.leaderboard_name === "anonim" || !p.display_name;
    return [{ name: anon ? "Anonim #" + createHash("sha256").update(r.user_id).digest("hex").slice(0, 4).toUpperCase() : p!.display_name,
      avatar: anon ? null : p!.avatar_url, verified: !anon && !!p!.verified_writer, score: Number(r.score), parts: r.parts }];
  }).slice(0, 30);
  return Response.json({ board, period, rows: out, updated: new Date().toISOString() }, { headers: { "Cache-Control": "public, s-maxage=120" } });
}

/** Pilihan privasi milik sendiri: nama | anonim | sembunyi. GET ?saya=1 membacanya. */
export async function POST(req: Request) {
  const w = await requireRole(req, "akun:milik-sendiri");
  if (!w.ok) return Response.json({ ok: false }, { status: w.status });
  const p = z.object({ leaderboard_name: z.enum(["nama", "anonim", "sembunyi"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ ok: false }, { status: 400 });
  const { error } = await w.db.from("profiles").update({ leaderboard_name: p.data.leaderboard_name }).eq("id", w.userId);
  return Response.json({ ok: !error }, { status: error ? 500 : 200 });
}
