"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { usePrefs } from "./prefs";
import { useLocale } from "./locale";

const families: Record<string, string> = {
  modern: "Plus+Jakarta+Sans:wght@400;500;600;700;800",
  terbaca: "Atkinson+Hyperlegible:wght@400;700",
  mesin: "Special+Elite&family=Courier+Prime:wght@400;700",
  jawa: "Noto+Sans+Javanese:wght@400;700",
};

/** Muat satu keluarga huruf Google sekali saja, hanya saat dibutuhkan (hemat untuk perangkat low-end). */
function ensure(id: keyof typeof families) {
  const key = "ankara-font-" + id;
  if (document.getElementById(key)) return;
  const link = document.createElement("link");
  link.id = key;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${families[id]}&display=swap`;
  document.head.appendChild(link);
}

/** Halaman yang menampilkan ornamen aksara Jawa walau dwi-aksara mati. */
const ornament = ["/", "/pengaturan", "/profil"];

export default function Fonts() {
  const p = usePrefs();
  const locale = useLocale();
  const path = usePathname() ?? "/";
  useEffect(() => {
    if (p.font in families) ensure(p.font as keyof typeof families);
    if (p.dual || (locale === "jv" && p.aksara) || ornament.includes(path)) ensure("jawa");
  }, [p.font, p.dual, p.aksara, locale, path]);
  return null;
}
