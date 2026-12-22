"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";
import data from "./themes.json";

/**
 * Preferensi tampilan dan privasi, disimpan di perangkat (localStorage).
 * Atribut di <html> dipasang di sini dan oleh skrip boot di layout.tsx (supaya tidak berkedip saat dimuat).
 */
export const themeIds = data.themes.map(t => t.id) as [string, ...string[]];
export const accentIds = data.aksen.map(a => a.id) as [string, ...string[]];
export const themes = data.themes;
export const accentColors = data.aksen;
export const fonts = ["nusantara", "modern", "terbaca", "mesin"] as const;
export const motifs = ["polos", "batik", "kawung", "langit"] as const;
export const sizes = [0, 1, 2, 3] as const;
export const follows = ["cuaca", "hutan", "air", "satwa", "sosial", "ekonomi"] as const;

const schema = z.object({
  mode: z.enum(["sistem", "terang", "gelap"]).catch("sistem"),
  theme: z.enum(themeIds).catch("laut"),
  accent: z.union([z.literal("tema"), z.enum(accentIds)]).catch("tema"),
  size: z.number().int().min(0).max(3).catch(1),
  font: z.enum(fonts).catch("nusantara"),
  motif: z.enum(motifs).catch("polos"),
  render: z.enum(["auto", "lite", "full"]).catch("auto"),
  motion: z.boolean().catch(false),
  contrast: z.boolean().catch(false),
  /** Bahasa Jawa ditulis dengan aksara Jawa (bukan huruf Latin). */
  aksara: z.boolean().catch(true),
  /** Judul halaman tampil dua aksara: Latin + aksara Jawa. */
  dual: z.boolean().catch(false),
  /** Rekam riwayat dilihat & pertanyaan (seperti "jeda riwayat" di YouTube). */
  history: z.boolean().catch(true),
  location: z.boolean().catch(true),
  anon: z.boolean().catch(false),
  notify: z.object({
    bencana: z.boolean().catch(true), bidang: z.boolean().catch(true),
    mingguan: z.boolean().catch(false), suara: z.boolean().catch(true),
  }).catch({ bencana: true, bidang: true, mingguan: false, suara: true }),
  follows: z.array(z.enum(follows)).max(follows.length).catch(["cuaca", "hutan", "satwa", "ekonomi"]),
});
export type Prefs = z.infer<typeof schema>;
export const defaults: Prefs = schema.parse({});

const key = "ankara.prefs.v1";
const listeners = new Set<() => void>();
let current: Prefs = defaults;
let ready = false;

/** Pasang preferensi ke <html>. Skrip boot di layout.tsx melakukan hal yang sama sebelum halaman tampil. */
export function paint(p: Prefs) {
  if (typeof document === "undefined") return;
  const d = document.documentElement.dataset;
  d.mode = p.mode;
  d.theme = p.theme;
  if (p.accent === "tema") delete d.accent; else d.accent = p.accent;
  d.size = String(p.size);
  d.font = p.font;
  d.motif = p.motif;
  if (p.motion) d.motion = "kurang"; else delete d.motion;
  if (p.contrast) d.contrast = "tinggi"; else delete d.contrast;
  if (p.dual) d.dual = ""; else delete d.dual;
}

function load() {
  if (ready) return;
  ready = true;
  try {
    const raw = localStorage.getItem(key);
    if (raw) current = schema.parse(JSON.parse(raw));
    else {
      // Pindahkan pilihan mode lama dari sesi tamu supaya tidak hilang.
      const old = JSON.parse(sessionStorage.getItem("ankara.guest.v1") || "{}");
      if (old.theme === "terang" || old.theme === "gelap") current = { ...current, mode: old.theme };
    }
  } catch {
    current = defaults;
  }
  paint(current);
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  load();
  const sync = (e: StorageEvent) => {
    if (e.key !== key) return;
    ready = false;
    load();
    listeners.forEach(f => f());
  };
  window.addEventListener("storage", sync);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", sync);
  };
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, () => current, () => defaults);
}

export function getPrefs(): Prefs {
  load();
  return current;
}

export function setPrefs(patch: Partial<Prefs>) {
  load();
  current = schema.parse({ ...current, ...patch });
  try {
    localStorage.setItem(key, JSON.stringify(current));
  } catch {
    /* tetap berlaku untuk sesi ini */
  }
  paint(current);
  listeners.forEach(f => f());
}

export function resetLook() {
  const { mode, theme, accent, size, font, motif, render, motion, contrast, dual } = defaults;
  setPrefs({ mode, theme, accent, size, font, motif, render, motion, contrast, dual });
}
