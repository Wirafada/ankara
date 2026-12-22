"use client";
/**
 * Menu samping (desain "dengan menu samping"): rel ikon di layar lebar + laci berkelompok di semua ukuran.
 * Laci dibuka dengan tombol Menu di header; Esc atau klik latar menutupnya.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Award, BookMarked, BookOpen, Building2, NotebookPen, Crosshair, LayoutTemplate, Megaphone, ScrollText, ChartLine, CloudSun, Droplets, Flame, HandHeart, House, Landmark, LocateFixed, Map, Menu as MenuIcon,
  MessageCircleQuestion, PawPrint, PenLine, Settings, ShieldCheck, Trees, UserRound, Users, X,
} from "lucide-react";
import { useT } from "./locale";
import css from "./sidenav.module.css";

type Item = { href: string; key: string; Icon: typeof House; badge?: string };
const GROUPS: { key: string; items: Item[] }[] = [
  { key: "main", items: [
    { href: "/", key: "home", Icon: House },
    { href: "/sekitar", key: "near", Icon: LocateFixed, badge: "new" },
    { href: "/peta", key: "map", Icon: Map },
    { href: "/data", key: "data", Icon: ChartLine },
    { href: "/peta/detail", key: "mapx", Icon: Crosshair },
    { href: "/daerah", key: "regions", Icon: Building2 },
  ] },
  { key: "fields", items: [
    { href: "/bidang/cuaca", key: "cuaca", Icon: CloudSun },
    { href: "/bidang/hutan", key: "hutan", Icon: Trees },
    { href: "/bidang/air", key: "air", Icon: Droplets },
    { href: "/bidang/satwa", key: "satwa", Icon: PawPrint },
    { href: "/bidang/sosial", key: "sosial", Icon: Users },
    { href: "/bidang/ekonomi", key: "ekonomi", Icon: Landmark },
    { href: "/isu/karhutla", key: "fire", Icon: Flame, badge: "!" },
    { href: "/satwa", key: "animals", Icon: PawPrint },
  ] },
  { key: "community", items: [
    { href: "/chat", key: "ask", Icon: MessageCircleQuestion },
    { href: "/suara", key: "voice", Icon: PenLine },
    { href: "/tulis", key: "writeRoom", Icon: NotebookPen },
    { href: "/sekitar#lapor", key: "report", Icon: Megaphone },
    { href: "/penghargaan", key: "award", Icon: Award },
    { href: "/baca", key: "library", Icon: BookOpen },
    { href: "/donasi", key: "fund", Icon: HandHeart },
  ] },
  { key: "mod", items: [
    { href: "/moderasi", key: "mod", Icon: ShieldCheck, badge: "demo" },
    { href: "/kurasi", key: "curate", Icon: ShieldCheck },
    { href: "/transparansi", key: "log", Icon: ScrollText },
    { href: "/admin/konten", key: "site", Icon: LayoutTemplate },
  ] },
  { key: "info", items: [
    { href: "/profil", key: "profile", Icon: UserRound },
    { href: "/pengaturan", key: "settings", Icon: Settings },
    { href: "/pustaka", key: "refs", Icon: BookMarked },
  ] },
];
const RAIL = ["/", "/sekitar", "/peta", "/data", "/isu/karhutla", "/bidang/ekonomi", "/satwa", "/chat", "/pustaka"];

const on = (path: string, href: string) => href === "/" ? path === "/" : path === href || path.startsWith(href.split("#")[0] + "/") || path === href.split("#")[0];

export default function SideNav({ controls }: { controls: React.ReactNode }) {
  const t = useT("atlas");
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const btn = opener.current;
    const dialog = panel.current;
    const root = document.documentElement;
    const previous = root.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    dialog?.showModal();
    dialog?.querySelector("button")?.focus({ preventScroll: true });
    const wrapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !dialog) return;
      const nodes = Array.from(dialog.querySelectorAll<HTMLElement>(
        "a[href],button:not(:disabled),select:not(:disabled),[tabindex='0']"
      )).filter(node => node.getClientRects().length);
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (!nodes.includes(document.activeElement as HTMLElement) || document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    dialog?.addEventListener("keydown", wrapFocus);
    root.style.overflow = document.body.style.overflow = "hidden";
    return () => {
      dialog?.removeEventListener("keydown", wrapFocus);
      dialog?.close();
      root.style.overflow = previous;
      document.body.style.overflow = bodyOverflow;
      btn?.focus({ preventScroll: true });
    };
  }, [open]);
  useEffect(() => { queueMicrotask(() => setOpen(false)); }, [path]);
  const all = GROUPS.flatMap(g => g.items);
  return <>
    <button aria-label={t("nav.menu")} ref={opener} type="button" className={css.open} aria-expanded={open} aria-controls="menu-samping" onClick={() => setOpen(true)}>
      <MenuIcon aria-hidden="true" size={20}/><span>{t("nav.menu")}</span>
    </button>
    <nav className={css.rail} aria-label={t("nav.rail")}>
      {RAIL.map(href => { const it = all.find(i => i.href === href)!; return <Link prefetch={false} key={href} href={href} title={t(`nav.${it.key}`)}
        aria-label={t(`nav.${it.key}`)} aria-current={on(path, href) ? "page" : undefined}><it.Icon aria-hidden="true" size={20}/>{it.badge === "!" && <i/>}</Link>; })}
    </nav>
    {open && createPortal(<dialog ref={panel} className={css.scrim} onCancel={() => setOpen(false)}
      onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}
      id="menu-samping" aria-label={t("nav.menu")}>
      <div tabIndex={-1} className={css.drawer}>
        <div className={css.top}>
          <b>ANKARA</b>
          <button type="button" onClick={() => setOpen(false)} aria-label={t("nav.close")}><X aria-hidden="true" size={20}/></button>
        </div>
        <div className={css.preferences}>{controls}</div>
        {GROUPS.map(g => <div key={g.key} className={css.group}>
          <small>{t(`nav.g.${g.key}`)}</small>
          {g.items.map(it => <Link prefetch={false} key={it.href} href={it.href} aria-current={on(path, it.href) ? "page" : undefined} onClick={() => setOpen(false)}>
            <it.Icon aria-hidden="true" size={19}/><span>{t(`nav.${it.key}`)}</span>
            {it.badge && <em data-kind={it.badge}>{it.badge === "new" ? t("nav.new") : it.badge === "demo" ? "demo" : "!"}</em>}
          </Link>)}
        </div>)}
      </div>
    </dialog>, document.body)}
  </>;
}
