"use client";
import Link from "../ui/NavLink";
import { usePathname } from "next/navigation";
import { Languages, BookOpen, HandHeart, House, Map, MessageCircleQuestion, PenLine, Settings, UserRound } from "lucide-react";
import { useGuest } from "./session";
import ThemeToggle from "../ui/ThemeToggle";
import { localeNames, locales, shortNames, setLocale, useLocaleChoice, useMessages, type LocaleChoice } from "../ui/locale";
import { displayName, useAccount } from "../ui/account";
import styles from "./space.module.css";
import nav from "../ui/nav.module.css";
import SideNav from "../ui/SideNav";
import BackButton from "../ui/BackButton";

const links = [
  { href: "/", key: "home", Icon: House },
  { href: "/peta", key: "data", Icon: Map },
  { href: "/baca", key: "library", Icon: BookOpen },
  { href: "/chat", key: "ask", Icon: MessageCircleQuestion },
  { href: "/tulis", key: "write", Icon: PenLine },
  { href: "/donasi", key: "fund", Icon: HandHeart },
] as const;
const mobile = ["home", "data", "ask", "library", "fund"] as const;

function active(path: string, href: string) {
  if (href === "/") return path === "/";
  if (href === "/peta") return ["/peta", "/dashboard", "/daerah"].some(p => path.startsWith(p));
  return path.startsWith(href);
}

export default function Menu() {
  const { state, error } = useGuest();
  const m = useMessages();
  const s = m.shell;
  const path = usePathname() ?? "/";
  const { user } = useAccount();
  const who = user ? displayName(user) : state.alias.trim() || s.guest;
  return <>
    <a className={nav.skip} href="#isi">{s.skip}</a>
    <header data-shell="" className={`${styles.menu} ${nav.bar}`}>
      <SideNav/>
      <BackButton label={s.back}/>
      <Link prefetch={false} href="/" className={nav.brand} aria-label="ANKARA">
        <span className={nav.mark} aria-hidden="true"/>
        <span className={nav.word}>ANKARA</span>
      </Link>
      <nav aria-label={s.main} className={nav.links}>
        {links.map(({ href, key, Icon }) =>
          <Link prefetch={false} key={href} href={href} aria-current={active(path, href) ? "page" : undefined}>
            <Icon aria-hidden="true" size={17}/>{s[key]}
          </Link>)}
      </nav>
      <div className={nav.tools}>
        <div className={nav.preferences}><Preferences/></div>
        <Link prefetch={false} href="/pengaturan" className={nav.gear} aria-label={s.settings} title={s.settings}
          aria-current={path.startsWith("/pengaturan") ? "page" : undefined}>
          <Settings aria-hidden="true" size={19}/>
        </Link>
        <Link prefetch={false} href={user ? "/profil" : "/auth/login"} className={nav.account} aria-label={user || state.alias.trim() ? who : s.signIn}
          aria-current={path.startsWith("/profil") || path.startsWith("/auth") ? "page" : undefined}>
          <UserRound aria-hidden="true" size={18}/>
          <span className={nav.who}>{user || state.alias.trim() ? who : s.signIn}</span>
        </Link>
      </div>
    </header>
    <BottomNav/>
    {error && <p role="alert">{m.guest.blocked}</p>}
    <span id="isi" className={nav.anchor}/>
  </>;
}

export function BottomNav() {
  const s = useMessages().shell;
  const path = usePathname() ?? "/";
  return (
    <nav data-shell="" aria-label={s.mobile} className={nav.dock}>
      {mobile.map(key => {
        const { href, Icon } = links.find(l => l.key === key)!;
        return <Link prefetch={false} key={key} href={href} aria-label={s[key]} data-center={key === "ask" || undefined}
          aria-current={active(path, href) ? "page" : undefined}>
          <span className={nav.icon}><Icon aria-hidden="true" size={key === "ask" ? 24 : 20}/></span>
          <span>{s[key]}</span>
        </Link>;
      })}
    </nav>
  );
}

export function Preferences() {
  const m = useMessages();
  const s = m.shell;
  const choice = useLocaleChoice();
  return <>
        <label className={nav.pick}><Languages aria-hidden="true" size={17}/><span className={nav.hide}>{s.language}</span>
          <select aria-label={s.language} value={choice} onChange={e => setLocale(e.target.value as LocaleChoice)}>
            <option value="auto">{m.settings.auto}</option>
            {locales.map(l => <option key={l} value={l} title={localeNames[l]}>{shortNames[l]}</option>)}
          </select>
        </label>
        <ThemeToggle/>
  </>;
}
