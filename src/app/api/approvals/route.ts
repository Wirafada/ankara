import {staff,answer,fail} from "@/lib/server/curator";
import {task} from "@/lib/curation";
import {z} from "zod";

const decision=z.object({region:task.shape.region,version:z.number().int().positive(),action:z.enum(["approved","rejected"]),
 reason:z.string().trim().min(5).max(280),checked:z.literal(true)}).strict();
export async function GET(req:Request){
 try{
  const user=await staff(req);
  if(!user)return fail(401);
  const current=await user.db.from("ankara_current").select("region,version,status,note,report");
  const {data,error}=await user.db.from("ankara_log").select("region,version,status,actor,reason,created_at").order("id",{ascending:false}).limit(50);
  return error||current.error?fail(503):answer({editor:user.editor,events:data,current:current.data});
 }catch{return fail(503);}
}
export async function POST(req:Request){
 try{
  const user=await staff(req);
  if(!user)return fail(401);
  if(user.editor)return fail(403);
  const parsed=decision.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return fail(400);
  const {region,version,action,reason}=parsed.data;
  const {data,error}=await user.db.rpc("ankara_decide",{area:region,expected:version,actor_id:user.actor,
   action_name:action,memo:reason,payload:null});
  if(error)return fail(503);
  return data===true?answer({ok:true}):fail(409);
 }catch{return fail(503);}
}
