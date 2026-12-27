import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";

/**
 * Hitung indeks per provinsi × aspek (0–100, makin tinggi makin sehat) untuk ke-38 provinsi.
 *
 * Skor indikator memakai ambang kritis di tabel `indicators`:
 *  - makin tinggi makin buruk (PM2.5, titik panas…): skor = 100 × (1 − nilai / (2 × ambang)), dibatasi 0–100
 *    → nilai 0 = 100, nilai = ambang = 50, nilai ≥ 2 × ambang = 0.
 *  - makin tinggi makin baik (tutupan hutan, RTH…): skor = 100 × nilai / (2 × ambang), dibatasi 0–100.
 * Skor aspek = rata-rata indikator yang punya data; `coverage` = porsi indikator aspek itu yang punya data.
 * Data kosong tidak dihitung sebagai 0: aspek tanpa data tidak diberi snapshot.
 *
 * Titik panas: jumlah titik 7 hari terakhir per provinsi dari tabel `hotspots` (ingest-firms, seluruh Indonesia),
 * disimpan juga sebagai observasi `hotspot_count`. Bila ingest-firms tidak berjalan 48 jam terakhir, titik panas
 * dianggap tidak diketahui (bukan 0).
 */

export const maxDuration = 120;

const ASPECTS = ["udara", "hutan_gambut", "air_laut", "satwa", "sosial", "ekonomi"] as const;
type Aspect = (typeof ASPECTS)[number];
const OBS_DAYS = 30, HOTSPOT_DAYS = 7, FIRMS_FRESH_H = 48;

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });
const clamp = (v: number) => Math.min(100, Math.max(0, v));
const round1 = (v: number) => Math.round(v * 10) / 10;

function indicatorScore(value: number, critical: number, higherIsWorse: boolean) {
  if (!(critical > 0) || !Number.isFinite(value)) return null;
  const r = value / (2 * critical);
  return clamp(100 * (higherIsWorse ? 1 - r : r));
}

export async function POST(req: Request) {
  await connection();

  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (!secret || auth !== `Bearer ${secret}`) return json({ error: "Unauthorized" }, 401);

  try {
    const db = getServiceRoleSupabaseClient();
    const now = Date.now();
    const iso = (msAgo: number) => new Date(now - msAgo).toISOString();

    const [regionsQ, indicatorsQ, weightsQ, obsQ, hotQ, lastHotQ] = await Promise.all([
      db.from("regions").select("id").eq("level", "province"),
      db.from("indicators").select("id, aspect, higher_is_worse, critical_value"),
      db.from("weights").select("region_id, aspect, weight, valid_from").order("valid_from", { ascending: false }),
      db.from("observations").select("indicator_id, region_id, value, observed_at").gte("observed_at", iso(OBS_DAYS * 86400_000)).order("observed_at", { ascending: false }).limit(10000),
      db.from("hotspots").select("region_id").gte("acq_time", iso(HOTSPOT_DAYS * 86400_000)).limit(50000),
      db.from("hotspots").select("created_at").order("created_at", { ascending: false }).limit(1),
    ]);
    for (const q of [regionsQ, indicatorsQ, weightsQ, obsQ, hotQ, lastHotQ]) if (q.error) throw q.error;

    const regions = (regionsQ.data ?? []).map(r => r.id as string);
    const indicators = (indicatorsQ.data ?? []).filter(i => (ASPECTS as readonly string[]).includes(i.aspect as string));

    // Titik panas → observasi hotspot_count (hanya bila FIRMS baru saja berjalan).
    const firmsFresh = (lastHotQ.data ?? []).some(h => now - Date.parse(h.created_at as string) < FIRMS_FRESH_H * 3600_000);
    const today = new Date(now); today.setUTCHours(0, 0, 0, 0);
    const fresh: { indicator_id: string; region_id: string; value: number; observed_at: string }[] = [];
    if (firmsFresh && indicators.some(i => i.id === "hotspot_count")) {
      const counts: Record<string, number> = Object.fromEntries(regions.map(r => [r, 0]));
      for (const h of hotQ.data ?? []) if (h.region_id in counts) counts[h.region_id as string]++;
      const rows = regions.map(region_id => ({ indicator_id: "hotspot_count", region_id, value: counts[region_id], observed_at: today.toISOString(), method: "api" as const }));
      const { error } = await db.from("observations").upsert(rows, { onConflict: "indicator_id,region_id,observed_at" });
      if (error) throw error;
      fresh.push(...rows);
    }

    // Nilai terbaru per (provinsi, indikator).
    const latest = new Map<string, { value: number; at: string }>();
    for (const o of [...fresh, ...(obsQ.data ?? [])]) {
      const k = `${o.region_id}|${o.indicator_id}`;
      if (!latest.has(k)) latest.set(k, { value: Number(o.value), at: o.observed_at as string });
    }

    // Bobot terbaru per provinsi; bila belum diatur, bobot sama rata.
    const weightOf = (region: string, aspect: Aspect) =>
      Number((weightsQ.data ?? []).find(w => w.region_id === region && w.aspect === aspect)?.weight ?? 1 / ASPECTS.length);

    const computedAt = new Date(now).toISOString();
    const snapshots: { region_id: string; aspect: Aspect; value: number; components: object; weights: Record<string, number>; coverage: number; computed_at: string }[] = [];
    for (const region of regions) {
      for (const aspect of ASPECTS) {
        const inds = indicators.filter(i => i.aspect === aspect);
        if (!inds.length) continue;
        const parts = inds.flatMap(i => {
          const o = latest.get(`${region}|${i.id}`);
          const s = o ? indicatorScore(o.value, Number(i.critical_value), Boolean(i.higher_is_worse)) : null;
          return s === null || !o ? [] : [{ indicator: i.id, value: o.value, observed_at: o.at, score: round1(s) }];
        });
        if (!parts.length) continue;
        snapshots.push({
          region_id: region, aspect,
          value: round1(parts.reduce((t, p) => t + p.score, 0) / parts.length),
          components: { indicators: parts, method: "skor = 100 × (1 − nilai / 2×ambang) atau 100 × nilai / 2×ambang" },
          weights: { [aspect]: weightOf(region, aspect) },
          coverage: round1(parts.length / inds.length * 100) / 100,
          computed_at: computedAt,
        });
      }
    }

    for (let k = 0; k < snapshots.length; k += 500) {
      const { error } = await db.from("index_snapshots").insert(snapshots.slice(k, k + 500));
      if (error) throw error;
    }

    const byAspect = Object.fromEntries(ASPECTS.map(a => [a, snapshots.filter(s => s.aspect === a).length]));
    const summary = { ok: true, regions: regions.length, snapshots: snapshots.length, byAspect, hotspotsFresh: firmsFresh };
    console.log("compute-index", JSON.stringify(summary));
    return json(summary, 200);
  } catch (error) {
    console.error("Compute index error:", error);
    return json({ error: "Internal error" }, 500);
  }
}

// Vercel Cron memanggil dengan GET (header Authorization: Bearer CRON_SECRET).
export const GET = POST;
