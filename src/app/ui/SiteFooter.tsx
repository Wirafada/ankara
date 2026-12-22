"use client";
/** Kaki halaman semua halaman (desain "01 Aplikasi", bagian bawah): Kata mereka, Tersedia di, Ikuti ANKARA. Isi dikelola admin di /admin/konten. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Quote } from "lucide-react";
import { useSite } from "./site";
import { useT } from "./locale";
import { ANKARA_AKSARA } from "./aksara";
import { SOCIAL_ICON } from "../atlas/more2";
import css from "./footer.module.css";

const Icon = ({ name }: { name?: string | null }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path d={SOCIAL_ICON[name ?? ""] ?? SOCIAL_ICON.web}/></svg>;

export default function SiteFooter() {
  const t = useT("atlas");
  const path = usePathname() ?? "/";
  const { items } = useSite();
  if (path.startsWith("/auth") || path.startsWith("/admin")) return null;
  const quotes = items.filter(i => i.kind === "testimonial");
  const plat = items.filter(i => i.kind === "platform");
  const soc = items.filter(i => i.kind === "social");
  return <footer className={css.foot}>
    {quotes.length > 0 && <section className={css.quotes} aria-label={t("foot.quotes")}>
      <span className={css.tag}>{t("foot.quotes")}</span>
      <div className={css.row}>{quotes.map((q, i) => <figure key={q.id ?? i} className={css.quote}>
        <Quote aria-hidden="true" size={22}/><blockquote>{q.subtitle}</blockquote><figcaption>{q.title}</figcaption></figure>)}</div>
    </section>}
    <div className={css.cols}>
      <div className={css.brand}><Link prefetch={false} href="/" className={css.logo} aria-label="ANKARA · Beranda"><span className={css.mark} aria-hidden="true"/><span className={css.word}>ANKARA<i>_</i></span><span lang="jv" className={`aksara ${css.jv}`}>{ANKARA_AKSARA}</span></Link>
        <span>{t("foot.about")}</span><small>© 2026 Tim Money Lovers · Tech League 2026</small></div>
      <div><b>{t("foot.available")}</b>
        <ul className={css.list}>{plat.map((p, i) => <li key={p.id ?? i}>
          {p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer"><Icon name={p.icon}/><span><b>{p.title}</b><small>{p.subtitle}</small></span></a>
            : <span><Icon name={p.icon}/><span><b>{p.title}</b><small>{p.subtitle}</small></span></span>}</li>)}</ul></div>
      <div><b>{t("foot.follow")}</b>
        <ul className={css.social}>{soc.map((s, i) => <li key={s.id ?? i}>{s.url
          ? <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.title} · ${s.subtitle ?? ""}`} title={`${s.title} · ${s.subtitle ?? ""}`}><Icon name={s.icon}/></a>
          : <span role="img" aria-label={`${s.title} · ${s.subtitle ?? ""}`} title={`${s.title} · ${s.subtitle ?? ""}`} className={css.soon}><Icon name={s.icon}/></span>}</li>)}</ul>
        <small>@ankara.nusantara · {t("foot.soon")}</small>
        <nav aria-label={t("foot.links")} className={css.links}>
          <Link prefetch={false} href="/transparansi#cara">{t("foot.method")}</Link>
          <Link prefetch={false} href="/pustaka">{t("nav.refs")}</Link>
          <Link prefetch={false} href="/sekitar#lapor">{t("foot.correct")}</Link>
        </nav></div>
    </div>
  </footer>;
}
