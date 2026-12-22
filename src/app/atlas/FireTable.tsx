"use client";
/** Tabel karhutla per provinsi: cari, saring pulau/status, urutkan, unduh CSV, buka rincian (pejabat, berita disaring AI, tautan profil).
 *  Angka [contoh] dari model tekanan aspek hutan; diganti data SiPongi/FIRMS oleh tim data. */
import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { ArrowDownUp, ChevronDown, Download } from "lucide-react";
import { useT } from "../ui/locale";
import { STATUS, STATUS_COLOR, pressure, provinces } from "./data";
import { series } from "./more";
import { officialsOf } from "./gov";
import { OfficialCard, RelatedNews } from "./gov-ui";
import { Sample } from "./ui";
import r from "./read.module.css";

type Row = { slug: string; name: string; island: string; hot: number; area: number; peat: number; trend: number[]; lv: number };
const ROWS: Row[] = provinces.map((p, i) => {
  const v = pressure(p.slug, "hutan"), kal = p.island === "Kalimantan" || p.island === "Sumatra" ? 3 : 1;
  const trend = series(i + 3, 12, v * kal * .6, v * .3).map(x => Math.max(0, Math.round(x)));
  const hot = Math.round(v * v * kal / 22);
  return { slug: p.slug, name: p.name, island: p.island, hot, area: Math.round(v * v * kal * 3.1), peat: Math.min(92, Math.round(kal === 3 ? v * .9 : v * .25)), trend, lv: hot > 800 ? 4 : hot > 500 ? 3 : hot > 250 ? 2 : hot > 100 ? 1 : 0 };
});
type Key = "name" | "hot" | "area" | "peat" | "lv";

function Spark({ v }: { v: number[] }) {
  const max = Math.max(...v, 1);
  return <svg className={r.spark} width="96" height="26" viewBox="0 0 96 26" aria-hidden="true">
    <polyline fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={v.map((y, i) => `${i * 8 + 2},${24 - y / max * 22}`).join(" ")}/></svg>;
}

export default function FireTable() {
  const t = useT("atlas");
  const [q, setQ] = useState(""), [isl, setIsl] = useState(""), [st, setSt] = useState(-1);
  const [sort, setSort] = useState<[Key, 1 | -1]>(["hot", -1]);
  const [open, setOpen] = useState("");
  const [all, setAll] = useState(false);
  const list = useMemo(() => ROWS.filter(x => (!q || x.name.toLowerCase().includes(q.toLowerCase())) && (!isl || x.island === isl) && (st < 0 || x.lv === st))
    .sort((a, b) => (a[sort[0]] > b[sort[0]] ? 1 : a[sort[0]] < b[sort[0]] ? -1 : 0) * sort[1]), [q, isl, st, sort]);
  const total = list.reduce((s, x) => s + x.hot, 0);
  const head = (k: Key, label: string, num?: boolean) => <th className={num ? r.num : undefined} aria-sort={sort[0] === k ? (sort[1] > 0 ? "ascending" : "descending") : "none"}>
    <button onClick={() => setSort([k, sort[0] === k ? (sort[1] > 0 ? -1 : 1) : -1])}>{label}<ArrowDownUp size={13} aria-hidden="true"/></button></th>;
  function csv() {
    const lines = [["provinsi", "pulau", "titik_panas_7h", "luas_terbakar_ha", "porsi_gambut_pct", "status", "catatan"].join(","),
      ...list.map(x => [x.name, x.island, x.hot, x.area, x.peat, STATUS[x.lv], "contoh"].map(v => `"${v}"`).join(","))];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" })); a.download = "ankara-karhutla-contoh.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return <div>
    <div className={r.tools}>
      <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t("fire.search")} aria-label={t("fire.search")}/>
      <select value={isl} onChange={e => setIsl(e.target.value)} aria-label={t("gov.island")}><option value="">{t("gov.all")}</option>{Array.from(new Set(ROWS.map(x => x.island))).map(n => <option key={n}>{n}</option>)}</select>
      <select value={st} onChange={e => setSt(Number(e.target.value))} aria-label={t("fire.status")}><option value={-1}>{t("fire.allStatus")}</option>{STATUS.map((s, i) => <option key={s} value={i}>{s}</option>)}</select>
      <button className={r.chip} onClick={csv}><Download size={15} aria-hidden="true"/>{t("fire.csv")}</button>
      <span className="muted" style={{ marginLeft: "auto", fontSize: 14 }}>{t("fire.summary", { n: list.length, hot: total.toLocaleString("id-ID") })} <Sample/></span>
    </div>
    <div className={r.tableWrap}>
      <table className={r.table}>
        <caption style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>{t("fire.caption")}</caption>
        <thead><tr>{head("name", t("fire.colProv"))}{head("hot", t("fire.colHot"), true)}{head("area", t("fire.colArea"), true)}{head("peat", t("fire.colPeat"), true)}<th style={{ padding: "12px 14px" }}>{t("fire.colTrend")}</th>{head("lv", t("fire.status"))}<th><span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>{t("fire.detail")}</span></th></tr></thead>
        <tbody>{list.slice(0, all || q || isl || st >= 0 ? list.length : 10).map(x => <Fragment key={x.slug}>
          <tr data-open={open === x.slug}>
            <td><Link prefetch={false} href={"/daerah/" + x.slug}><b>{x.name}</b></Link><br/><small className="muted">{x.island}</small></td>
            <td className={r.num}>{x.hot.toLocaleString("id-ID")}</td>
            <td className={r.num}>{x.area.toLocaleString("id-ID")}</td>
            <td className={r.num}>{x.peat}%</td>
            <td style={{ color: STATUS_COLOR[x.lv] }}><Spark v={x.trend}/></td>
            <td><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><i style={{ width: 10, height: 10, borderRadius: 3, background: STATUS_COLOR[x.lv], display: "inline-block" }}/>{STATUS[x.lv]}</span></td>
            <td><button className={r.iconBtn} aria-expanded={open === x.slug} aria-label={t("fire.detailOf", { name: x.name })} onClick={() => setOpen(open === x.slug ? "" : x.slug)}><ChevronDown size={18} style={{ transform: open === x.slug ? "rotate(180deg)" : undefined }}/></button></td>
          </tr>
          {open === x.slug && <tr className={r.detailRow}><td colSpan={7}><div className={r.detailGrid}>
            <div style={{ display: "grid", gap: 8, alignContent: "start" }}><b>{t("fire.responsible")}</b>{officialsOf(x.slug).map((o, i) => <OfficialCard key={o.id} o={o} tone={i}/>)}
              <Link prefetch={false} href={"/daerah/" + x.slug}>{t("read.regionProfile")} →</Link></div>
            <div style={{ gridColumn: "span 2", minWidth: 0 }}><RelatedNews region={x.slug} keywords={["karhutla", "kebakaran", "gambut", "asap", "titik panas", x.name]} limit={4}/></div>
          </div></td></tr>}
        </Fragment>)}</tbody>
      </table>
    </div>
    {!all && !q && !isl && st < 0 && list.length > 10 && <button className={r.chip} style={{ marginTop: 10 }} onClick={() => setAll(true)}>{t("read.more", { n: list.length - 10 })}</button>}
    <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>{t("fire.note")}</p>
  </div>;
}
