import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";

const BADGES = [
  { id: "reporter_1", name: "Pelapor Pemula", description: "Kirim 1 laporan warga terverifikasi", threshold: 1, metric: "reports_verified" },
  { id: "reporter_10", name: "Pelapor Aktif", description: "Kirim 10 laporan warga terverifikasi", threshold: 10, metric: "reports_verified" },
  { id: "writer_1", name: "Penulis Pemula", description: "Publikasi 1 tulisan", threshold: 1, metric: "posts_published" },
  { id: "writer_5", name: "Penulis Aktif", description: "Publikasi 5 tulisan", threshold: 5, metric: "posts_published" },
  { id: "donor_1", name: "Dermawan", description: "Donasi tercatat 1x", threshold: 1, metric: "donations_count" },
  { id: "contributor_100", name: "Kontributor Utama", description: "100 kontribusi data disetujui", threshold: 100, metric: "contribution_score" },
];

function calculateUserBadges(profile: { 
  contribution_score?: number;
  reports_verified?: number;
  posts_published?: number;
  donations_count?: number;
}): string[] {
  const earned: string[] = [];

  for (const badge of BADGES) {
    const userValue = profile[badge.metric as keyof typeof profile] || 0;
    if (userValue >= badge.threshold) {
      earned.push(badge.id);
    }
  }

  return earned;
}

export async function GET(req: Request) {
  await connection();

  const userId = new URL(req.url).searchParams.get("user_id");
  if (!userId) {
    // Daftar lencana tidak butuh database.
    return Response.json({ badges: BADGES }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    return Response.json({ error: { code: "INVALID_ID", message: "ID tidak valid" } }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const db = getServiceRoleSupabaseClient();
    const { data: profile, error } = await db.from("profiles").select("id, display_name, leaderboard_name").eq("id", userId).maybeSingle();
    if (error || !profile || profile.leaderboard_name === "sembunyi") {
      return Response.json({ error: { code: "NOT_FOUND", message: "Pengguna tidak ditemukan" } }, { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    // Hitung di database (head: true), bukan mengambil semua baris.
    const count = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
    const [reports_verified, posts_published, donations_count, contribution_score] = await Promise.all([
      count(db.from("citizen_reports").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "verified")),
      count(db.from("posts").select("id", { count: "exact", head: true }).eq("author_id", userId).eq("status", "published")),
      count(db.from("donations").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "terverifikasi")),
      count(db.from("activity").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("kind", "contribution")),
    ]);
    const stats = { contribution_score, reports_verified, posts_published, donations_count };
    return Response.json(
      {
        user: { id: profile.id, display_name: profile.leaderboard_name === "anonim" ? "Anonim" : profile.display_name, contribution_score },
        badges: BADGES,
        earned: calculateUserBadges(stats),
        stats,
      },
      { headers: { "Cache-Control": "public, s-maxage=60" } }
    );
  } catch {
    return Response.json({ error: { code: "INTERNAL_ERROR", message: "Kesalahan server" } }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
