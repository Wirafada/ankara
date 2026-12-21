import {connection} from "next/server";
import {published} from "@/lib/server/published";

export async function GET(){
 await connection();
 const result = await published();
 
 if (!result.success) {
   return Response.json(
     { error: result.error },
     { status: result.status }
   );
 }
 
 return Response.json({ entries: result.entries });
}
