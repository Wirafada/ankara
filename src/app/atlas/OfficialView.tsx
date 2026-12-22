"use client";
/** Halaman profil pejabat: siluet, latar belakang, kebijakan, jenjang atasan–bawahan, berita yang disaring AI. */
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { PENDING, chainOf, childrenOf, officialById, regionHref } from "./gov";
import { OfficialCard, RelatedNews, Silhouette, Timeline } from "./gov-ui";
import css from "./atlas.module.css";
import r from "./read.module.css";

export default function OfficialView({ id }: { id: string }) {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const o = officialById(id)!;
  const up = chainOf(o), down = childrenOf(o.id);
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <nav className={r.crumb} aria-label={t("crumbs")}>{up.map(u => <span key={u.id}><Link prefetch={false} href={"/pejabat/" + u.id}>{u.role}</Link> › </span>)}<b>{o.role}</b></nav>
    <div className={r.hero}>
      <div className={css.panel} style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 20, alignItems: "center" }}>
        <Silhouette size={132}/>
        <div style={{ display: "grid", gap: 6 }}>
          <span className={css.tag}>{o.role}</span>
          <h1>{o.name ?? PENDING}</h1>
          <p className={css.muted}>{t("gov.period", { period: o.period })} · <Link prefetch={false} href={regionHref(o)}>{o.regionName}</Link></p>
          <p className={r.note}>{t("gov.photoNote")}</p>
        </div>
      </div>
      <div className={css.panel} style={{ display: "grid", gap: 10, alignContent: "start" }}>
        <span className={css.tag}>{t("gov.background")}</span>
        <p>{o.background ?? t("gov.bgPending")}</p>
        {o.sources.length > 0 && <><span className={css.tag} style={{ marginTop: 8 }}>{t("gov.sources")}</span>
          <ul className={r.srcs}>{o.sources.map(s => <li key={s.u}><a href={s.u} target="_blank" rel="noopener noreferrer">{s.t} <ArrowUpRight size={13} aria-hidden="true"/></a></li>)}</ul></>}
      </div>
    </div>

    <section className={css.section} aria-labelledby="kebijakan">
      <div className={css.head}><div><span className={css.tag}>{t("gov.policyTag")}</span><h2 id="kebijakan">{t("gov.policies")}</h2>
        <p className={css.muted}>{t("gov.policyLead")}</p></div></div>
      {o.policies.length ? <ul className={r.policies}>{o.policies.map(p => <li key={p.title}><b>{p.title}</b>{p.year && <small> · {p.year}</small>}{p.note && <p>{p.note}</p>}
        {p.src && <a href={p.src.u} target="_blank" rel="noopener noreferrer">{p.src.t} ↗</a>}</li>)}</ul>
        : <ul className={r.policies}>{[1, 2, 3].map(i => <li key={i} className={css.muted}>{t("gov.policySlot", { n: i })}</li>)}</ul>}
    </section>

    <section className={css.section} aria-labelledby="riwayat">
      <div className={css.head}><div><span className={css.tag}>{t("gov.historyTag")}</span><h2 id="riwayat">{t("gov.history", { role: o.role.replace(/ (Republik Indonesia|Kalimantan Tengah|Jawa Barat|DKI Jakarta)$/, "") })}</h2></div></div>
      {o.history?.length ? <div className={css.panel}><Timeline items={o.history.some(h => h.name === o.name) ? o.history : [...o.history, { name: o.name ?? PENDING, period: o.period }]} current={o.name}/></div>
        : <p className={r.note}>{t("gov.historyPending")}</p>}
    </section>

    {(up.length > 0 || down.length > 0) && <section className={css.section} aria-labelledby="jenjang">
      <div className={css.head}><div><span className={css.tag}>{t("gov.chainTag")}</span><h2 id="jenjang">{t("gov.chain")}</h2></div></div>
      {up.length > 0 && <><h3 style={{ marginBottom: 8 }}>{t("gov.above")}</h3><div className={r.treeRow} style={{ borderTop: 0, paddingTop: 0 }}>{up.map((u, i) => <OfficialCard key={u.id} o={u} tone={i}/>)}</div></>}
      {down.length > 0 && <><h3 style={{ margin: "18px 0 8px" }}>{t("gov.below", { n: down.length })}</h3><div className={r.treeRow} style={{ borderTop: 0, paddingTop: 0 }}>{down.slice(0, 40).map((u, i) => <OfficialCard key={u.id} o={u} tone={i + 1}/>)}</div></>}
    </section>}

    <section className={css.section} aria-labelledby="berita-pejabat">
      <div className={css.head}><div><span className={css.tag}>{t("gov.newsTag")}</span><h2 id="berita-pejabat">{t("gov.newsOfficial")}</h2></div></div>
      <div className={css.panel}><RelatedNews region={o.region} keywords={[...(o.name ? [o.name] : []), ...o.keywords]}/></div>
    </section>
  </main>;
}
