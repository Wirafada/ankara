"use client";
/** Halaman baca tulisan penulis. Moderator & penulis bisa melihat yang masih ditinjau (dengan sesi masuk). */
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Menu from "../../guest/Menu";
import { usePrefs } from "../../ui/prefs";
import "../../../../public/aset/tema/theme.css";
import page from "../../atlas/atlas.module.css";
import type { PostLike } from "../../tulis/kit/PostView";

const PostReader = dynamic(() => import("../../tulis/kit/PostView").then(m => m.PostReader), { ssr: false });
type Res = { post: { title: string; synopsis: string | null; cover: string | null; cover_alt: string | null; cover_credit: string | null; content: PostLike["content"]; font: PostLike["font"]; ads_mode: string; words: number; published_at: string | null; status: string }; author: { name: string; avatar: string | null; verified: boolean } };

export default function PostPage() {
  const { mode } = usePrefs();
  const [res, setRes] = useState<Res | null | undefined>();
  const [id, setId] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id") ?? "";
    if (!/^[0-9a-f-]{36}$/.test(id)) { queueMicrotask(() => setRes(null)); return; }
    queueMicrotask(() => setId(id));
    (async () => {
      let auth: Record<string, string> = {};
      try { const { createClient } = await import("@/lib/supabase"); const t = (await createClient().auth.getSession()).data.session?.access_token; if (t) auth = { Authorization: "Bearer " + t }; } catch { /* tamu */ }
      const r = await fetch("/api/tulisan/" + id, { headers: auth, cache: "no-store" });
      setRes(r.ok ? await r.json() : null);
    })().catch(() => setRes(null));
  }, []);
  return <main className={page.page} data-mode={mode}><Menu/>
    <nav style={{ fontSize: 14, marginBottom: 12 }}><Link prefetch={false} href="/baca">← Ruang baca</Link></nav>
    {res === undefined ? <h1 style={{ fontSize: "1.4rem" }}>Memuat tulisan…</h1> : res === null ? <><h1 style={{ fontSize: "1.6rem" }}>Tulisan tidak ditemukan</h1><p>Tulisan ini belum terbit, sudah ditarik, atau tautannya salah. <Link href="/baca">Kembali ke Ruang baca</Link></p></> : <>
      {res.post.status !== "published" && <p style={{ padding: 12, borderRadius: 12, background: "color-mix(in srgb,#D0812B 16%,transparent)" }}>Belum terbit (status: {res.post.status}). Hanya penulis dan moderator yang bisa melihat halaman ini.</p>}
      <PostReader id={id} author={res.author} post={{ title: res.post.title, synopsis: res.post.synopsis, cover: res.post.cover, coverAlt: res.post.cover_alt, coverCredit: res.post.cover_credit,
        content: res.post.content, font: res.post.font, adsMode: res.post.ads_mode, words: res.post.words, published: res.post.published_at }}/>
    </>}
  </main>;
}
