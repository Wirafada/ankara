import {connection} from "next/server";
import {published} from "@/lib/server/published";
export async function GET(){
 await connection();
 return published();
}
