"use client";

import { useMemo, useSyncExternalStore } from "react";
import { createTranslator, type AbstractIntlMessages } from "next-intl";
import id from "../../../messages/id.json";
import en from "../../../messages/en.json";

export type Messages = typeof id;
export const locales = ["id", "en"] as const;
export type Locale = (typeof locales)[number];
export const localeNames: Record<Locale, string> = { id: "Bahasa Indonesia", en: "English" };
export const shortNames: Record<Locale, string> = { id: "ID", en: "EN" };
export const numberLocale = (l: Locale) => (l === "en" ? "en-US" : "id-ID");

type Tree = { [key: string]: unknown };
const isTree = (v: unknown): v is Tree => typeof v === "object" && v !== null && !Array.isArray(v);

/** Bahasa lain diisi di atas teks Indonesia, jadi kunci yang belum diterjemahkan tetap tampil. */
function merge(base: unknown, over: unknown): unknown {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base) && Array.isArray(over))
    return base.map((item, i) => merge(item, over[i]));
  if (isTree(base) && isTree(over)) {
    const out: Tree = { ...base };
    for (const key of Object.keys(over)) out[key] = merge(base[key], over[key]);
    return out;
  }
  return typeof over === typeof base ? over : base;
}

const catalog: Record<Locale, Messages> = { id, en: merge(id, en) as Messages };

const storageKey = "ankara.locale";
const listeners = new Set<() => void>();
let current: Locale = "id";
let ready = false;

function apply() {
  if (typeof document === "undefined") return;
  document.documentElement.lang = current;
  document.documentElement.dir = "ltr";
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!ready) {
    ready = true;
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === "id" || saved === "en") current = saved;
    } catch {
      /* penyimpanan tidak tersedia: tetap bahasa Indonesia */
    }
    apply();
    if (current !== "id") queueMicrotask(() => listeners.forEach(f => f()));
  }
  return () => {
    listeners.delete(fn);
  };
}

export function setLocale(next: Locale) {
  current = next;
  try {
    localStorage.setItem(storageKey, next);
    document.cookie = `ankara-locale=${next};path=/;max-age=31536000;samesite=lax`;
  } catch {
    /* tetap berganti untuk sesi ini */
  }
  apply();
  listeners.forEach(f => f());
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, () => current, () => "id" as Locale);
}

export function useMessages(): Messages {
  return catalog[useLocale()];
}

export type Translate = (key: string, values?: Record<string, string | number>) => string;

export function useT(namespace: keyof Messages): Translate {
  const locale = useLocale();
  return useMemo(() => {
    const tr = createTranslator({
      locale,
      messages: catalog[locale] as unknown as AbstractIntlMessages,
      namespace,
    }) as unknown as Translate;
    return (key, values) => tr(key, values);
  }, [locale, namespace]);
}
