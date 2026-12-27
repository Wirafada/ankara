import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
import { nearestProvince } from "@/app/atlas/more";

/**
 * Ingest PM2.5 harian dari OpenAQ API v3 (v1/v2 dipensiunkan Januari 2025).
 * 1. Satu panggilan: semua lokasi pemantau PM2.5 di Indonesia (iso=ID, parameters_id=2).
 * 2. Ambil hanya lokasi yang melapor dalam 48 jam terakhir.
 * 3. Kelompokkan ke provinsi terdekat (ibu kota provinsi, nearestProvince; maks. 200 km).
 * 4. Ambil bacaan terakhir tiap lokasi (/v3/locations/{id}/latest), rata-ratakan per provinsi,
 *    simpan satu observasi per provinsi per jam. Provinsi tanpa alat dibiarkan kosong (null, bukan 0).
 * Kunci: OPENAQ_API_KEY (header X-API-Key). Batas OpenAQ ±60 permintaan/menit, jadi panggilan diberi jeda.
 */

export const maxDuration = 300;

const API = "https://api.openaq.org/v3";
const PM25 = 2;
const FRESH_MS = 48 * 3600_000;
const MAX_KM = 200;
const MAX_LOCATIONS = 120;
const GAP_MS = 1100;

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

type Sensor = { id: number; parameter?: { id?: number; name?: string } };
type Location = {
  id: number; name?: string;
  coordinates?: { latitude?: number; longitude?: number };
  sensors?: Sensor[];
  datetimeLast?: { utc?: string } | null;
};
type Latest = { value: number; datetime?: { utc?: string }; sensorsId: number };

async function openaq<T>(path: string, key: string): Promise<T | null> {
  const res = await fetch(API + path, { headers: { "X-API-Key": key, Accept: "application/json" }, signal: AbortSignal.timeout(15000) });
  if (res.status === 429) { await sleep(5000); return null; }
  if (!res.ok) throw new Error(`OpenAQ ${res.status} ${path.split("?")[0]}`);
  return await res.json() as T;
}

export async function POST(req: Request) {
  await connection();

  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (!secret || auth !== `Bearer ${secret}`) return json({ error: "Unauthorized" }, 401);

  const key = process.env.OPENAQ_API_KEY;
  if (!key) return json({ error: "OPENAQ_API_KEY not configured" }, 503);

  try {
    const db = getServiceRoleSupabaseClient();
    const { data: regions, error: regErr } = await db.from("regions").select("id").eq("level", "province");
    if (regErr) throw regErr;
    const known = new Set((regions ?? []).map(r => r.id as string));

    const list = await openaq<{ results?: Location[] }>(`/locations?iso=ID&parameters_id=${PM25}&limit=1000`, key);
    const now = Date.now();
    const active = (list?.results ?? []).flatMap(loc => {
      const lat = loc.coordinates?.latitude, lng = loc.coordinates?.longitude;
      const last = Date.parse(loc.datetimeLast?.utc ?? "");
      const sensors = new Set((loc.sensors ?? []).filter(s => s.parameter?.id === PM25 || s.parameter?.name === "pm25").map(s => s.id));
      if (typeof lat !== "number" || typeof lng !== "number" || !sensors.size || !(now - last < FRESH_MS)) return [];
      const near = nearestProvince(lat, lng);
      return near.km <= MAX_KM && known.has(near.slug) ? [{ loc, sensors, region: near.slug }] : [];
    }).slice(0, MAX_LOCATIONS);

    const byRegion = new Map<string, { values: number[]; latest: number }>();
    let failed = 0;
    for (const [i, a] of active.entries()) {
      if (i) await sleep(GAP_MS);
      try {
        const latest = await openaq<{ results?: Latest[] }>(`/locations/${a.loc.id}/latest`, key);
        for (const m of latest?.results ?? []) {
          const at = Date.parse(m.datetime?.utc ?? "");
          // Buang nilai kosong, negatif, atau tidak masuk akal (> 1000 µg/m³ biasanya galat sensor).
          if (!a.sensors.has(m.sensorsId) || !(now - at < FRESH_MS) || !(m.value >= 0 && m.value < 1000)) continue;
          const g = byRegion.get(a.region) ?? { values: [], latest: 0 };
          g.values.push(m.value); g.latest = Math.max(g.latest, at);
          byRegion.set(a.region, g);
        }
      } catch { failed++; }
    }

    const inserts = [...byRegion.entries()].map(([region_id, g]) => {
      const hour = new Date(g.latest); hour.setUTCMinutes(0, 0, 0);
      return {
        indicator_id: "pm25", region_id, method: "api" as const, observed_at: hour.toISOString(),
        value: Math.round(g.values.reduce((s, v) => s + v, 0) / g.values.length * 10) / 10,
      };
    });

    let inserted = 0;
    if (inserts.length) {
      const { error } = await db.from("observations").upsert(inserts, { onConflict: "indicator_id,region_id,observed_at", ignoreDuplicates: true });
      if (error) throw error;
      inserted = inserts.length;
    }

    return json({
      ok: true, source: "OpenAQ v3",
      locations: { indonesia: list?.results?.length ?? 0, active: active.length, failed },
      regions: inserts.map(r => r.region_id), inserted,
    });
  } catch (error) {
    console.error("Ingest ISPU (OpenAQ v3) error:", error);
    return json({ error: "Internal error" }, 500);
  }
}

// Vercel Cron memanggil dengan GET (header Authorization: Bearer CRON_SECRET).
export const GET = POST;
