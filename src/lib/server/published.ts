import {getServiceRoleSupabaseClient} from "@/lib/server/supabase";
import {answer,fail} from "@/lib/server/curator";
export async function published(){
 try{
  const {data,error}=await getServiceRoleSupabaseClient().from("ankara_current")
   .select("region,version,status,report,note,created_at").eq("status","approved").order("created_at",{ascending:false});
  return error?fail(503):answer({entries:data});
 }catch{return fail(503);}
}
