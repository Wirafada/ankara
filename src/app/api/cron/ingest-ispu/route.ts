import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

const ISPU_STATIONS: Record<string, { region_id: string; station_name: string; lat: number; lng: number }[]> = {
  "dki-jakarta": [
    { region_id: "dki-jakarta", station_name: "DKI1 (Bunderan HI)", lat: -6.1954, lng: 106.8229 },
    { region_id: "dki-jakarta", station_name: "DKI2 (Kelapa Gading)", lat: -6.1545, lng: 106.9096 },
  ],
  "jawa-barat": [
    { region_id: "jawa-barat", station_name: "Bandung", lat: -6.9175, lng: 107.6191 },
  ],
  "kalimantan-tengah": [
    { region_id: "kalimantan-tengah", station_name: "Palangkaraya", lat: -2.2088, lng: 113.9213 },
  ],
};

type OpenAQMeasurement = {
  parameter: string;
  value: number;
  date: { utc: string };
  unit: string;
  location: string;
  country: string;
  coordinates?: { latitude: number; longitude: number };
};

export async function POST(req: Request) {
  await connection();

  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (!secret || auth !== `Bearer ${secret}`) {
    return json({ error: "Unauthorized" }, 401);
  }

  try {
    const db = getServiceRoleSupabaseClient();
    let inserted = 0;

    for (const [, stations] of Object.entries(ISPU_STATIONS)) {
      for (const station of stations) {
        const url = `https://api.openaq.org/v2/measurements?limit=100&parameter=pm25&coordinates=${station.lat},${station.lng}&radius=50000&date_from=${new Date(Date.now() - 86400000).toISOString().slice(0, 10)}`;
        
        const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
        if (!res.ok) continue;

        const data = await res.json() as { results?: OpenAQMeasurement[] };
        if (!data.results || data.results.length === 0) continue;

        const inserts = data.results
          .filter(m => m.parameter === "pm25" && typeof m.value === "number")
          .map(m => ({
            indicator_id: "pm25",
            region_id: station.region_id,
            value: m.value,
            observed_at: m.date.utc,
            method: "api" as const,
          }));

        if (inserts.length > 0) {
          const { error } = await db.from("observations").upsert(inserts, { onConflict: "indicator_id,region_id,observed_at", ignoreDuplicates: true });
          if (!error) inserted += inserts.length;
        }
      }
    }

    return json({ ok: true, inserted }, 200);
  } catch (error) {
    console.error("Ingest ISPU error:", error);
    return json({ error: "Internal error" }, 500);
  }
}
// Vercel Cron memanggil dengan GET (header Authorization: Bearer CRON_SECRET).
export const GET = POST;
