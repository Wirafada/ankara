import assert from "node:assert/strict";
import {check,examine,parseTask,search} from "../src/lib/curation";
import {run} from "../src/lib/server/curator";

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
 delete process.env.GEMINI_API_KEY;
 assert.equal((await run(task)).engine,"local");
 process.env.GEMINI_API_KEY="fixture";
 process.env.ANKARA_GEMINI_MODEL="gemini-3.6-flash";
 const original=global.fetch;
 try{
  let n=0;
  global.fetch=async()=>{
   const name=["search_entries","cross_check_sources"][n++];
   return Response.json({candidates:[{content:{role:"model",parts:[{functionCall:{name,args:{}}}]},finishReason:"STOP"}],
     usageMetadata:{promptTokenCount:5,candidatesTokenCount:5,totalTokenCount:10}});
  };
  const result=await run(task);
  assert.equal(result.engine,"ai");
  assert.equal(n,2);
  assert.deepEqual(result.comparison,examine(task).comparison);
  global.fetch=async()=>new Response(null,{status:503});
  assert.equal((await run(task)).engine,"fallback");
 }finally{global.fetch=original;}
 console.log("PASS calendar, archive, invalid series, mocked Gemini tools and fallback");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
