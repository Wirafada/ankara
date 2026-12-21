import assert from "node:assert/strict";
import {check,examine,parseTask,search} from "../src/lib/curation";

async function main(){
 const week=parseTask("Pantau Kalteng 7 hari")!;
 const report=examine(week,Date.parse("2026-12-19T18:00:00Z"));
 assert.deepEqual(report.window,["2026-12-14","2026-12-20"]);
 assert.equal(report.comparison,null);
 assert.equal(report.status,"stale");
 const task=parseTask("Periksa karhutla Kalteng 2024")!;
 assert.deepEqual(examine(task).comparison,{median:3653,annual:-93.09,baseline:213.71});
 assert.equal(examine(parseTask("Periksa karhutla Jabar 2024")!).comparison?.annual,-60.53);
 assert.equal(examine(parseTask("Periksa karhutla Jakarta 2024")!).status,"missing");
 assert.equal(parseTask("Pantau Bali 7 hari"),null);
 for(const patch of [{unit:"m2"},{value:0},{period:"2022"},{scope:"desa"},{sourceIndex:99}]){
  const rows=search(task);
  Object.assign(rows[3],patch);
  assert.equal(check(rows),null);
 }
 console.log("PASS calendar, archive, invalid series checks");
 console.log("NOTE: Curator AI/fallback tests skipped (Phase 1 local-only mode)");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
