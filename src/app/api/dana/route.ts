import {connection} from "next/server";
import {getServiceRoleSupabaseClient} from "@/lib/server/supabase";
import {input,mediaType,regions,totals,type Entry} from "../../donasi/ledger";
import {z} from "zod";
import {generateText} from "ai";
import {createGoogleGenerativeAI} from "@ai-sdk/google";

const table="ankara_funds";
const visible="id,region,category,amount,occurred,description,media,decided_at";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const fail=(status:number)=>reply({ok:false},status);

export async function GET(request: Request){
  await connection();
  const partner=null; // Demo only, even when provider credentials exist.
  try {
    const db=getServiceRoleSupabaseClient();
    const area = new URL(request.url).searchParams.get("area");
    if (area !== null) {
      const region = regions.find(name => name === area);
      if (!region) return fail(400);
      // Refuse partial totals if PostgREST truncates the result.
      const {data,error,count} = await db.from(table)
        .select("id,category,amount", {count:"exact"})
        .eq("status","approved").eq("region",region)
        .order("decided_at",{ascending:false}).limit(1000);
      if (error || !data || data.length !== count) return fail(503);
      return reply({region, latest:data[0]?.id ?? null, totals:totals(data)});
    }
    const {data,error,count}=await db.from(table).select(visible,{count:"exact"})
      .eq("status","approved").order("decided_at",{ascending:false}).limit(1000);
    if(error||!data||count!==data.length)throw Error();
    const rows=data as Entry[];
    const summary=regions.map(region=>({region,totals:totals(rows.filter(r=>r.region===region))}));
    return reply({rows,summary,partner});
  } catch { return reply({rows:null,partner},503); }
}

// Only send controlled fields to Gemini. A model response cannot post money or publish content.
async function suggest(region:string,category:number){
  const apiKey=process.env.GEMINI_API_KEY,model=process.env.ANKARA_GEMINI_MODEL;
  if(!apiKey||!model)return null;
  try {
    const result=await generateText({model:createGoogleGenerativeAI({apiKey})(model),
      prompt:"Pilih satu pemeriksaan terpenting untuk laporan di "+region+
        ". Kategori "+["penerimaan","habitat","air","edukasi","logistik"][category]+
        ". Jawab hanya 0 (referensi), 1 (biaya kegiatan) atau 2 (lokasi dan waktu).",
      maxRetries:0,abortSignal:AbortSignal.timeout(5000)});
    const value=result.text.trim();
    return /^[012]$/.test(value)?Number(value):null;
  }catch{return null;}
}
export async function POST(request:Request){
  const token=request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
  if(!token)return fail(401);
  const length=Number(request.headers.get("content-length"));
  if(!Number.isSafeInteger(length)||length<=0||length>3300000)return fail(413);
  try {
    const db=getServiceRoleSupabaseClient();
    const {data:{user},error}=await db.auth.getUser(token);
    if(error||!user)return fail(401);
    const author=process.env.ANKARA_ADMIN_ID,reviewer=process.env.ANKARA_REVIEWER_ID;
    if(!author||!reviewer||author===reviewer||![author,reviewer].includes(user.id))return fail(403);
    const form=await request.formData();
    const action=form.get("action");
    if(action==="list"){
      const res=await db.from(table).select(visible+",reference,suggestion").eq("status","pending").order("created_at");
      return res.error?fail(503):reply({admin:user.id===author,rows:res.data});
    }
    if(action==="submit"){
      if(user.id!==author)return fail(403);
      const row=input.safeParse(Object.fromEntries(form));
      const file=form.get("proof");
      if(!row.success||!(file instanceof File)||file.size>3145728)return fail(400);
      const bytes=Buffer.from(await file.arrayBuffer());
      const media=mediaType(bytes);
      if(!media||media!==file.type)return fail(400);
      const suggestion=await suggest(row.data.region,row.data.category);
      const res=await db.from(table).insert({...row.data,media,author,proof:bytes.toString("base64"),suggestion});
      return res.error?fail(409):reply({ok:true},201);
    }
    const id=z.uuid().safeParse(form.get("id"));
    if(!id.success||user.id!==reviewer)return fail(403);
    if(action==="proof"){
      const {data,error}=await db.from(table).select("proof,media").eq("id",id.data).eq("status","pending").single();
      if(error||!data)return fail(404);
      return new Response(new Uint8Array(Buffer.from(data.proof,"base64")),{headers:{
        "Cache-Control":"private, no-store","Content-Type":"application/octet-stream",
        "Content-Disposition":"attachment; filename=proof."+(data.media==="image/jpeg"?"jpg":"mp4"),
        "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; sandbox"}});
    }
    const reason=z.string().trim().min(5).max(300).safeParse(form.get("reason"));
    if(!reason.success||form.get("checked")!=="on"||!["approved","rejected"].includes(String(action)))return fail(400);
    const res=await db.rpc("ankara_review",{entry:id.data,actor:user.id,decision:action,explanation:reason.data});
    return res.error||res.data!==true?fail(409):reply({ok:true});
  }catch{return fail(503);}
}
