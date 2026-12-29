import {task} from "@/lib/curation";
import {staff,run,answer,fail} from "@/lib/server/curator";
import {z} from "zod";
const schema=task.extend({version:z.number().int().min(0).max(1000000),note:z.string().trim().min(5).max(280)});
export const maxDuration=60;
export async function POST(req:Request){
 try{
  const user=await staff(req);
  if(!user)return fail(401);
  if(!user.editor)return fail(403);
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return fail(400);
  const {region,period,version,note}=parsed.data;
  const report=await run({region,period});
  if(report.status!=="ok")return answer({report},422);
  const {data,error}=await user.db.rpc("ankara_decide",{area:region,expected:version,actor_id:user.actor,
    action_name:"submit",memo:note,payload:report});
  if(error)return fail(503);
  return data===true?answer({report},201):fail(409);
 }catch{return fail(503);}
}
