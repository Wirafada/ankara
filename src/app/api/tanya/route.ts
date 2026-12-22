/** Tanya ANKARA versi model: ambil bukti (data terukur + bacaan), lalu Gemini merangkum HANYA dari bukti itu dengan kutipan [n] dan label A–D. */
import { z } from "zod";
import data from "@/app/chat/evidence.json";
import { allArticles, gemini, CRITERIA } from "@/lib/server/bacaan";
import { keywordScore } from "@/app/baca/articles";
import { provinces } from "@/app/atlas/data";

const input = z.object({ q: z.string().trim().min(2).max(300), deep: z.boolean().default(false) });
const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });
const STOP = new Set("apa yang di ke dari dan atau untuk dengan ini itu ada bagaimana berapa kenapa mengapa siapa kapan tahun pada adalah apakah saja juga tentang soal".split(" "));

export async function POST(req: Request) {
  const p = input.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ ok: false }, 400);
  const { q, deep } = p.data, lower = q.toLowerCase();
  const words = lower.replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
  const region = provinces.find(r => lower.includes(r.name.toLowerCase()))?.slug ?? "";
  const rows = data.rows.map(r => ({ r, s: words.filter(w => (r.indicator + " " + r.region + " " + r.period).toLowerCase().includes(w)).length })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, deep ? 8 : 4);
  const arts = (await allArticles()).map(a => ({ a, s: keywordScore(a, region, words) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, deep ? 10 : 5);
  const sources = [
    ...rows.map(({ r }) => ({ title: `${r.indicator} · ${r.region} · ${r.period}: ${r.value} ${r.unit}`, url: data.sources[r.sourceIndex], label: "A" as const, kind: "data" })),
    ...arts.map(({ a }) => ({ title: a.title, url: a.url, label: a.label, kind: a.kind, id: a.id, source: a.source })),
  ].map((s, i) => ({ n: i + 1, ...s }));
  if (!sources.length) return json({ engine: "none", text: null, sources: [] });
  const text = await gemini(
    `Kamu Tanya ANKARA, asisten data lingkungan & sosial Indonesia. Jawab dalam bahasa penanya (default Indonesia), ringkas (≤${deep ? 220 : 120} kata).
Aturan: gunakan HANYA SUMBER di bawah; setiap klaim diberi kutipan [n]; tulis label kredibilitas sumber di samping kutipan, mis. [2·B].
Jangan mengarang angka, nama, atau tautan. Bila sumber tidak cukup, katakan apa yang belum ada dan data apa yang dibutuhkan.
Tetap netral untuk isu politik; jelaskan fakta, bukan opini. ${deep ? "Mode riset mendalam: susun 2–4 poin temuan, lalu satu baris 'Yang perlu dicek:'." : ""}
${CRITERIA}`,
    `Pertanyaan: ${q}\n\nSUMBER:\n${sources.map(s => `[${s.n}·${s.label}] ${s.title} (${s.url})`).join("\n")}`, deep ? 25000 : 15000);
  return json({ engine: text ? "ai" : "fallback", text, sources });
}
