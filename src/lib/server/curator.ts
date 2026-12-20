import {generateText,stepCountIs,tool} from "ai";
import {createGoogleGenerativeAI} from "@ai-sdk/google";
import {z} from "zod";
import {examine,search,check,type Task,type Report} from "../curation";
import {getServiceRoleSupabaseClient} from "./supabase";
import t from "../../../messages/kurasi.json";

export const answer=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export const fail=(status:number)=>answer({ok:false},status);
export async function staff(req:Request){
 const token=req.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
 if(!token)return null;
 const writer=process.env.ANKARA_EDITOR_ID,moderator=process.env.ANKARA_MODERATOR_ID;
 if(!writer||!moderator||writer===moderator)throw Error();
 const db=getServiceRoleSupabaseClient();
 const {data,error}=await db.auth.getUser(token);
 const actor=data.user?.id;
 if(error||!actor||![writer,moderator].includes(actor))return null;
 return {db,actor,editor:actor===writer};
}
export async function run(input:Task):Promise<Report>{
 const model=process.env.ANKARA_GEMINI_MODEL,apiKey=process.env.GEMINI_API_KEY;
 const local=examine(input);
 if(!model||!apiKey)return {...local,engine:"local"};
 let rows:ReturnType<typeof search>|undefined;
 let compared=false;
 try{
  await generateText({
   model:createGoogleGenerativeAI({apiKey})(model),prompt:t.prompt+" "+input.region+" "+input.period,
   maxRetries:0,abortSignal:AbortSignal.timeout(16000),stopWhen:stepCountIs(2),
   toolChoice:"required",
   prepareStep:()=>({activeTools:rows?["cross_check_sources"]:["search_entries"]}),
   tools:{
    search_entries:tool({description:"Read the selected regional fire archive",inputSchema:z.object({}),
      execute:async()=>{rows=search(input);return rows;}}),
    cross_check_sources:tool({description:"Validate years, units and calculate both changes",inputSchema:z.object({}),
      execute:async()=>{
       if(!rows)throw Error();
       compared=true;
       return {result:input.period==="week"?null:check(rows)};
      }})
   }
  });
  if(rows&&compared)return {...local,engine:"ai"};
 }catch{/* The model never supplies numbers, permissions or public text. */}
 return {...local,engine:"fallback"};
}
