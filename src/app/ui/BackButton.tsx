"use client";
/** Tombol kembali di bilah atas. Kembali ke halaman sebelumnya bila datang dari dalam ANKARA;
 *  bila halaman dibuka langsung (tautan luar, tab baru), naik ke halaman induknya atau Beranda. */
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import nav from "./nav.module.css";

let last: string | null = null, moved = false; // bertahan selama navigasi di sisi klien

const PARENT: Record<string, string> = { pejabat: "/daerah", auth: "/", admin: "/" };
function parentOf(path: string) {
  const seg = path.split("/").filter(Boolean);
  if (seg.length <= 1) return PARENT[seg[0]] ?? "/";
  return "/" + seg.slice(0, -1).join("/");
}

export default function BackButton({ label }: { label: string }) {
  const path = usePathname() ?? "/";
  const router = useRouter();
  useEffect(() => { if (last !== null && last !== path) moved = true; last = path; }, [path]);
  if (path === "/") return null;
  function back() {
    let sameSite = false;
    try { sameSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch { /* abaikan */ }
    if ((moved || sameSite) && history.length > 1) router.back();
    else router.push(parentOf(path));
  }
  return <button type="button" className={nav.back} onClick={back} aria-label={label} title={label}><ArrowLeft aria-hidden="true" size={20}/></button>;
}
