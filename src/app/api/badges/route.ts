import { connection } from "next/server";
import { getServerSupabaseClient } from "@/lib/server/supabase";

const BADGES = [
  { id: "reporter_1", name: "Pelapor Pemula", description: "Kirim 1 laporan warga terverifikasi", threshold: 1, metric: "reports_verified" },
  { id: "reporter_10", name: "Pelapor Aktif", description: "Kirim 10 laporan warga terverifikasi", threshold: 10, metric: "reports_verified" },
  { id: "writer_1", name: "Penulis Pemula", description: "Publikasi 1 tulisan", threshold: 1, metric: "posts_published" },
  { id: "writer_5", name: "Penulis Aktif", description: "Publikasi 5 tulisan", threshold: 5, metric: "posts_published" },
  { id: "donor_1", name: "Dermawan", description: "Donasi tercatat 1x", threshold: 1, metric: "donations_count" },
  { id: "contributor_100", name: "Kontributor Utama", description: "Skor kontribusi 100+", threshold: 100, metric: "contribution_score" },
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

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("user_id");

  try {
    const db = getServerSupabaseClient();

    if (userId) {
      const { data: profile, error } = await db
        .from("profiles")
        .select("id, contribution_score, display_name")
        .eq("id", userId)
        .maybeSingle();

      if (error || !profile) {
        return Response.json(
          { error: { code: "NOT_FOUND", message: "User not found" } },
          { status: 404, headers: { "Cache-Control": "no-store" } }
        );
      }

      const { data: reports } = await db
        .from("citizen_reports")
        .select("id", { count: "exact" })
        .eq("user_id", userId)
        .eq("status", "verified");

      const { data: posts } = await db
        .from("posts")
        .select("id", { count: "exact" })
        .eq("author_id", userId)
        .eq("status", "published");

      const stats = {
        contribution_score: profile.contribution_score || 0,
        reports_verified: reports?.length || 0,
        posts_published: posts?.length || 0,
        donations_count: 0,
      };

      const earned = calculateUserBadges(stats);

      return Response.json(
        {
          user: {
            id: profile.id,
            display_name: profile.display_name,
            contribution_score: stats.contribution_score,
          },
          badges: BADGES,
          earned,
          stats,
        },
        { headers: { "Cache-Control": "public, s-maxage=60" } }
      );
    }

    return Response.json(
      { badges: BADGES },
      { headers: { "Cache-Control": "public, s-maxage=3600" } }
    );
  } catch {
    return Response.json(
      { error: { code: "INTERNAL_ERROR", message: "Kesalahan server" } },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}