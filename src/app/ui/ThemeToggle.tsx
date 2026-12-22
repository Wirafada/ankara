"use client";

import { useId, useSyncExternalStore } from "react";
import { setPrefs, usePrefs } from "./prefs";
import { useMessages } from "./locale";
import css from "./toggle.module.css";

const query = "(prefers-color-scheme: dark)";
function subscribe(fn: () => void) {
  const mq = matchMedia(query);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
}
function useSystemDark() {
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false);
}

/** Mode yang benar-benar tampil: "sistem" diterjemahkan dari pengaturan perangkat. */
export function useDark() {
  const { mode } = usePrefs();
  const system = useSystemDark();
  return mode === "gelap" || (mode === "sistem" && system);
}

/** Sakelar terang/gelap: siang dengan matahari, malam dengan bulan dan bintang, di atas lanskap gunung, sawah dan laut. */
export default function ThemeToggle() {
  const uid = useId();
  const dark = useDark();
  const m = useMessages();
  const label = m.shell.theme + ": " + (dark ? m.regional.modes.gelap : m.regional.modes.terang);
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label={label} title={label}
      className={css.toggle} data-dark={dark || undefined}
      onClick={() => setPrefs({ mode: dark ? "terang" : "gelap" })}>
      <svg viewBox="0 0 88 40" aria-hidden="true" className={css.scene}>
        <defs>
          <linearGradient id={uid + "-day"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8EC8EE"/><stop offset="1" stopColor="#FBE3A6"/>
          </linearGradient>
          <linearGradient id={uid + "-night"} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#141C3A"/><stop offset="1" stopColor="#4A3466"/>
          </linearGradient>
          <clipPath id={uid + "-pill"}><rect width="88" height="40" rx="20"/></clipPath>
        </defs>
        <g clipPath={`url(#${uid}-pill)`}>
          <rect width="88" height="40" fill={`url(#${uid}-day)`}/>
          <rect width="88" height="40" fill={`url(#${uid}-night)`} className={css.night}/>
          <g className={css.stars} fill="#FFF7D6">
            <circle cx="14" cy="9" r="1"/><circle cx="26" cy="5" r=".8"/><circle cx="36" cy="12" r="1.1"/>
            <circle cx="22" cy="15" r=".7"/><circle cx="46" cy="7" r=".8"/>
            <path d="M31 19l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/>
          </g>
          <g className={css.clouds} fill="#fff">
            <path d="M44 13a4 4 0 0 1 7-2a3 3 0 0 1 5 2.2h-12z" opacity=".9"/>
            <path d="M60 8a3 3 0 0 1 5.4-1.4a2.4 2.4 0 0 1 4 1.6h-9.4z" opacity=".8"/>
          </g>
          {/* gunung berapi, sawah berundak, laut */}
          <path className={css.far} d="M0 30 L14 22 L22 25 L36 14 L41 16 L47 13 L62 24 L74 20 L88 27 V40 H0Z"/>
          <path className={css.smoke} d="M43 12c-1-2 1-3 0-5" fill="none" strokeWidth="1.2" strokeLinecap="round"/>
          <path className={css.near} d="M0 33 Q16 27 30 31 T60 30 T88 31 V40 H0Z"/>
          <path className={css.terrace} d="M4 35 Q20 31 34 34 M10 38 Q26 34 44 37" fill="none" strokeWidth=".9"/>
          <path className={css.sea} d="M48 36 Q66 32 88 34 V40 H48Z"/>
        </g>
      </svg>
      <span className={css.knob}>
        <svg viewBox="0 0 24 24" aria-hidden="true" data-loop="" className={css.sun}>
          <circle cx="12" cy="12" r="5" fill="#FFC93C"/>
          <g stroke="#FFB020" strokeWidth="2" strokeLinecap="round">
            <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>
          </g>
        </svg>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={css.moon}>
          <path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.2A7 7 0 0 1 15.5 3.5z" fill="#F4EBC8"/>
          <circle cx="10" cy="10" r="1.2" fill="#D9CC9E"/><circle cx="12.5" cy="15.5" r=".9" fill="#D9CC9E"/>
        </svg>
      </span>
    </button>
  );
}
