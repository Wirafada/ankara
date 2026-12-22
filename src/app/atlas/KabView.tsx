"use client";
/** Profil kabupaten/kota: kepala daerah, turunan ke kecamatan/desa (menunggu data), berita yang disaring AI. */
import Link from "next/link";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { bySlug } from "./data";
import { kabBySlug, officialsOf } from "./gov";
import { OrgTree, RelatedNews, Silhouette } from "./gov-ui";
import css from "./atlas.module.css";
import r from "./read.module.css";

export default function KabView({ prov, kab }: { prov: string; kab: string }) {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const p = bySlug(prov)!, name = kabBySlug(prov, kab)!;
  const short = name.replace(/^(Kota Administrasi|Kabupaten Administrasi|Kabupaten|Kota) /, "");
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <nav className={r.crumb} aria-label={t("crumbs")}><Link prefetch={false} href="/daerah">Indonesia</Link> › <Link prefetch={false} href={"/daerah/" + prov}>{p.name}</Link> › <b>{name}</b></nav>
    <div className={css.panel} style={{ display: "grid", gap: 10 }}>
      <span className={css.tag}>{t("gov.kabTag")}</span>
      <h1>{name}</h1>
      <p className={css.muted}>{t("gov.kabLead", { prov: p.name })}</p>
    </div>
    <section className={css.section} aria-labelledby="kepala">
      <div className={css.head}><div><span className={css.tag}>{t("gov.holdersTag")}</span><h2 id="kepala">{t("gov.kabHolders")}</h2></div></div>
      <OrgTree top={officialsOf(`${prov}/${kab}`)} rest={officialsOf(prov).slice(0, 1)}/>
    </section>
    <section className={css.section} aria-labelledby="desa">
      <div className={css.head}><div><span className={css.tag}>{t("gov.levelDown")}</span><h2 id="desa">{t("gov.villages")}</h2></div></div>
      <div className={r.treeRow} style={{ borderTop: 0, paddingTop: 0 }}>
        {[t("gov.camat"), t("gov.lurah")].map((role, i) => <div key={role} className={r.person} aria-disabled="true">
          <Silhouette size={56} tone={i + 2}/><span><small>{role}</small><b>[menunggu data resmi]</b><i>{t("gov.villageNote")}</i></span></div>)}
      </div>
    </section>
    <section className={css.section} aria-labelledby="berita-kab">
      <div className={css.head}><div><span className={css.tag}>{t("gov.newsTag")}</span><h2 id="berita-kab">{t("gov.newsRegion", { name: short })}</h2></div></div>
      <div className={css.panel}><RelatedNews region={`${prov}/${kab}`} keywords={[short, p.name]}/></div>
    </section>
  </main>;
}
