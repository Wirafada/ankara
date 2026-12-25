import { redirect } from "next/navigation";

/** Laporan warga anonim ada di halaman Di sekitarmu. Tautan lama /laporan diarahkan ke sana. */
export default function LaporanPage() {
  redirect("/sekitar#lapor");
}
