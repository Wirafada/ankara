import {getServiceRoleSupabaseClient} from "@/lib/server/supabase";

export async function published(){
 try{
  const {data,error}=await getServiceRoleSupabaseClient().from("ankara_current")
   .select("region,version,status,report,note,created_at").eq("status","approved").order("created_at",{ascending:false});
  if (error) {
    return { success: false as const, error: 'Database error', status: 503 };
  }
  return { success: true as const, entries: data };
 }catch{
  return { success: false as const, error: 'Server error', status: 503 };
 }
}
