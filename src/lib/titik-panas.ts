/** Ringkasan titik panas NASA FIRMS (tabel `hotspots`) untuk tujuh hari WIB terakhir. Murni, tanpa database. */
export type HotRow = { region_id: string; lat: number; lng: number; acq_time: string; frp: number | null };
export type HotWeek = {
  /** `n` null berarti hari itu tidak terpantau, bukan nol titik. */
  days: { date: string; n: number | null }[];
  covered: number;
  total: number;
  /** Jumlah per provinsi, urut sama dengan `days`. Provinsi tanpa titik tidak ada di sini. */
  regions: Record<string, number[]>;
  /** Letak titik di Kalimantan: [bujur, lintang]. */
  kalimantan: [number, number][];
};

const wib = (iso: string) => new Date(Date.parse(iso) + 7 * 3600_000).toISOString().slice(0, 10);

export function summarize(rows: HotRow[], dates: string[]): HotWeek {
  // Satu titik pernah tersimpan di dua provinsi (kolom FRP-nya terisi suhu, sekitar 300). Baris dengan FRP kecil yang benar.
  const unique = new Map<string, HotRow>();
  for (const r of rows) {
    const key = `${Date.parse(r.acq_time)}|${r.lat}|${r.lng}`, old = unique.get(key);
    if (!old || (r.frp ?? 0) < (old.frp ?? 0)) unique.set(key, r);
  }
  const all = dates.map(() => 0);
  const regions: Record<string, number[]> = {};
  const kalimantan: [number, number][] = [];
  for (const r of unique.values()) {
    const i = dates.indexOf(wib(r.acq_time));
    if (i < 0) continue;
    all[i]++;
    (regions[r.region_id] ??= dates.map(() => 0))[i]++;
    if (r.region_id.startsWith("kalimantan-")) kalimantan.push([Number(r.lng.toFixed(3)), Number(r.lat.toFixed(3))]);
  }
  const days = dates.map((date, i) => ({ date, n: all[i] || null }));
  return { days, covered: days.filter(d => d.n !== null).length, total: all.reduce((a, b) => a + b, 0), regions, kalimantan };
}
