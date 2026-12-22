"use client";
/** Komponen pemangku kebijakan: siluet, kartu pejabat, bagan jenjang, dan berita yang disaring AI. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useT } from "../ui/locale";
import { GRADE_COLOR, type Grade } from "./data";
import { PENDING, type Official } from "./gov";
import css from "./read.module.css";

/** Siluet umum (kepala + bahu) sampai foto resmi tersedia. */
export function Silhouette({ size = 72, tone = 0 }: { size?: number; tone?: number }) {
  const bg = ["#2B3A55", "#3E5A4F", "#5A4632", "#3F3A5C"][tone % 4];
  return <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" className={css.sil}>
    <rect width="80" height="80" rx="40" fill={bg}/>
    <circle cx="40" cy="31" r="14" fill="#E8E2D6" opacity=".9"/>
    <path d="M14 76c2-17 13-26 26-26s24 9 26 26" fill="#E8E2D6" opacity=".9"/>
  </svg>;
}

export function OfficialCard({ o, tone = 0, big }: { o: Official; tone?: number; big?: boolean }) {
  const t = useT("atlas");
  return <Link prefetch={false} href={"/pejabat/" + o.id} className={`${css.person} ${big ? css.personBig : ""}`}>
    <Silhouette size={big ? 88 : 60} tone={tone}/>
    <span>
      <small>{o.role}</small>
      <b>{o.name ?? PENDING}</b>
      <i>{t("gov.period", { period: o.period })}{!o.name && " · " + t("gov.needData")}</i>
    </span>
  </Link>;
}

/** Bagan jenjang: atasan di atas, bawahan di bawah. */
export function OrgTree({ top, rest }: { top: Official[]; rest: Official[] }) {
  return <div className={css.tree}>
    <div className={css.treeTop}>{top.map((o, i) => <OfficialCard key={o.id} o={o} tone={i} big/>)}</div>
    {rest.length > 0 && <div className={css.treeRow}>{rest.map((o, i) => <OfficialCard key={o.id} o={o} tone={i + 1}/>)}</div>}
  </div>;
}

type Hit = { id: string; title: string; url: string; host: string; label: Grade; aspect: string; why: string };
/** Berita terkait: server menyaring kandidat dengan Gemini (bila ada), jatuh ke pencocokan kata kunci. */
export function RelatedNews({ region, keywords, limit = 6 }: { region: string; keywords: string[]; limit?: number }) {
  const t = useT("atlas");
  const [data, set] = useState<{ engine: string; hits: Hit[] } | null>();
  const key = region + "|" + keywords.join(",");
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/saring", { method: "POST", signal: ctrl.signal, headers: { "content-type": "application/json" },
      body: JSON.stringify({ region, keywords: keywords.slice(0, 40), limit }) })
      .then(r => r.ok ? r.json() : Promise.reject()).then(set).catch(() => { if (!ctrl.signal.aborted) set(null); });
    return () => ctrl.abort();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={css.related}>
    <div className={css.relHead}><Sparkles size={16} aria-hidden="true"/>
      <span>{data === undefined ? t("gov.filtering") : data?.engine === "ai" ? t("gov.byAi") : t("gov.byKeyword")}</span></div>
    {data === null && <p className="muted">{t("gov.newsError")}</p>}
    {data && !data.hits.length && <p className="muted">{t("gov.noNews")}</p>}
    <ul>{data?.hits.map(h => <li key={h.id}>
      <span className={css.grade} style={{ background: GRADE_COLOR[h.label] }} title={t("gov.label", { label: h.label })}>{h.label}</span>
      <span><Link prefetch={false} href={"/baca/" + h.id}>{h.title}</Link><small>{h.host} · {h.why}</small></span>
      <a href={h.url} target="_blank" rel="noopener noreferrer" aria-label={t("read.atSource") + ": " + h.title}><ArrowUpRight size={16}/></a>
    </li>)}</ul>
  </div>;
}

/** Garis waktu pemegang jabatan dari masa ke masa; yang terakhir ditandai "menjabat". */
export function Timeline({ items, current }: { items: import("./gov").Past[]; current?: string | null }) {
  const t = useT("atlas");
  return <ol className={css.timeline}>{items.map((h, i) => <li key={h.name + h.period} data-now={h.name === current || undefined}>
    <Silhouette size={44} tone={i}/>
    <span><small>{h.period}{h.note ? " · " + h.note : ""}</small><b>{h.name}{h.name === current && <em>{t("gov.now")}</em>}</b>{h.ref && <i>{t("gov.vpOf", { names: h.ref })}</i>}</span>
  </li>)}</ol>;
}
