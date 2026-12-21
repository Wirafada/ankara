"use client";

import { useEffect } from "react";
import { usePrefs } from "./prefs";
import { useLocale } from "./locale";
import { toAksara } from "./aksara";

/** Alih aksara hanya bermakna untuk teks Indonesia dan Jawa (berhuruf Latin). */
const latin = ["id", "jv"];

/**
 * Dwi-aksara: setiap judul utama (h1, h2) mendapat atribut data-aksara berisi alih aksara Jawa,
 * lalu CSS menampilkannya di bawah judul (::after). DOM judul tidak diubah, jadi aman untuk hidrasi React,
 * dan teks tambahan tidak dibacakan dua kali oleh pembaca layar.
 */
export default function DualScript() {
  const { dual, aksara } = usePrefs();
  const locale = useLocale();
  useEffect(() => {
    const on = dual && latin.includes(locale) && !(locale === "jv" && aksara);
    const clear = () => document.querySelectorAll<HTMLElement>("[data-aksara]").forEach(n => { delete n.dataset.aksara; });
    if (!on) { clear(); return; }
    let queued = false;
    const run = () => {
      queued = false;
      document.querySelectorAll<HTMLElement>("main h1, main h2").forEach(h => {
        if (h.closest("[data-no-dwi]") || h.hasAttribute("data-no-dwi")) return;
        const jv = toAksara((h.textContent ?? "").trim());
        if (!/[\uA980-\uA9DF]/.test(jv)) { delete h.dataset.aksara; return; }
        if (h.dataset.aksara !== jv) h.dataset.aksara = jv;
      });
    };
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(run);
    });
    run();
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => { mo.disconnect(); clear(); };
  }, [dual, aksara, locale]);
  return null;
}
