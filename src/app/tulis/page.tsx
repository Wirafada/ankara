"use client";
/** Ruang tulis. Editor dimuat hanya di halaman ini (tidak membebani halaman lain di perangkat low-end). */
import dynamic from "next/dynamic";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useGuest } from "../guest/session";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import page from "../atlas/atlas.module.css";

const WriteRoom = dynamic(() => import("./WriteRoom"), { ssr: false, loading: () => <p>Memuat ruang tulis…</p> });
export default function Write() {
  const at = useT("atlas");
  const { ready } = useGuest();
  const { mode } = usePrefs();
  return <main className={page.page} data-mode={mode} style={{ maxWidth: "none", paddingInline: "clamp(16px,3vw,48px)" }}><Menu/>
    <span className={page.tag}>{at("write.tag")}</span>
    <p className={page.muted} style={{ maxWidth: "70ch", marginTop: 6 }}>Tulis dengan format lengkap: judul bertingkat, daftar, tautan, gambar, tabel, grafik, dan rumus LaTeX. Draf tersimpan otomatis di perangkat; tulisan terbit setelah ditinjau moderator.</p>
    {ready ? <WriteRoom/> : <p>Memuat…</p>}</main>;
}
