"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export default function ThemeButton() {
  const [dark, setDark] = useState(true);
  useEffect(() => { queueMicrotask(() => setDark(document.documentElement.dataset.theme !== "terang")); }, []);
  function flip() {
    const next = dark ? "terang" : "gelap";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("portal.theme", next); } catch { /* sesi saja */ }
    setDark(!dark);
  }
  return <button type="button" className="btn icon" onClick={flip} aria-label={dark ? "Ganti ke tema terang" : "Ganti ke tema gelap"}>
    {dark ? <Sun size={20} aria-hidden="true"/> : <Moon size={20} aria-hidden="true"/>}
  </button>;
}
