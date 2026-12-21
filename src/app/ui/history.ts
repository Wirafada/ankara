"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { accounts } from "./account";
import { getPrefs } from "./prefs";

/**
 * Riwayat profil ala platform besar (YouTube, Netflix):
 * - view: halaman bacaan & wilayah yang dibuka
 * - like: yang disukai
 * - ask: pertanyaan ke Tanya ANKARA
 * - contribution: tulisan, dukungan kampanye, bagikan
 * Masuk akun → tersimpan di Supabase (tabel public.activity, hanya pemilik yang bisa membaca).
 * Tamu → tersimpan di perangkat ini, lalu dipindahkan ke akun saat masuk.
 * "Rekam riwayat" di Pengaturan bisa dijeda; suka dan kontribusi tetap tercatat karena itu tindakan sengaja.
 */
export const kinds = ["view", "like", "ask", "contribution"] as const;
export type Kind = (typeof kinds)[number];

const item = z.object({
  id: z.union([z.string(), z.number()]),
  kind: z.enum(kinds),
  ref: z.string().min(1).max(200),
  title: z.string().min(1).max(300),
  url: z.string().max(500).regex(/^\//).nullable().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
  at: z.number(),
});
export type Item = z.infer<typeof item>;
export type Entry = { ref: string; title: string; url?: string; meta?: Record<string, unknown> };

const key = "ankara.history.v1";
const limit = 300;
const event = "ankara-history";

function readLocal(): Item[] {
  try {
    return z.array(item).catch([]).parse(JSON.parse(localStorage.getItem(key) || "[]"));
  } catch {
    return [];
  }
}
function writeLocal(items: Item[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items.slice(0, limit)));
  } catch {
    /* penyimpanan penuh atau diblokir */
  }
}
const notify = () => window.dispatchEvent(new Event(event));

async function session() {
  const sb = accounts();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session ? { sb, user: data.session.user } : null;
}

type Row = { id: number; kind: Kind; ref: string; title: string; url: string | null; meta: Record<string, unknown> | null; created_at: string };
const fromRow = (r: Row): Item => ({ id: r.id, kind: r.kind, ref: r.ref, title: r.title, url: r.url, meta: r.meta ?? undefined, at: Date.parse(r.created_at) });
const clean = (e: Entry) => ({
  ref: e.ref.slice(0, 200), title: (e.title.trim() || e.ref).slice(0, 300),
  url: e.url && e.url.startsWith("/") ? e.url.slice(0, 500) : null, meta: e.meta ?? {},
});

/** Catat satu kejadian. Aman dipanggil di mana saja; kegagalan jaringan tidak mengganggu pengguna. */
export async function track(kind: Exclude<Kind, "like">, entry: Entry) {
  if ((kind === "view" || kind === "ask") && !getPrefs().history) return;
  const e = clean({ ...entry, ref: entry.ref || `${kind}:${Date.now()}` });
  const s = await session().catch(() => null);
  if (s) {
    await s.sb.from("activity").insert({ kind, ...e }).then(() => notify(), () => {});
    return;
  }
  const list = readLocal();
  const recent = list.find(i => i.kind === kind && i.ref === e.ref);
  if (kind === "view" && recent && Date.now() - recent.at < 10 * 60 * 1000) return;
  writeLocal([{ id: crypto.randomUUID(), kind, ...e, at: Date.now() }, ...list]);
  notify();
}

/** Suka / batal suka. Mengembalikan status baru. */
export async function toggleLike(entry: Entry, liked: boolean): Promise<boolean> {
  const e = clean(entry);
  const s = await session().catch(() => null);
  if (s) {
    const q = liked
      ? s.sb.from("activity").delete().eq("kind", "like").eq("ref", e.ref)
      : s.sb.from("activity").insert({ kind: "like", ...e });
    const { error } = await q;
    notify();
    return error ? liked : !liked;
  }
  const list = readLocal();
  writeLocal(liked ? list.filter(i => !(i.kind === "like" && i.ref === e.ref))
    : [{ id: crypto.randomUUID(), kind: "like", ...e, at: Date.now() }, ...list]);
  notify();
  return !liked;
}

export function useLiked(ref: string): [boolean, (entry: Entry) => void] {
  const [liked, setLiked] = useState(false);
  useEffect(() => {
    let live = true;
    const load = async () => {
      const s = await session().catch(() => null);
      if (s) {
        const { data } = await s.sb.from("activity").select("id").eq("kind", "like").eq("ref", ref).limit(1);
        if (live) setLiked(!!data?.length);
      } else if (live) setLiked(readLocal().some(i => i.kind === "like" && i.ref === ref));
    };
    void load();
    window.addEventListener(event, load);
    return () => { live = false; window.removeEventListener(event, load); };
  }, [ref]);
  return [liked, (entry: Entry) => { void toggleLike(entry, liked).then(setLiked); }];
}

/** Pindahkan riwayat tamu ke akun setelah masuk (sekali). */
async function migrate() {
  const s = await session().catch(() => null);
  const local = readLocal();
  if (!s || !local.length) return;
  const rows = local.filter(i => i.kind !== "like").map(({ kind, ref, title, url, meta, at }) =>
    ({ kind, ref, title, url: url ?? null, meta: meta ?? {}, created_at: new Date(at).toISOString() }));
  if (rows.length) {
    const { error } = await s.sb.from("activity").insert(rows);
    if (error) return;
  }
  for (const l of local.filter(i => i.kind === "like"))
    await s.sb.from("activity").insert({ kind: "like", ref: l.ref, title: l.title, url: l.url ?? null, meta: l.meta ?? {} });
  writeLocal([]);
}

export type HistoryState = { items: Item[]; loading: boolean; remote: boolean };

export function useHistory(kind: Kind) {
  const [state, set] = useState<HistoryState>({ items: [], loading: true, remote: false });
  const load = useCallback(async () => {
    const s = await session().catch(() => null);
    if (s) {
      await migrate();
      const { data, error } = await s.sb.from("activity").select("id,kind,ref,title,url,meta,created_at")
        .eq("kind", kind).order("created_at", { ascending: false }).limit(200);
      set({ items: error ? [] : (data as Row[]).map(fromRow), loading: false, remote: true });
    } else set({ items: readLocal().filter(i => i.kind === kind), loading: false, remote: false });
  }, [kind]);
  useEffect(() => {
    queueMicrotask(() => void load());
    window.addEventListener(event, load);
    return () => window.removeEventListener(event, load);
  }, [load]);

  const remove = useCallback(async (id: Item["id"]) => {
    const s = await session().catch(() => null);
    if (s && typeof id === "number") await s.sb.from("activity").delete().eq("id", id);
    else writeLocal(readLocal().filter(i => i.id !== id));
    notify();
  }, []);
  const clear = useCallback(async () => {
    const s = await session().catch(() => null);
    if (s) await s.sb.from("activity").delete().eq("kind", kind);
    else writeLocal(readLocal().filter(i => i.kind !== kind));
    notify();
  }, [kind]);
  return { ...state, remove, clear, reload: load };
}

/** Foto profil: dikecilkan ke 256×256 JPEG di perangkat sebelum diunggah. */
export async function shrink(file: File, size = 256): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d")!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
  bmp.close();
  return new Promise((ok, fail) => canvas.toBlob(b => (b ? ok(b) : fail(new Error("gambar"))), "image/jpeg", 0.86));
}

const avatarKey = "ankara.avatar.v1";

/** Simpan foto profil. Akun → Supabase Storage (bucket avatars, folder milik pengguna). Tamu → perangkat ini. */
export async function saveAvatar(file: File): Promise<string> {
  const blob = await shrink(file);
  const s = await session();
  if (s) {
    const path = `${s.user.id}/avatar.jpg`;
    const up = await s.sb.storage.from("avatars").upload(path, blob, { upsert: true, contentType: "image/jpeg", cacheControl: "60" });
    if (up.error) throw up.error;
    const url = s.sb.storage.from("avatars").getPublicUrl(path).data.publicUrl + "?v=" + Date.now();
    await s.sb.from("profiles").update({ avatar_url: url }).eq("id", s.user.id);
    await s.sb.auth.updateUser({ data: { avatar_url: url } });
    notify();
    return url;
  }
  const data = await new Promise<string>((ok, fail) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => fail(r.error);
    r.readAsDataURL(blob);
  });
  localStorage.setItem(avatarKey, data);
  notify();
  return data;
}

export async function removeAvatar() {
  const s = await session();
  if (s) {
    await s.sb.storage.from("avatars").remove([`${s.user.id}/avatar.jpg`]);
    await s.sb.from("profiles").update({ avatar_url: null }).eq("id", s.user.id);
    await s.sb.auth.updateUser({ data: { avatar_url: null } });
  } else localStorage.removeItem(avatarKey);
  notify();
}

export function useAvatar(): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const load = async () => {
      const s = await session().catch(() => null);
      const meta = s?.user.user_metadata?.avatar_url;
      const v = s ? (typeof meta === "string" ? meta : null) : localStorage.getItem(avatarKey);
      if (live) setUrl(v);
    };
    void load();
    window.addEventListener(event, load);
    return () => { live = false; window.removeEventListener(event, load); };
  }, []);
  return url;
}
