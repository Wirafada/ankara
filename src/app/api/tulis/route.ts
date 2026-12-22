/** Asisten Ruang tulis: saran judul, rapikan, ringkas, cek klaim. Hasil hanya saran; penulis yang memutuskan menerapkan. */
import { z } from "zod";
import { gemini, CRITERIA } from "@/lib/server/bacaan";

const input = z.object({ action: z.enum(["judul", "rapikan", "ringkas", "klaim"]), title: z.string().max(140), body: z.string().max(20000) });
const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });
const ASK: Record<string, string> = {
  judul: "Beri 3 alternatif judul (≤12 kata, tidak clickbait, sesuai isi), satu per baris tanpa nomor.",
  rapikan: "Rapikan ejaan dan kalimat sesuai PUEBI tanpa mengubah makna, fakta, atau angka. Kembalikan teks utuh yang sudah dirapikan saja.",
  ringkas: "Ringkas tulisan menjadi 2 kalimat untuk pratinjau artikel.",
  klaim: "Daftar klaim faktual (angka, tanggal, nama, sebab-akibat) dalam tulisan. Untuk tiap klaim tulis: klaim — label sementara A/B/C/D — sumber apa yang perlu dicantumkan. Jangan menilai benar/salah tanpa sumber.",
};
export async function POST(req: Request) {
  const p = input.safeParse(await req.json().catch(() => null));
  if (!p.success || !p.data.body.trim()) return json({ ok: false }, 400);
  const { action, title, body } = p.data;
  const text = await gemini(`Kamu asisten penyunting Ruang tulis ANKARA. Bahasa Indonesia yang jernih dan hangat. Jangan menambah fakta baru.\n${CRITERIA}`,
    `${ASK[action]}\n\nJudul: ${title || "(belum ada)"}\n\nTulisan:\n${body}`, 20000);
  return json({ engine: text ? "ai" : "local", text });
}
