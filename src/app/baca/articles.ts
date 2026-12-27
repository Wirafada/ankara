/** Bahan Ruang baca: artikel luar yang sudah dikurasi tim (public/berita.csv → berita.json),
 *  ditambah entri Katalog tim data (lewat /api/bacaan) dan tulisan penulis. */
import raw from "./berita.json";
import type { Aspect, Grade } from "../atlas/data";

export type Article = {
  id: string; kind: "luar" | "katalog" | "penulis";
  title: string; url: string; host: string; source: string;
  region: string; aspect: Aspect; label: Grade; reason: string;
  /** Gambar sampul dari sumber/mitra (dengan kredit). Kosong → sampul ilustrasi ANKARA. */
  image?: string | null; imageCredit?: string | null;
  /** Tautan diskusi asal (mis. thread Reddit) bila tim menemukannya. */
  discussion?: string | null;
  author?: string | null; date?: string | null; type?: string | null;
};

const SOURCE: Record<string, string> = { antaranews: "ANTARA", kompas: "Kompas", tempo: "Tempo", detik: "detikcom", mongabay: "Mongabay Indonesia", bps: "BPS", reddit: "Reddit" };
export const sourceOf = (host: string) => {
  const key = Object.keys(SOURCE).find(k => host.includes(k));
  return key ? SOURCE[key] + (host.split(".").length > 2 && !host.startsWith("www") ? " " + host.split(".")[0].replace(/^\w/, c => c.toUpperCase()) : "") : host;
};

/** Data kurasi lama memakai catatan internal ("Periksa sumber primer… sebelum publikasi").
 *  Untuk pengunjung, ganti dengan alasan yang menjelaskan kenapa labelnya B. */
const INTERNAL = /^Satu laporan (.+?) tentang (.+?)\. Periksa sumber primer dan bantahan sebelum publikasi\.$/;
export const publicReason = (reason: string) => reason.replace(INTERNAL, (_, src: string, topic: string) =>
  `Satu laporan ${src} tentang ${topic}. Media berita dengan redaksi dan narasumber yang jelas, tetapi belum dicocokkan dengan data primer seperti data lembaga atau pengukuran, jadi labelnya belum A.`);

export const ARTICLES: Article[] = (raw as { id: string; url: string; title: string; region: string; aspect: string; label: string; reason: string; host: string }[])
  .map(r => ({ ...r, reason: publicReason(r.reason), kind: "luar", source: sourceOf(r.host), aspect: r.aspect as Aspect, label: r.label as Grade }));
export const articleById = (id: string) => ARTICLES.find(a => a.id === id);

/** Skor relevansi sederhana: kata kunci di judul (bobot 3), wilayah sama (2), alasan (1). */
export function keywordScore(a: Pick<Article, "title" | "reason" | "region">, region: string, keywords: string[]) {
  const title = a.title.toLowerCase(), reason = a.reason.toLowerCase();
  let s = a.region === region.split("/")[0] ? 2 : 0;
  for (const k of keywords) { const w = k.toLowerCase().trim(); if (w.length < 3) continue; if (title.includes(w)) s += 3; else if (reason.includes(w)) s += 1; }
  return s;
}
export const readMinutes = (a: Article) => Math.max(2, Math.round((a.title.length + a.reason.length) / 60));
