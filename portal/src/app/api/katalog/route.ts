import { authed, deny } from "@/lib/auth";
import { addEntry, entry, notionReady, recent } from "@/lib/notion";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function GET() {
  if (!(await authed())) return deny();
  if (!notionReady()) return json({ error: "NOTION_TOKEN belum diatur." }, 503);
  try { return json({ rows: await recent() }); }
  catch (e) { return json({ error: (e as Error).message }, 502); }
}

export async function POST(req: Request) {
  if (!(await authed())) return deny();
  if (!notionReady()) return json({ error: "NOTION_TOKEN belum diatur." }, 503);
  const parsed = entry.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Isian belum lengkap atau tidak valid.", fields: parsed.error.issues.map(i => i.path.join(".")) }, 400);
  try { return json(await addEntry(parsed.data), 201); }
  catch (e) { return json({ error: (e as Error).message }, 502); }
}
