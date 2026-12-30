import { withGemini } from "@/lib/server/gemini";
import { getServiceRoleSupabaseClient } from "./supabase";
import { generateText } from "ai";
import { CRITERIA } from "./bacaan";
import { areas } from "../curation";

type Region = (typeof areas)[number];

export async function search_news(region: Region, keywords: string[], signal?: AbortSignal): Promise<Array<{ title: string; url: string; snippet: string; published?: string }>> {
  const db = getServiceRoleSupabaseClient();
  try {
    const { data, error } = await db
      .from("sources")
      .select("url, title, publisher, published_at")
      .eq("kind", "media")
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(120)
      .abortSignal(signal ?? AbortSignal.timeout(5000));

    if (!error && data && data.length > 0) {
      // Hanya judul yang menyebut wilayah atau kata kunci; judul yang menyebut wilayah didahulukan.
      const has = (title: string | null, words: string[]) => words.some(w => (title ?? "").toLowerCase().includes(w.toLowerCase()));
      const place = region === "Kalimantan Tengah" ? [region, "Kalteng"] : region === "Jawa Barat" ? [region, "Jabar"] : ["Jakarta"];
      const local = data.filter(s => has(s.title, place));
      const topic = data.filter(s => !has(s.title, place) && has(s.title, keywords));
      return [...local, ...topic].slice(0, 10).map(s => ({
        title: s.title || "Berita lingkungan",
        url: s.url,
        snippet: `${s.publisher || "Media"} · ${has(s.title, place) ? region : "topik terkait, wilayah lain"}`,
        published: s.published_at?.slice(0, 10),
      }));
    }
  } catch {
  }

  return [];
}

export async function fetch_social_posts(region: Region, keywords: string[], signal?: AbortSignal): Promise<Array<{ url: string; snippet: string; platform: string }>> {
  const db = getServiceRoleSupabaseClient();
  try {
    const { data, error } = await db
      .from("sources")
      .select("url, title, domain")
      .in("kind", ["ugc", "social"])
      .limit(5)
      .abortSignal(signal ?? AbortSignal.timeout(5000));

    if (!error && data && data.length > 0) {
      return data.map(s => ({
        url: s.url,
        snippet: s.title || "Postingan publik terkait lingkungan",
        platform: s.domain?.includes("twitter") ? "Twitter" : s.domain?.includes("instagram") ? "Instagram" : "Media Sosial",
      }));
    }
  } catch {
    // Gagal query.
  }

  return [];
}

export async function get_hotspots(region: Region, days: number = 7, signal?: AbortSignal): Promise<{ count: number; confidence_high: number; latest?: string }> {
  const db = getServiceRoleSupabaseClient();
  
  const regionMap: Record<Region, string> = {
    "Kalimantan Tengah": "kalimantan-tengah",
    "Jawa Barat": "jawa-barat",
    "DKI Jakarta": "dki-jakarta",
  };
  const regionId = regionMap[region];
  
  try {
    const since = new Date(Date.now() - days * 86400_000).toISOString();
    const { data, error, count } = await db
      .from("hotspots")
      .select("confidence, acq_time", { count: "exact" })
      .eq("region_id", regionId)
      .gte("acq_time", since)
      .order("acq_time", { ascending: false })
      .limit(1000)
      .abortSignal(signal ?? AbortSignal.timeout(5000));

    if (error || !data) return { count: 0, confidence_high: 0 };

    const confidenceHigh = data.filter(h => ["h", "high", "n", "nominal"].includes(String(h.confidence).toLowerCase())).length;
    const latest = data[0]?.acq_time?.slice(0, 10);

    return { count: count ?? data.length, confidence_high: confidenceHigh, latest };
  } catch {
    return { count: 0, confidence_high: 0 };
  }
}

export async function get_air_quality(region: Region, days: number = 7, signal?: AbortSignal): Promise<{ pm25_avg?: number; aqi_avg?: number; latest?: string; source?: string }> {
  const db = getServiceRoleSupabaseClient();
  
  const regionMap: Record<Region, string> = {
    "Kalimantan Tengah": "kalimantan-tengah",
    "Jawa Barat": "jawa-barat",
    "DKI Jakarta": "dki-jakarta",
  };
  const regionId = regionMap[region];
  
  try {
    const since = new Date(Date.now() - days * 86400_000).toISOString();
    const { data: pm25, error: e1 } = await db
      .from("observations")
      .select("value, observed_at, source_id")
      .eq("indicator_id", "pm25")
      .eq("region_id", regionId)
      .gte("observed_at", since)
      .order("observed_at", { ascending: false })
      .limit(10)
      .abortSignal(signal ?? AbortSignal.timeout(5000));

    const { data: aqi, error: e2 } = await db
      .from("observations")
      .select("value, observed_at")
      .eq("indicator_id", "aqi")
      .eq("region_id", regionId)
      .gte("observed_at", since)
      .order("observed_at", { ascending: false })
      .limit(10)
      .abortSignal(signal ?? AbortSignal.timeout(5000));

    if ((e1 && e2) || (!pm25?.length && !aqi?.length)) {
      return {};
    }

    const pm25Avg = pm25 && pm25.length > 0 ? pm25.reduce((sum, o) => sum + Number(o.value), 0) / pm25.length : undefined;
    const aqiAvg = aqi && aqi.length > 0 ? aqi.reduce((sum, o) => sum + Number(o.value), 0) / aqi.length : undefined;
    const latest = pm25?.[0]?.observed_at?.slice(0, 10) || aqi?.[0]?.observed_at?.slice(0, 10);

    return {
      pm25_avg: pm25Avg ? Number(pm25Avg.toFixed(1)) : undefined,
      aqi_avg: aqiAvg ? Number(aqiAvg.toFixed(0)) : undefined,
      latest,
      source: "ISPU/Observations",
    };
  } catch {
    return {};
  }
}

export async function classify_credibility(
  claim: string,
  sources: Array<{ url: string; title: string; publisher?: string }>,
  region: Region,
  signal?: AbortSignal
): Promise<{ label: "A" | "B" | "C" | "D"; reasoning: string; sources_used: string[] }> {  
  const officialDomains = ["go.id", "nasa.gov", "bmkg.go.id", "bps.go.id", "klhk.go.id", "menlhk.go.id"];
  const credibleMedia = ["kompas.com", "tempo.co", "detik.com", "antaranews.com", "theconversation.com"];
  
  const officialSources = sources.filter(s => officialDomains.some(d => s.url.includes(d)));
  const mediaSources = sources.filter(s => credibleMedia.some(d => s.url.includes(d)));
  
  let label: "A" | "B" | "C" | "D" = "C";
  let reasoning = "Perlu verifikasi lebih lanjut.";
  
  if (officialSources.length >= 2) {
    label = "A";
    reasoning = `Terverifikasi oleh ${officialSources.length} sumber resmi: ${officialSources.map(s => s.publisher || new URL(s.url).hostname).join(", ")}.`;
  } else if (officialSources.length === 1 && mediaSources.length >= 1) {
    label = "A";
    reasoning = `Dikonfirmasi sumber resmi (${officialSources[0].publisher || new URL(officialSources[0].url).hostname}) dan media kredibel.`;
  } else if (officialSources.length === 1) {
    label = "B";
    reasoning = `Dapat dipertanggungjawabkan, bersumber dari ${officialSources[0].publisher || new URL(officialSources[0].url).hostname}.`;
  } else if (mediaSources.length >= 2) {
    label = "B";
    reasoning = `Dilaporkan oleh ${mediaSources.length} media kredibel: ${mediaSources.map(s => s.publisher || new URL(s.url).hostname).join(", ")}.`;
  } else if (mediaSources.length === 1) {
    label = "C";
    reasoning = `Hanya satu sumber media: ${mediaSources[0].publisher || new URL(mediaSources[0].url).hostname}. Perlu konfirmasi tambahan.`;
  } else if (sources.length === 0) {
    label = "D";
    reasoning = "Tidak ada sumber yang dapat diverifikasi.";
  }

  if (sources.length > 0) {
    const prompt = `Analisis kredibilitas klaim berikut untuk ${region}:\n\nKlaim: "${claim}"\n\nSumber:\n${sources.map((s, i) => `${i + 1}. ${s.title} (${s.url})`).join("\n")}\n\n${CRITERIA}\n\nTentukan label (A/B/C/D) dan berikan alasan singkat (maks 200 kata). Format: LABEL: X\nALASAN: ...`;
    const parsed = await withGemini("kredibilitas", 10000, async (model, _name, abortSignal) => {
      const result = await generateText({ model, prompt, maxRetries: 0, abortSignal });
      const text = result.text.trim();
      const labelMatch = text.match(/LABEL:\s*([ABCD])/i);
      const reasonMatch = text.match(/ALASAN:\s*([\s\S]+)/i);
      return labelMatch && reasonMatch ? { label: labelMatch[1].toUpperCase() as "A" | "B" | "C" | "D", reasoning: reasonMatch[1].trim().slice(0, 280) } : null;
    }, signal);
    if (parsed) { label = parsed.label; reasoning = parsed.reasoning; }
  }
  
  return {
    label,
    reasoning,
    sources_used: sources.map(s => s.url),
  };
}