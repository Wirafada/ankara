/** Saring berita yang relevan untuk satu wilayah/pejabat. Gemini memilih dari kandidat kata kunci; model tak bisa menambah artikel di luar kandidat. */
import { z } from "zod";
import { allArticles, gemini, jsonOf } from "@/lib/server/bacaan";
import { keywordScore } from "@/app/baca/articles";
import { checkRateLimit, getClientIdentifier, tooMany } from "@/lib/server/rate-limit";

const input = z.object({ region: z.string().max(120), keywords: z.array(z.string().max(80)).max(40), limit: z.number().int().min(1).max(12).default(6) });
const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const p = input.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ ok: false }, 400);
  const { region, keywords, limit } = p.data;
  const rl = await checkRateLimit(getClientIdentifier(req), "ai", "saring");
  // Lewat batas: tetap menjawab dengan pencocokan kata kunci, tanpa memanggil Gemini.
  const useAi = rl.allowed;
  const all = await allArticles();
  const cand = all.map(a => ({ a, s: keywordScore(a, region, keywords) })).filter(x => x.s > 0).sort((x, y) => y.s - x.s).slice(0, 18);
  const pick = (ids: { id: string; why: string }[]) => ids.flatMap(({ id, why }) => { const c = cand.find(x => x.a.id === id); return c ? [{ id, title: c.a.title, url: c.a.url, host: c.a.source, label: c.a.label, aspect: c.a.aspect, why: why.slice(0, 120) }] : []; }).slice(0, limit);
  if (useAi && cand.length > 1) {
    const out = jsonOf<{ id: string; why: string }[]>(await gemini(
      "Kamu penyaring berita ANKARA. Pilih hanya artikel yang benar-benar membahas wilayah atau pejabat yang diminta. Jawab JSON saja: [{\"id\":\"...\",\"why\":\"alasan ≤12 kata\"}], urut paling relevan. Jangan menambah id baru.",
      `Wilayah/pejabat: ${region}\nKata kunci: ${keywords.join(", ")}\nKandidat:\n${cand.map(x => `${x.a.id} | ${x.a.title} | ${x.a.region} | ${x.a.aspect}`).join("\n")}`, 12000));
    if (Array.isArray(out)) { const hits = pick(out.filter(o => typeof o?.id === "string").map(o => ({ id: o.id, why: String(o.why ?? "") }))); if (hits.length) return json({ engine: "ai", hits }); }
  }
  return json({ engine: "kata-kunci", hits: pick(cand.map(x => ({ id: x.a.id, why: x.a.region === region.split("/")[0] ? "wilayah sama" : "kata kunci cocok" }))) });
}
