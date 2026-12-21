import {connection} from "next/server";

// Hanya ya/tidak: tidak pernah mengembalikan nilai env.
export async function GET(){
 await connection();
 const has=(...keys:string[])=>keys.every(k=>Boolean(process.env[k]));
 return Response.json({
  status:"ok",
  time:new Date().toISOString(),
  integrations:{
   supabase:has("NEXT_PUBLIC_SUPABASE_URL","NEXT_PUBLIC_SUPABASE_ANON_KEY","SUPABASE_SERVICE_ROLE_KEY"),
   gemini:has("GEMINI_API_KEY","ANKARA_GEMINI_MODEL"),
   roles:has("ANKARA_EDITOR_ID","ANKARA_MODERATOR_ID"),
  },
 },{headers:{"Cache-Control":"no-store"}});
}
