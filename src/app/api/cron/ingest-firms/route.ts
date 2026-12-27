import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
import { nearestProvince } from "@/app/atlas/more";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

/** Titik panas di wilayah negara Indonesia (endpoint country FIRMS, kode ISO3 IDN), 1 hari terakhir.
 *  Tiap titik dikelompokkan ke provinsi terdekat (ibu kota provinsi). */
export const maxDuration = 120;
const COUNTRY = "IDN";
const SOURCE = "VIIRS_NOAA20_NRT";
const MAX_KM = 250;

/** CSV FIRMS dibaca berdasarkan nama kolom (urutan kolom VIIRS berbeda dari MODIS). */
function parseCsv(csv: string) {
  const [head, ...lines] = csv.trim().split("\n");
  const cols = (head ?? "").split(",").map(c => c.trim());
  const at = (name: string) => cols.indexOf(name);
  const i = { lat: at("latitude"), lng: at("longitude"), date: at("acq_date"), time: at("acq_time"), sat: at("satellite"), conf: at("confidence"), frp: at("frp") };
  if (i.lat < 0 || i.lng < 0 || i.date < 0 || i.time < 0) return [];
  return lines.map(l => l.split(",")).filter(v => v.length >= cols.length).map(v => ({
    lat: Number(v[i.lat]), lng: Number(v[i.lng]), date: v[i.date], time: v[i.time].padStart(4, "0"),
    satellite: i.sat >= 0 ? v[i.sat] : "N20", confidence: i.conf >= 0 ? v[i.conf].toLowerCase() : "nominal", frp: i.frp >= 0 ? Number(v[i.frp]) || 0 : 0,
  })).filter(r => Number.isFinite(r.lat) && Number.isFinite(r.lng) && /^\d{4}-\d{2}-\d{2}$/.test(r.date));
}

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
    const { data: regions } = await db.from("regions").select("id").eq("level", "province");
    const known = new Set((regions ?? []).map(r => r.id as string));

    const url = `https://firms.modaps.eosdis.nasa.gov/api/country/csv/${firmsKey}/${SOURCE}/${COUNTRY}/1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) return json({ error: `FIRMS HTTP ${res.status}` }, 502);
    const rows = parseCsv(await res.text());

    const perRegion: Record<string, number> = {};
    const inserts = rows.flatMap(r => {
      const near = nearestProvince(r.lat, r.lng);
      if (near.km > MAX_KM || !known.has(near.slug)) return [];
      perRegion[near.slug] = (perRegion[near.slug] ?? 0) + 1;
      return [{
        region_id: near.slug, lat: r.lat, lng: r.lng,
        acq_time: `${r.date}T${r.time.slice(0, 2)}:${r.time.slice(2)}:00Z`,
        satellite: r.satellite, confidence: r.confidence, frp: r.frp,
      }];
    });

    let inserted = 0;
    const errors: string[] = [];
    for (let k = 0; k < inserts.length; k += 500) {
      const chunk = inserts.slice(k, k + 500);
      const { error } = await db.from("hotspots").upsert(chunk, { onConflict: "region_id,acq_time,lat,lng", ignoreDuplicates: true });
      if (error) errors.push(error.message); else inserted += chunk.length;
    }

    const summary = { ok: errors.length === 0, rows: rows.length, inserted, regions: perRegion, errors: errors.length ? errors : undefined };
    console.log("ingest-firms", JSON.stringify(summary));
    return json(summary, 200);
  } catch (error) {
    console.error("Ingest FIRMS error:", error);
    return json({ error: "Internal error" }, 500);
  }
}
// Vercel Cron memanggil dengan GET (header Authorization: Bearer CRON_SECRET).
export const GET = POST;
