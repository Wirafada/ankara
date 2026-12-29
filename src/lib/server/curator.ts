import {generateText,stepCountIs,tool} from "ai";
import {createGoogleGenerativeAI} from "@ai-sdk/google";
import {z} from "zod";
import {examine,search,check,type Task,type Report} from "../curation";
import {getServiceRoleSupabaseClient} from "./supabase";
import {search_news,fetch_social_posts,get_hotspots,get_air_quality,classify_credibility} from "./tools";
import t from "../../../messages/kurasi.json";

export const answer=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export const fail=(status:number)=>answer({ok:false},status);
export async function staff(req:Request){
 const token=req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
 if(!token)return null;
 // Boleh lebih dari satu ID per peran (dipisah koma), mis. akun tim + akun demo juri.
 // Satu akun tidak boleh memegang dua peran: editor mengajukan, moderator yang menyetujui.
 const ids=(v?:string)=>(v??"").split(",").map(x=>x.trim()).filter(Boolean);
 const writers=ids(process.env.ANKARA_EDITOR_ID),moderators=ids(process.env.ANKARA_MODERATOR_ID);
 if(!writers.length||!moderators.length||writers.some(w=>moderators.includes(w)))throw Error();
 const db=getServiceRoleSupabaseClient();
 const {data,error}=await db.auth.getUser(token);
 const actor=data.user?.id;
 if(error||!actor||(!writers.includes(actor)&&!moderators.includes(actor)))return null;
 return {db,actor,editor:writers.includes(actor)};
}
export async function run(input:Task):Promise<Report>{
 const model=process.env.ANKARA_GEMINI_MODEL,apiKey=process.env.GEMINI_API_KEY;
 const local=examine(input);
 if(!model||!apiKey)return {...local,engine:"local"};
 let rows:ReturnType<typeof search>|undefined;
 let compared=false;
 let newsData:Awaited<ReturnType<typeof search_news>>|undefined;
 let socialData:Awaited<ReturnType<typeof fetch_social_posts>>|undefined;
 let hotspotsData:Awaited<ReturnType<typeof get_hotspots>>|undefined;
 let airQualityData:Awaited<ReturnType<typeof get_air_quality>>|undefined;
 let credibilityData:Awaited<ReturnType<typeof classify_credibility>>|undefined;
 try{
  await generateText({
   model:createGoogleGenerativeAI({apiKey})(model),prompt:t.prompt+" "+input.region+" "+input.period,
   maxRetries:0,abortSignal:AbortSignal.timeout(20000),stopWhen:stepCountIs(7),
   toolChoice:"required",
   prepareStep:()=>({
    activeTools:rows?
     (compared?
      (newsData!==undefined?
       (socialData!==undefined?
        (hotspotsData!==undefined?
         (airQualityData!==undefined?["classify_credibility"]:["get_air_quality"])
         :["get_hotspots"])
        :["fetch_social_posts"])
       :["search_news"])
      :["cross_check_sources"])
     :["search_entries"]
   }),
   tools:{
    search_entries:tool({description:"Read the selected regional fire archive",inputSchema:z.object({}),
      execute:async()=>{rows=search(input);return rows;}}),
    cross_check_sources:tool({description:"Validate years, units and calculate both changes",inputSchema:z.object({}),
      execute:async()=>{
       if(!rows)throw Error();
       compared=true;
       return {result:input.period==="week"?null:check(rows)};
      }}),
    search_news:tool({description:"Search news articles related to the region and environmental aspects",inputSchema:z.object({}),
      execute:async()=>{newsData=await search_news(input.region,["karhutla","kebakaran","hutan"],AbortSignal.timeout(5000));return newsData;}}),
    fetch_social_posts:tool({description:"Fetch public social media posts (links only, no personal data)",inputSchema:z.object({}),
      execute:async()=>{socialData=await fetch_social_posts(input.region,["api","kebakaran"],AbortSignal.timeout(5000));return socialData;}}),
    get_hotspots:tool({description:"Get fire hotspot data from database",inputSchema:z.object({}),
      execute:async()=>{hotspotsData=await get_hotspots(input.region,7,AbortSignal.timeout(5000));return hotspotsData;}}),
    get_air_quality:tool({description:"Get air quality data (PM2.5, AQI) from observations",inputSchema:z.object({}),
      execute:async()=>{airQualityData=await get_air_quality(input.region,7,AbortSignal.timeout(5000));return airQualityData;}}),
    classify_credibility:tool({description:"Classify credibility of claims with A-D label",inputSchema:z.object({claim:z.string(),sources:z.array(z.object({url:z.string(),title:z.string(),publisher:z.string().optional()}))}),
      execute:async({claim,sources})=>{credibilityData=await classify_credibility(claim,sources,input.region,AbortSignal.timeout(10000));return credibilityData;}})
   }
  });
  if(rows&&compared)return {...local,engine:"ai"};
  console.warn("[kurator] model selesai tanpa alat wajib",{model,region:input.region,rows:Boolean(rows),compared});
 }catch(e){
  // The model never supplies numbers, permissions or public text. Catat penyebab tanpa kunci.
  const err=e as {name?:string;statusCode?:number;message?:string};
  console.error("[kurator] gemini gagal",{model,region:input.region,name:err?.name,status:err?.statusCode,
   message:String(err?.message??"").replace(apiKey,"***").slice(0,300)});
 }
 return {...local,engine:"fallback"};
}
