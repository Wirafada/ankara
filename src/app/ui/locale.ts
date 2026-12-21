"use client";

import { useMemo, useSyncExternalStore } from "react";
import { createTranslator, type AbstractIntlMessages } from "next-intl";
import id from "../../../messages/id.json";
import { getPrefs, usePrefs } from "./prefs";
import { toAksara } from "./aksara";

export type Messages = typeof id;
export const locales = ["id", "en", "nl", "ja", "de", "ko", "ar", "zh", "jv"] as const;
export type Locale = (typeof locales)[number];
export type LocaleChoice = Locale | "auto";
export const localeNames: Record<Locale, string> = {
  id: "Bahasa Indonesia", en: "English", nl: "Nederlands", ja: "日本語", de: "Deutsch",
  ko: "한국어", ar: "العربية", zh: "中文", jv: "Basa Jawa",
};
export const shortNames: Record<Locale, string> = {
  id: "ID", en: "EN", nl: "NL", ja: "日本語", de: "DE", ko: "한국어", ar: "العربية", zh: "中文", jv: "ꦗꦮ",
};
const intl: Record<Locale, string> = {
  id: "id-ID", en: "en-GB", nl: "nl-NL", ja: "ja-JP", de: "de-DE", ko: "ko-KR", ar: "ar", zh: "zh-CN", jv: "jv-ID",
};
export const numberLocale = (l: Locale) => (l === "en" ? "en-US" : l === "jv" ? "id-ID" : intl[l]);
export const dateLocale = (l: Locale) => (l === "jv" ? "id-ID" : intl[l]);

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

/** Ubah setiap teks dalam katalog (dipakai untuk Basa Jawa beraksara). Tautan dan kode dibiarkan. */
function mapText(node: unknown, fn: (s: string) => string): unknown {
  if (typeof node === "string") return fn(node);
  if (Array.isArray(node)) return node.map(n => mapText(n, fn));
  if (isTree(node)) return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, mapText(v, fn)]));
  return node;
}

const loaders = {
  en: () => import("../../../messages/en.json"),
  nl: () => import("../../../messages/nl.json"),
  ja: () => import("../../../messages/ja.json"),
  de: () => import("../../../messages/de.json"),
  ko: () => import("../../../messages/ko.json"),
  ar: () => import("../../../messages/ar.json"),
  zh: () => import("../../../messages/zh.json"),
  jv: () => import("../../../messages/jv.json"),
};
const catalog: Partial<Record<Locale, Messages>> = { id };
let revision = 0;

// Keep the displayed language and its direction consistent until the chunk is ready.
async function activate(target: Locale) {
  const request = ++revision;
  if (target !== "id" && !catalog[target]) {
    try {
      const { default: translation } = await loaders[target]();
      if (revision !== request) return;
      catalog[target] = merge(id, translation) as Messages;
    } catch {
      if (revision !== request) return;
      target = "id";
      choice = "auto";
    }
  }
  current = target;
  apply();
  listeners.forEach(f => f());
}

let aksaraCatalog: Messages | null = null;
function jvAksara(): Messages {
  aksaraCatalog ??= mapText(catalog.jv, toAksara) as Messages;
  return aksaraCatalog;
}

const storageKey = "ankara.locale";
const listeners = new Set<() => void>();
let choice: LocaleChoice = "auto";
let current: Locale = "id";
let ready = false;

/** Bahasa perangkat → salah satu bahasa ANKARA (bahasa Melayu dianggap Indonesia). */
export function detect(): Locale {
  if (typeof navigator === "undefined") return "id";
  for (const tag of navigator.languages ?? [navigator.language]) {
    let code = String(tag).toLowerCase().split("-")[0];
    if (code === "ms") code = "id";
    if ((locales as readonly string[]).includes(code)) return code as Locale;
  }
  return "id";
}

function apply() {
  if (typeof document === "undefined") return;
  const d = document.documentElement;
  d.lang = current;
  d.dir = current === "ar" ? "rtl" : "ltr";
  if (current === "jv" && getPrefs().aksara) d.dataset.script = "aksara"; else delete d.dataset.script;
}

function load() {
  if (ready) return;
  ready = true;
  try {
    const saved = localStorage.getItem(storageKey);
    choice = saved && (locales as readonly string[]).includes(saved) ? (saved as Locale) : "auto";
  } catch {
    choice = "auto";
  }
  void activate(choice === "auto" ? detect() : choice);
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!ready) {
    load();
  }
  return () => {
    listeners.delete(fn);
  };
}

export function setLocale(next: LocaleChoice) {
  choice = next;
  const target = next === "auto" ? detect() : next;
  try {
    if (next === "auto") localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, next);
    document.cookie = `ankara-locale=${target};path=/;max-age=31536000;samesite=lax`;
  } catch {
    /* tetap berganti untuk sesi ini */
  }
  void activate(target);
  if (current !== target) listeners.forEach(f => f());
}

/** Dipanggil saat pilihan aksara Jawa berubah, supaya atribut <html> ikut diperbarui. */
export function refreshScript() {
  apply();
  listeners.forEach(f => f());
}

export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, () => current, () => "id" as Locale);
}

export function useLocaleChoice(): LocaleChoice {
  return useSyncExternalStore(subscribe, () => choice, () => "auto" as LocaleChoice);
}

export function useMessages(): Messages {
  const locale = useLocale();
  const { aksara } = usePrefs();
  return locale === "jv" && aksara ? jvAksara() : (catalog[locale] ?? id);
}

export type Translate = (key: string, values?: Record<string, string | number>) => string;

export function useT(namespace: keyof Messages): Translate {
  const locale = useLocale();
  const messages = useMessages();
  return useMemo(() => {
    const tr = createTranslator({
      locale,
      messages: messages as unknown as AbstractIntlMessages,
      namespace,
    }) as unknown as Translate;
    return (key, values) => tr(key, values);
  }, [locale, namespace, messages]);
}
