"use client";
/** Tabel titik panas per provinsi (NASA FIRMS, 7 hari): cari, saring pulau, urutkan, unduh CSV, buka rincian (pejabat, berita disaring AI, tautan profil). */
import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { ArrowDownUp, ChevronDown, Download } from "lucide-react";
import type { HotWeek } from "@/lib/titik-panas";
import { useT } from "../ui/locale";
import { provinces } from "./data";
import { officialsOf } from "./gov";
import { OfficialCard, RelatedNews } from "./gov-ui";
import r from "./read.module.css";

type Key = "name" | "hot";

/** Garis harian. Hari yang tidak terpantau memutus garis. */
function Spark({ v }: { v: (number | null)[] }) {
  const max = Math.max(...v.map(x => x ?? 0), 1), at = (y: number, i: number) => [i * 15 + 4, 23 - y / max * 19] as const;
  return <svg className={r.spark} width="98" height="26" viewBox="0 0 98 26" aria-hidden="true">
    <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      d={v.map((y, i) => y === null ? "" : `${i && v[i - 1] !== null ? "L" : "M"}${at(y, i).join(" ")}`).join("")}/>
    {v.map((y, i) => y === null ? null : <circle key={i} cx={at(y, i)[0]} cy={at(y, i)[1]} r="2.4" fill="currentColor"/>)}</svg>;
}

export default function FireTable({ week }: { week: HotWeek }) {
  const t = useT("atlas");
  const [q, setQ] = useState(""), [isl, setIsl] = useState("");
  const [sort, setSort] = useState<[Key, 1 | -1]>(["hot", -1]);
  const [open, setOpen] = useState("");
  const [all, setAll] = useState(false);
  const rows = useMemo(() => provinces.map(p => {
    const n = week.regions[p.slug] ?? week.days.map(() => 0);
    return { slug: p.slug, name: p.name, island: p.island, hot: n.reduce((x, y) => x + y, 0), days: week.days.map((d, i) => d.n === null ? null : n[i]) };
  }), [week]);
  const list = useMemo(() => rows.filter(x => (!q || x.name.toLowerCase().includes(q.toLowerCase())) && (!isl || x.island === isl))
    .sort((a, b) => (a[sort[0]] > b[sort[0]] ? 1 : a[sort[0]] < b[sort[0]] ? -1 : 0) * sort[1]), [rows, q, isl, sort]);
  const total = list.reduce((s, x) => s + x.hot, 0);
  const head = (k: Key, label: string, num?: boolean) => <th className={num ? r.num : undefined} aria-sort={sort[0] === k ? (sort[1] > 0 ? "ascending" : "descending") : "none"}>
    <button onClick={() => setSort([k, sort[0] === k ? (sort[1] > 0 ? -1 : 1) : -1])}>{label}<ArrowDownUp size={13} aria-hidden="true"/></button></th>;
  function csv() {
    const lines = [["provinsi", "pulau", "titik_panas_7_hari", ...week.days.map(d => d.date), "sumber"].join(","),
      ...list.map(x => [x.name, x.island, x.hot, ...x.days.map(n => n ?? "tidak terpantau"), "NASA FIRMS VIIRS NOAA-20"].map(v => `"${v}"`).join(","))];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" })); a.download = "ankara-titik-panas-7-hari.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return <div>
    <div className={r.tools}>
      <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t("fire.search")} aria-label={t("fire.search")}/>
      <select value={isl} onChange={e => setIsl(e.target.value)} aria-label={t("gov.island")}><option value="">{t("gov.all")}</option>{Array.from(new Set(rows.map(x => x.island))).map(n => <option key={n}>{n}</option>)}</select>
      <button className={r.chip} onClick={csv}><Download size={15} aria-hidden="true"/>{t("fire.csv")}</button>
      <span className="muted" style={{ marginLeft: "auto", fontSize: 14 }}>{t("fire.summary", { n: list.length, hot: total.toLocaleString("id-ID") })}</span>
    </div>
    <div className={r.tableWrap}>
      <table className={r.table} style={{ minWidth: 540 }}>
        <caption style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>{t("fireLive.caption")}</caption>
        <thead><tr>{head("name", t("fire.colProv"))}{head("hot", t("fire.colHot"), true)}<th style={{ padding: "12px 14px" }}>{t("fireLive.trend")}</th><th><span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>{t("fire.detail")}</span></th></tr></thead>
        <tbody>{list.slice(0, all || q || isl ? list.length : 10).map(x => <Fragment key={x.slug}>
          <tr data-open={open === x.slug}>
            <td style={{ whiteSpace: "nowrap" }}><Link prefetch={false} href={"/daerah/" + x.slug}><b>{x.name}</b></Link><br/><small className="muted">{x.island}</small></td>
            <td className={r.num}>{x.hot.toLocaleString("id-ID")}</td>
            <td style={{ color: "#EE7A3D" }}><Spark v={x.days}/></td>
            <td><button className={r.iconBtn} aria-expanded={open === x.slug} aria-label={t("fire.detailOf", { name: x.name })} onClick={() => setOpen(open === x.slug ? "" : x.slug)}><ChevronDown size={18} style={{ transform: open === x.slug ? "rotate(180deg)" : undefined }}/></button></td>
          </tr>
          {open === x.slug && <tr className={r.detailRow}><td colSpan={4}><div className={r.detailGrid}>
            <div style={{ display: "grid", gap: 8, alignContent: "start" }}><b>{t("fire.responsible")}</b>{officialsOf(x.slug).map((o, i) => <OfficialCard key={o.id} o={o} tone={i}/>)}
              <Link prefetch={false} href={"/daerah/" + x.slug}>{t("read.regionProfile")} →</Link></div>
            <div style={{ gridColumn: "span 2", minWidth: 0 }}><RelatedNews region={x.slug} keywords={["karhutla", "kebakaran", "gambut", "asap", "titik panas", x.name]} limit={4}/></div>
          </div></td></tr>}
        </Fragment>)}</tbody>
      </table>
    </div>
    {!all && !q && !isl && list.length > 10 && <button className={r.chip} style={{ marginTop: 10 }} onClick={() => setAll(true)}>{t("read.more", { n: list.length - 10 })}</button>}
    <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>{t("fireLive.tableNote")}</p>
  </div>;
}
