import { katalog, members, notion } from "@config";
import { z } from "zod";

const API = "https://api.notion.com/v1";
const VERSION = "2025-09-03";
export const notionReady = () => Boolean(process.env.NOTION_TOKEN);

async function call(path: string, body: unknown) {
  const res = await fetch(API + path, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.NOTION_TOKEN}`, "Notion-Version": VERSION, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data?.message === "string" ? data.message : `Notion ${res.status}`);
  return data;
}

const url = z.string().trim().url().max(2000).refine(u => /^https?:\/\//i.test(u), "harus http(s)");
export const entry = z.object({
  judul: z.string().trim().min(3).max(200),
  kontributor: z.enum(members.map(m => m.name) as [string, ...string[]]),
  jenis: z.enum(katalog.jenis as [string, ...string[]]),
  provinsi: z.enum(katalog.provinsi as [string, ...string[]]),
  wilayah: z.string().trim().max(200).optional().default(""),
  aspek: z.array(z.enum(katalog.aspek as [string, ...string[]])).min(1).max(7),
  tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sumber: url,
  arsip: url.optional().or(z.literal("")).default(""),
  file: url.optional().or(z.literal("")).default(""),
  label: z.enum(katalog.label as [string, ...string[]]),
  alasan: z.string().trim().min(5).max(500),
  rawan: z.boolean().default(false),
  sensitif: z.boolean().default(false),
  catatan: z.string().trim().max(1000).optional().default(""),
}).strict();
export type Entry = z.infer<typeof entry>;

const text = (s: string) => ({ rich_text: s ? [{ type: "text", text: { content: s } }] : [] });
const link = (s: string) => ({ url: s || null });

export async function addEntry(e: Entry) {
  const member = members.find(m => m.name === e.kontributor)!;
  const note = e.catatan ? `${e.catatan} · via Portal` : "Dikirim lewat Portal developer";
  const props = (withRelation: boolean) => ({
    Judul: { title: [{ type: "text", text: { content: e.judul } }] },
    ...(withRelation ? { Kontributor: { relation: [{ id: member.notion }] } } : {}),
    Jenis: { select: { name: e.jenis } },
    Provinsi: { select: { name: e.provinsi } },
    "Wilayah detail": text(e.wilayah),
    Aspek: { multi_select: e.aspek.map(name => ({ name })) },
    "Tanggal data": { date: { start: e.tanggal } },
    "Link sumber": link(e.sumber),
    "Link arsip": link(e.arsip),
    "File Drive": link(e.file),
    "Label sementara": { select: { name: e.label } },
    "Alasan label": text(e.alasan),
    "Rawan dihapus": { checkbox: e.rawan },
    "Konten sensitif": { checkbox: e.sensitif },
    Status: { status: { name: "Baru" } },
    // Nama kontributor selalu ikut di Catatan, supaya tetap terbaca walau relasi profil gagal.
    Catatan: text(withRelation ? note : `Kontributor: ${e.kontributor} · ${note}`),
  });
  const create = (withRelation: boolean) => call("/pages", { parent: { type: "data_source_id", data_source_id: notion.katalog }, properties: props(withRelation) });
  let page;
  try {
    page = await create(true);
  } catch (err) {
    // Integrasi "ANKARA Portal" belum diberi akses ke halaman profil anggota: simpan tanpa relasi daripada gagal total.
    if (!/could not find page|object_not_found|shared with your integration/i.test((err as Error).message)) throw err;
    page = await create(false);
  }
  return { id: page.id as string, url: page.url as string };
}

type Prop = Record<string, unknown> & { type?: string };
const plain = (p?: Prop) => {
  if (!p) return "";
  const arr = (p.title ?? p.rich_text) as { plain_text: string }[] | undefined;
  if (arr) return arr.map(t => t.plain_text).join("");
  if (p.select) return (p.select as { name: string }).name;
  if (p.status) return (p.status as { name: string }).name;
  if (p.date) return (p.date as { start: string }).start;
  if (p.multi_select) return (p.multi_select as { name: string }[]).map(o => o.name).join(", ");
  if (p.relation) return (p.relation as { id: string }[]).map(r => members.find(m => m.notion === r.id.replace(/-/g, ""))?.name ?? "?").join(", ");
  return "";
};

export async function recent() {
  const data = await call(`/data_sources/${notion.katalog}/query`, {
    page_size: 50, sorts: [{ timestamp: "created_time", direction: "descending" }],
  });
  return (data.results as { id: string; url: string; created_time: string; properties: Record<string, Prop> }[]).map(r => ({
    id: r.id, url: r.url, dibuat: r.created_time,
    judul: plain(r.properties.Judul), kontributor: plain(r.properties.Kontributor) || (plain(r.properties.Catatan).match(/^Kontributor: ([^·]+)/)?.[1]?.trim() ?? ""), jenis: plain(r.properties.Jenis),
    provinsi: plain(r.properties.Provinsi), label: plain(r.properties["Label sementara"]), status: plain(r.properties.Status),
  }));
}

/** Ekspor publik Katalog untuk Ruang baca ANKARA: hanya kolom publik (tanpa catatan/kontributor), hanya baris berlink https. */
export async function exportRows() {
  const out: Record<string, string>[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < 5; i++) {
    const data = await call(`/data_sources/${notion.katalog}/query`, { page_size: 100, start_cursor: cursor, sorts: [{ timestamp: "created_time", direction: "descending" }] });
    for (const r of data.results as { id: string; created_time: string; properties: Record<string, Prop> }[]) {
      const sumber = (r.properties["Link sumber"]?.url as string | undefined) ?? "";
      if (!/^https:\/\//.test(sumber) || plain(r.properties.Status) === "Ditolak") continue;
      out.push({ id: r.id, dibuat: r.created_time, judul: plain(r.properties.Judul), jenis: plain(r.properties.Jenis), provinsi: plain(r.properties.Provinsi),
        wilayah: plain(r.properties["Wilayah detail"]), aspek: plain(r.properties.Aspek), label: plain(r.properties["Label sementara"]), sumber,
        diskusi: (r.properties["Link diskusi"]?.url as string | undefined) ?? "",
        gambar: (r.properties["Link gambar"]?.url as string | undefined) ?? "", kredit: plain(r.properties["Kredit gambar"]) });
    }
    if (!data.has_more) break;
    cursor = data.next_cursor;
  }
  return out;
}
