import {connection} from "next/server";
import {published} from "@/lib/server/published";

/** Hasil kurasi yang sudah disetujui moderator, untuk halaman /entries. Berbeda dari /api/entries (tabel `entries`). */
export async function GET(){
 await connection();
 return published();
}
