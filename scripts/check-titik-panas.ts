import assert from "node:assert/strict";
import { summarize } from "../src/lib/titik-panas";

const dates = ["2026-12-28", "2026-12-29", "2026-12-30"];
const row = (region_id: string, acq_time: string, lat = -2, lng = 114, frp = 3) => ({ region_id, acq_time, lat, lng, frp });
const w = summarize([
  row("kalimantan-tengah", "2026-12-28T17:30:00+00:00"),              // 29 Des 00.30 WIB
  row("kalimantan-tengah", "2026-12-28T17:30:00+00:00", -2, 114, 297), // titik sama, FRP salah
  row("jawa-barat", "2026-12-28T17:30:00+00:00", -2, 114, 298),        // titik sama, provinsi salah
  row("riau", "2026-12-30T05:00:00+00:00", 0.5, 101),
  row("riau", "2026-12-20T05:00:00+00:00", 0.5, 101),                  // di luar rentang
], dates);
assert.deepEqual(w.days.map(d => d.n), [null, 1, 1]);
assert.deepEqual([w.covered, w.total], [2, 2]);
assert.deepEqual(w.regions, { "kalimantan-tengah": [0, 1, 0], riau: [0, 0, 1] });
assert.deepEqual(w.kalimantan, [[114, -2]]);
assert.deepEqual(summarize([], dates).days.map(d => d.n), [null, null, null]);
console.log("titik panas OK");
