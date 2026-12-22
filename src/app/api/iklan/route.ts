/** Iklan UMKM mitra yang aktif dan punya perjanjian tertulis (consent). Kosong = tampilkan slot "ruang untuk UMKM mitra". */
import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
export async function GET() {
  await connection();
  const { data } = await getServiceRoleSupabaseClient().from("ad_partners").select("id,name,tagline,url,image_url,region,category").eq("active", true).eq("consent", true).limit(20);
  return Response.json({ ads: data ?? [] }, { headers: { "Cache-Control": "public, s-maxage=300" } });
}
