import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  await connection();

  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (!secret || auth !== `Bearer ${secret}`) {
    return json({ error: "Unauthorized" }, 401);
  }

  try {
    const db = getServiceRoleSupabaseClient();

    const { data: regions } = await db
      .from("regions")
      .select("id")
      .eq("is_mvp", true);

    if (!regions || regions.length === 0) {
      return json({ message: "No MVP regions" }, 200);
    }

    const results = [];
    for (const region of regions) {
      const { data: weights } = await db
        .from("weights")
        .select("aspect, weight")
        .eq("region_id", region.id)
        .order("valid_from", { ascending: false })
        .limit(6);

      if (!weights || weights.length === 0) continue;

      for (const w of weights) {
        const { data: obs } = await db
          .from("observations")
          .select("value")
          .eq("region_id", region.id)
          .eq("indicator_id", w.aspect === "udara" ? "pm25" : "hotspot_count")
          .order("observed_at", { ascending: false })
          .limit(10);

        if (!obs || obs.length === 0) continue;

        const avg = obs.reduce((sum, o) => sum + Number(o.value), 0) / obs.length;
        const normalized = Math.min(100, Math.max(0, 100 - avg));

        await db.from("index_snapshots").insert({
          region_id: region.id,
          aspect: w.aspect,
          value: normalized,
          components: { raw_avg: avg, samples: obs.length },
          weights: { [w.aspect]: w.weight },
          coverage: obs.length / 10,
          computed_at: new Date().toISOString(),
        });

        results.push({ region: region.id, aspect: w.aspect, value: normalized });
      }
    }

    return json({ ok: true, computed: results.length, results }, 200);
  } catch (error) {
    console.error("Compute index error:", error);
    return json({ error: "Internal error" }, 500);
  }
}
// Vercel Cron memanggil dengan GET (header Authorization: Bearer CRON_SECRET).
export const GET = POST;
