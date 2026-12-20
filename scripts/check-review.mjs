// Run from project root with a disposable PGlite installation, no network.
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {PGlite} from "@electric-sql/pglite";
import {POST as submit} from "../src/app/api/agent/curate/route.ts";
import {POST as decide,GET as board} from "../src/app/api/approvals/route.ts";
import {published} from "../src/lib/server/published.ts";
const db=new PGlite();
const editor="00000000-0000-4000-8000-000000000001",moderator="00000000-0000-4000-8000-000000000002";
Object.assign(process.env,{ANKARA_EDITOR_ID:editor,ANKARA_MODERATOR_ID:moderator,
 NEXT_PUBLIC_SUPABASE_URL:"http://localhost:54321",SUPABASE_SERVICE_ROLE_KEY:"fixture"});
delete process.env.GEMINI_API_KEY;
const native=globalThis.fetch;
try{
 await db.exec("create role anon;create role authenticated;create role service_role bypassrls;");
 await db.exec(readFileSync("docs/validasi/curation.sql","utf8"));
 await db.exec("set role service_role");
 globalThis.fetch=async(input,init)=>{
  const req=new Request(input,init),url=new URL(req.url);
  if(url.pathname==="/auth/v1/user")return Response.json({id:req.headers.get("authorization").slice(7),aud:"authenticated"});
  if(url.pathname.endsWith("/rpc/ankara_decide")){
   const x=await req.json();
   const result=await db.query("select public.ankara_decide($1,$2,$3,$4,$5,$6) as ok",
   [x.area,x.expected,x.actor_id,x.action_name,x.memo,x.payload?JSON.stringify(x.payload):null]);
   return Response.json(result.rows[0].ok);
  }
  const name=url.pathname.split("/").pop();
  if(!["ankara_log","ankara_current"].includes(name))throw Error();
  const rows=(await db.query("select * from public."+name)).rows;
  const cols=url.searchParams.get("select").split(",");
  return Response.json(rows.filter(r=>!url.searchParams.has("status")||"eq."+r.status===url.searchParams.get("status"))
   .map(r=>Object.fromEntries(Object.entries(r).filter(([k])=>cols.includes(k)))));
 };
 const region="Kalimantan Tengah";
 const draft={region,version:0,period:"2024",note:"Bandingkan dengan tahun 2023."};
 const decision={region,version:1,checked:true,action:"approved",reason:"Sesuai tabel BPS"};
 function req(id,data){return new Request("http://localhost/",{method:data?"POST":"GET",
 headers:id?{authorization:"Bearer "+id}:{},body:JSON.stringify(data)});}
 assert.equal((await submit(req(null,draft))).status,401);
 assert.equal((await submit(req(moderator,draft))).status,403);
 assert.equal((await submit(req(editor,{...draft,period:"week"}))).status,422);
 assert.equal((await submit(req(editor,{...draft,region:"DKI Jakarta"}))).status,422);
 assert.equal((await submit(req(editor,draft))).status,201);
 assert.equal((await decide(req(editor,decision))).status,403);
 assert.equal((await decide(req(moderator,{...decision,checked:false}))).status,400);
 assert.equal((await db.query("select public.ankara_decide($1,1,$2,'approved','uji sendiri',null) as ok",[region,editor])).rows[0].ok,false);
 const visible=async()=> (await (await published()).json()).entries;
 assert.deepEqual(await visible(),[]);
 assert.equal((await decide(req(moderator,decision))).status,200);
 const [row]=await visible();
 assert.equal(row.version,1);
 assert(!("author" in row||"reason" in row));
 assert.equal((await decide(req(moderator,decision))).status,409);
 assert.equal((await submit(req(editor,{...draft,version:1,note:"Versi yang baru."}))).status,201);
 assert.deepEqual(await visible(),[]);
 assert.equal((await decide(req(moderator,decision))).status,409);
 assert.equal((await decide(req(moderator,{...decision,version:2,action:"rejected"}))).status,200);
 assert.deepEqual(await visible(),[]);
 assert.equal((await (await board(req(moderator))).json()).events.length,4);
 console.log("PASS API roles, hold, self-review, approval, revision, stale version, rejection, public view, audit log");
}finally{globalThis.fetch=native;await db.close();}
