import { connection } from "next/server";
import { getServiceRoleSupabaseClient } from "@/lib/server/supabase";
import { XMLParser } from "fast-xml-parser";

const json = (d: unknown, s = 200) => Response.json(d, { status: s, headers: { "Cache-Control": "no-store" } });

/** Umpan RSS resmi yang disediakan penerbitnya. Kompas tidak dipakai: kompas.com tidak menyediakan umpan RSS,
 *  dan robots.txt serta ketentuan penggunaannya melarang pengambilan otomatis. */
const RSS_FEEDS = [
  // Antara: rubrik lingkungan "Warta Bumi" (alamat lama /rss/lingkungan sudah 404). Daftar umpan: antaranews.com/rss
  { url: "https://www.antaranews.com/rss/warta-bumi.xml", domain: "antaranews.com", publisher: "Antara News", kind: "media" as const },
  { url: "https://www.mongabay.co.id/feed/", domain: "mongabay.co.id", publisher: "Mongabay Indonesia", kind: "media" as const },
];

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  ignoreDeclaration: true,
  ignorePiTags: true,
  parseTagValue: false,
  trimValues: true,
  cdataPropName: "__cdata",
});

type RSSItem = {
  title: string;
  link: string;
  pubDate?: string;
  description?: string;
};

function extractItems(parsed: Record<string, unknown>): RSSItem[] {
  const rss = parsed?.rss as Record<string, unknown> | undefined;
  const channel = rss?.channel || (parsed as Record<string, unknown>)?.feed;
  if (!channel || typeof channel !== "object") return [];

  const channelObj = channel as Record<string, unknown>;
  const rawItems = channelObj.item || channelObj.entry;
  let items: unknown[] = [];
  
  if (Array.isArray(rawItems)) {
    items = rawItems;
  } else if (rawItems !== null && rawItems !== undefined) {
    items = [rawItems];
  }

  return items
    .filter((item: unknown): item is Record<string, unknown> => item !== null && typeof item === "object")
    .map((item: Record<string, unknown>) => {
      let title = item.title;
      let link = item.link;
      const pubDate = item.pubDate || item.published || item["dc:date"];
      let description = item.description || item.summary;

      if (typeof title === "object" && title !== null) {
        const titleObj = title as Record<string, unknown>;
        title = titleObj["#text"] || titleObj.__cdata || "";
      }
      if (typeof link === "object" && link !== null) {
        const linkObj = link as Record<string, unknown>;
        link = linkObj["@_href"] || linkObj["#text"] || "";
      }
      if (typeof description === "object" && description !== null) {
        const descObj = description as Record<string, unknown>;
        description = descObj["#text"] || descObj.__cdata || "";
      }

      return { 
        title: String(title || ""), 
        link: String(link || ""), 
        pubDate: pubDate ? String(pubDate) : undefined, 
        description: description ? String(description) : undefined 
      };
    })
    .filter((item: RSSItem) => item.title && item.link && item.link.startsWith("http"));
}

export async function POST(req: Request) {
  await connection();

  const auth = req.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (!secret || auth !== `Bearer ${secret}`) {
    return json({ error: "Unauthorized" }, 401);
  }

  try {
    const db = getServiceRoleSupabaseClient();
    let inserted = 0;
    const failed: string[] = [];

    for (const feed of RSS_FEEDS) {
      try {
        const res = await fetch(feed.url, { signal: AbortSignal.timeout(10000), headers: { "User-Agent": "ANKARA/1.0 (+https://ankara-nusantara.vercel.app)", Accept: "application/rss+xml, application/xml, text/xml" } });
        if (!res.ok) {
          failed.push(`${feed.domain}: HTTP ${res.status}`);
          continue;
        }

        const xml = await res.text();
        const parsed = parser.parse(xml);
        const items = extractItems(parsed);

        if (items.length === 0) {
          failed.push(`${feed.domain}: no items parsed`);
          continue;
        }

        const inserts = items.map(item => ({
          url: item.link,
          domain: feed.domain,
          title: item.title.slice(0, 400),
          publisher: feed.publisher,
          kind: feed.kind,
          published_at: item.pubDate && !Number.isNaN(Date.parse(item.pubDate)) ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
        }));

        // Buang URL ganda dalam satu umpan dan tanggal yang tidak terbaca, supaya satu baris buruk tidak menggagalkan seluruh umpan.
        const unique = [...new Map(inserts.filter(r => r.url).map(r => [r.url, r])).values()];
        const { error, count } = await db.from("sources").upsert(unique, { onConflict: "url", ignoreDuplicates: true, count: "exact" });
        if (error) failed.push(`${feed.domain}: db ${error.message}`);
        else inserted += count ?? 0;
      } catch (err) {
        failed.push(`${feed.domain}: ${err instanceof Error ? err.message : "unknown error"}`);
      }
    }

    const summary = { ok: failed.length < RSS_FEEDS.length, inserted, failed: failed.length > 0 ? failed : undefined };
    console.log("ingest-rss", JSON.stringify(summary));
    return json(summary, 200);
  } catch (error) {
    console.error("Ingest RSS error:", error);
    return json({ error: "Internal error" }, 500);
  }
}
// Vercel Cron memanggil dengan GET (header Authorization: Bearer CRON_SECRET).
export const GET = POST;
