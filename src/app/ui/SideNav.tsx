"use client";
/**
 * Menu samping (desain "dengan menu samping"): rel ikon di layar lebar + laci berkelompok di semua ukuran.
 * Laci dibuka dengan tombol Menu di header; Esc atau klik latar menutupnya.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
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

const all = GROUPS.flatMap(g => g.items);
let openMenu: (() => void) | undefined;

export default function SideNav() {
  const t = useT("atlas");
  const path = usePathname() ?? "/";
  return <>
    <button aria-label={t("nav.menu")} type="button" className={css.open} aria-haspopup="dialog" aria-controls="menu-samping" onClick={e => { e.currentTarget.focus({ preventScroll: true }); openMenu?.(); }}>
      <MenuIcon aria-hidden="true" size={20}/><span>{t("nav.menu")}</span>
    </button>
    <nav className={css.rail} aria-label={t("nav.rail")}>
      {RAIL.map(href => { const it = all.find(i => i.href === href)!; return <Link prefetch={false} key={href} href={href} title={t(`nav.${it.key}`)}
        aria-label={t(`nav.${it.key}`)} aria-current={on(path, href) ? "page" : undefined}><it.Icon aria-hidden="true" size={20}/>{it.badge === "!" && <i/>}</Link>; })}
    </nav>
  </>;
}

// Keep one dialog across route changes. Build its contents at idle, never
// prefetch the full set of destinations just because the drawer is ready.
export function MenuDrawer({ controls }: { controls: ReactNode }) {
  const t = useT("atlas");
  const path = usePathname() ?? "/";
  const panel = useRef<HTMLDialogElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready) return;
    if (typeof window.requestIdleCallback === "function") {
      const task = window.requestIdleCallback(() => setReady(true), { timeout: 1500 });
      return () => window.cancelIdleCallback(task);
    }
    const timer = setTimeout(() => setReady(true), 400);
    return () => clearTimeout(timer);
  }, [ready]);

  useLayoutEffect(() => {
    openMenu = () => {
      if (!ready) flushSync(() => setReady(true));
      const dialog = panel.current;
      if (!dialog || dialog.open) return;
      dialog.showModal();
      dialog.querySelector("button")?.focus({ preventScroll: true });
    };
    return () => { openMenu = undefined; };
  }, [ready]);

  useLayoutEffect(() => { panel.current?.close(); }, [path]);

  useEffect(() => {
    const dialog = panel.current;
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
    return () => dialog?.removeEventListener("keydown", wrapFocus);
  }, [ready]);

  if (!ready) return null;
  return <dialog ref={panel} className={css.scrim}
      onClick={e => { if (e.target === e.currentTarget) panel.current?.close(); }}
      id="menu-samping" aria-label={t("nav.menu")}>
      <div tabIndex={-1} className={css.drawer}>
        <div className={css.top}>
          <b>ANKARA</b>
          <button type="button" onClick={() => panel.current?.close()} aria-label={t("nav.close")}><X aria-hidden="true" size={20}/></button>
        </div>
        <div className={css.preferences}>{controls}</div>
        {GROUPS.map(g => <div key={g.key} className={css.group}>
          <small>{t(`nav.g.${g.key}`)}</small>
          {g.items.map(it => <Link prefetch={false} key={it.href} href={it.href} aria-current={on(path, it.href) ? "page" : undefined} onNavigate={() => panel.current?.close()}>
            <it.Icon aria-hidden="true" size={19}/><span>{t(`nav.${it.key}`)}</span>
            {it.badge && <em data-kind={it.badge}>{it.badge === "new" ? t("nav.new") : it.badge === "demo" ? "demo" : "!"}</em>}
          </Link>)}
        </div>)}
      </div>
    </dialog>;
}
