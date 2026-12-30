import type { Daily, Task } from "../curation";
import { wibDays } from "../curation";
import { getServiceRoleSupabaseClient } from "./supabase";

const SLUG: Record<Task["region"], string> = {
  "Kalimantan Tengah": "kalimantan-tengah", "Jawa Barat": "jawa-barat", "DKI Jakarta": "dki-jakarta",
};

/**
 * Titik panas harian (NASA FIRMS, tabel `hotspots`) untuk tujuh hari WIB terakhir.
 * Hari tanpa satu pun titik di seluruh Indonesia dianggap tidak terpantau (null), bukan nol:
 * kemungkinan besar pengambilan data hari itu tidak berjalan.
 */
export async function dailyHotspots(region: Task["region"], now = Date.now(), signal: AbortSignal = AbortSignal.timeout(5000)): Promise<Daily | null> {
  try {
    const db = getServiceRoleSupabaseClient();
    const count = async (day: string, slug?: string) => {
      const from = new Date(day + "T00:00:00+07:00");
      let q = db.from("hotspots").select("id", { count: "exact", head: true })
        .gte("acq_time", from.toISOString()).lt("acq_time", new Date(from.getTime() + 86400_000).toISOString());
      if (slug) q = q.eq("region_id", slug);
      const { count: n, error } = await q.abortSignal(signal);
      if (error || n === null) throw error ?? Error("hitungan kosong");
      return n;
    };
    const days = await Promise.all(wibDays(now).map(async date => {
      const [all, here] = await Promise.all([count(date), count(date, SLUG[region])]);
      return { date, count: all > 0 ? here : null };
    }));
    const known = days.flatMap(d => d.count === null ? [] : [d.count]);
    return { days, covered: known.length, total: known.reduce((a, b) => a + b, 0) };
  } catch (e) {
    console.error("[pantau] titik panas harian gagal dibaca", { message: String((e as Error)?.message ?? e).slice(0, 200) });
    return null;
  }
}
