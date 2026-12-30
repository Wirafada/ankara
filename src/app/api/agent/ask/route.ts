import {examine,task} from "@/lib/curation";
import {answer,fail} from "@/lib/server/curator";
import {lookup} from "@/app/chat/search";
import {tanya} from "@/lib/server/tanya";
import {dailyHotspots} from "@/lib/server/daily";
import {checkRateLimit,getClientIdentifier,tooMany} from "@/lib/server/rate-limit";
import {z} from "zod";

// Dipakai gelembung Tanya ANKARA (query) dan perintah "pantau" di /chat (tugas kurasi).
export const maxDuration=30;
export async function POST(req:Request){
 const id=getClientIdentifier(req);
 const limit=await checkRateLimit(id,"ask","bubble");
 if(!limit.allowed)return tooMany(limit);
 const body=await req.json().catch(()=>null);
 const parsed=task.safeParse(body);
 if(parsed.success){
  const now=Date.now();
  const daily=parsed.data.period==="week"?await dailyHotspots(parsed.data.region,now):null;
  return answer({...examine(parsed.data,now,daily),engine:"local"});
 }
 const q=z.object({query:z.string().trim().min(1).max(160)}).strict().safeParse(body);
 if(!q.success)return fail(400);
 const result=lookup(q.data.query);
 if(result?.records.length)return answer({result});
 // Tidak cocok dengan arsip: pakai penjawab bersumber yang sama dengan halaman /chat (batas AI sendiri).
 const ai=await checkRateLimit(id,"ai","tanya");
 if(!ai.allowed)return answer({result,reply:null,limited:true});
 const reply=await tanya(q.data.query).catch(()=>null);
 return answer({result,reply:reply&&reply.sources.length?reply:null});
}
