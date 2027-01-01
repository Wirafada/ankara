import {getServiceRoleSupabaseClient} from "@/lib/server/supabase";
import {answer,fail} from "@/lib/server/curator";
type Row={region:string;version:number;status:string;report:unknown;note:string;created_at:string};
/** Versi terakhir yang disetujui per wilayah. Dibaca dari riwayat, jadi draf baru yang masih menunggu tidak menurunkan versi yang sudah terbit. */
export async function published(){
 try{
  const {data,error}=await getServiceRoleSupabaseClient().from("ankara_log")
   .select("region,version,status,report,note,created_at").eq("status","approved").order("id",{ascending:false}).limit(60);
  if(error)return fail(503);
  const latest=new Map<string,Row>();
  for(const row of data as Row[])if(!latest.has(row.region))latest.set(row.region,row);
  return answer({entries:[...latest.values()]});
 }catch{return fail(503);}
}
