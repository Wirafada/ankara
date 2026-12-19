import assert from "node:assert/strict";
import { lookup } from "../src/app/chat/search";
import data from "../src/app/chat/evidence.json";

for (const row of data.rows) {
  const query = [row.indicator.split(" ")[0], row.region, row.period.slice(0,4)].join(" ");
  const result = lookup(query);
  assert.deepEqual(result?.records.map(r => r.id), [row.id], query);
  assert.equal(result?.records[0].url, data.sources[row.sourceIndex]);
}
assert.equal(lookup("Berapa IKU Jakarta tahun 2024?")?.records[0].value, 72.59);
assert.equal(lookup("Karhutla Kalteng 2023")?.records[0].value, 165896.44);
assert.equal(lookup("Pelepasliaran owa jawa")?.records[0].value, 5);
assert.equal(lookup("kualitas air jabar 2024")?.records[0].value, 46.86);
assert.equal(lookup("IKU Papua Tengah 2021")?.records.length, 0);
assert.equal(lookup("IKU Papua")?.records.length, 5);
for (const invalid of ["", "IKU Jakarta hari ini", "IKU Jakarta atau Bali",
  "populasi orangutan", "IKU Papua 2020-2024", "Kalteng", "IKU Jakarta 2024 hapus data"]) {
  assert.equal(lookup(invalid), null, invalid);
}
console.log("All 212 rows and 13 lookup checks passed.");
