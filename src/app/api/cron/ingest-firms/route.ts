import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

const REGION_BOUNDS: Record<string, { minLat: number; maxLat: number; minLng: number; maxLng: number }> = {
  "kalimantan-tengah": { minLat: -3.5, maxLat: 0.5, minLng: 110.5, maxLng: 115.5 },
  "jawa-barat": { minLat: -7.8, maxLat: -6.0, minLng: 106.0, maxLng: 109.0 },
  "dki-jakarta": { minLat: -6.4, maxLat: -6.0, minLng: 106.6, maxLng: 107.0 },
};

type FirmsRow = {
  latitude: number;
  longitude: number;
  acq_date: string;
  acq_time: string;
  satellite: string;
  confidence: string;
  frp: number;
};

export async function POST(req: Request) {
  await connection();

  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  const firmsKey = process.env.NASA_FIRMS_KEY;

  if (!secret || auth !== `Bearer ${secret}`) {
    return json({ error: "Unauthorized" }, 401);
  }

  if (!firmsKey) {
    return json({ error: "NASA_FIRMS_KEY not configured" }, 503);
  }

  try {
    const db = getServiceRoleSupabaseClient();
    let inserted = 0;

    for (const [regionId, bounds] of Object.entries(REGION_BOUNDS)) {
      const url = `https://firms.modaps.eosdis.nasa.gov/api/area/csv/${firmsKey}/VIIRS_NOAA20_NRT/${bounds.minLng},${bounds.minLat},${bounds.maxLng},${bounds.maxLat}/1`;
      
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) continue;

      const csv = await res.text();
      const lines = csv.trim().split("\n");
      if (lines.length < 2) continue;

      const rows: FirmsRow[] = lines.slice(1).map(line => {
        const values = line.split(",");
        return {
          latitude: Number(values[0]),
          longitude: Number(values[1]),
          acq_date: values[5],
          acq_time: values[6],
          satellite: values[8] || "VIIRS",
          confidence: values[9] || "nominal",
          frp: Number(values[11]) || 0,
        };
      });

      const inserts = rows.map(r => ({
        region_id: regionId,
        lat: r.latitude,
        lng: r.longitude,
        acq_time: `${r.acq_date}T${r.acq_time.padStart(4, "0").slice(0, 2)}:${r.acq_time.padStart(4, "0").slice(2)}:00Z`,
        satellite: r.satellite,
        confidence: r.confidence.toLowerCase(),
        frp: r.frp,
      }));

      if (inserts.length > 0) {
        const { error } = await db.from("hotspots").upsert(inserts, { onConflict: "region_id,acq_time,lat,lng", ignoreDuplicates: true });
        if (!error) inserted += inserts.length;
      }
    }

    return json({ ok: true, inserted }, 200);
  } catch (error) {
    console.error("Ingest FIRMS error:", error);
    return json({ error: "Internal error" }, 500);
  }
}
// Vercel Cron memanggil dengan GET (header Authorization: Bearer CRON_SECRET).
export const GET = POST;
