/** Grafik SVG ringan (tanpa pustaka) untuk tulisan: batang, garis, lingkaran. Satu sumbu, label teks, tabel data tersembunyi untuk pembaca layar. */
import type { ChartKind } from "@/lib/tulisan/schema";

export type ChartData = { kind: ChartKind; title: string; unit: string; source: string; labels: string[]; values: number[] };
const PAL = ["#2F7FB5", "#D0812B", "#3E9A63", "#B54D6A", "#7A5CB0", "#4A9DA0", "#A08A2A", "#6B7280"];
const fmt = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });

export function ChartSvg({ d }: { d: ChartData }) {
  const W = 640, H = 300, P = { l: 48, r: 16, t: 16, b: 48 };
  const max = Math.max(0, ...d.values), min = Math.min(0, ...d.values), span = max - min || 1;
  const y = (v: number) => P.t + (H - P.t - P.b) * (1 - (v - min) / span);
  const step = (W - P.l - P.r) / Math.max(1, d.labels.length);
  const ticks = [0, .25, .5, .75, 1].map(f => min + span * f);
  let body: React.ReactNode;
  if (d.kind === "pie") {
    const total = d.values.reduce((s, v) => s + Math.max(0, v), 0) || 1;
    const starts = d.values.map((_, i) => -Math.PI / 2 + d.values.slice(0, i).reduce((s, v) => s + Math.max(0, v), 0) / total * Math.PI * 2);
    body = <g transform="translate(170 150)">{d.values.map((v, i) => {
      const a0 = starts[i], da = Math.max(0, v) / total * Math.PI * 2, a1 = a0 + da;
      const x1 = Math.cos(a0) * 120, y1 = Math.sin(a0) * 120, x2 = Math.cos(a1) * 120, y2 = Math.sin(a1) * 120;
      return <path key={i} d={da >= Math.PI * 2 - 1e-6 ? "M0 -120 A120 120 0 1 1 -0.01 -120Z" : `M0 0 L${x1} ${y1} A120 120 0 ${da > Math.PI ? 1 : 0} 1 ${x2} ${y2}Z`} fill={PAL[i % 8]} stroke="var(--surface,#fff)" strokeWidth="2"><title>{`${d.labels[i]}: ${fmt(v)} ${d.unit}`}</title></path>;
    })}</g>;
    body = <>{body}<g>{d.labels.map((l, i) => <g key={i} transform={`translate(330 ${40 + i * 26})`}><rect width="14" height="14" rx="3" fill={PAL[i % 8]}/><text x="22" y="12" fontSize="14" fill="currentColor">{l} · {fmt(d.values[i])} {d.unit} ({Math.round(Math.max(0, d.values[i]) / total * 100)}%)</text></g>)}</g></>;
  } else {
    body = <>
      {ticks.map((t, i) => <g key={i}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="currentColor" opacity=".12"/><text x={P.l - 8} y={y(t) + 4} fontSize="12" textAnchor="end" fill="currentColor" opacity=".7">{fmt(t)}</text></g>)}
      {d.kind === "bar" ? d.values.map((v, i) => { const x = P.l + i * step + step * .18, w = step * .64; return <rect key={i} x={x} y={Math.min(y(v), y(0))} width={w} height={Math.max(1, Math.abs(y(v) - y(0)))} rx="4" fill={PAL[0]}><title>{`${d.labels[i]}: ${fmt(v)} ${d.unit}`}</title></rect>; })
        : <><polyline fill="none" stroke={PAL[0]} strokeWidth="2.5" strokeLinejoin="round" points={d.values.map((v, i) => `${P.l + i * step + step / 2},${y(v)}`).join(" ")}/>
          {d.values.map((v, i) => <circle key={i} cx={P.l + i * step + step / 2} cy={y(v)} r="5" fill={PAL[0]} stroke="var(--surface,#fff)" strokeWidth="2"><title>{`${d.labels[i]}: ${fmt(v)} ${d.unit}`}</title></circle>)}</>}
      {d.labels.map((l, i) => <text key={i} x={P.l + i * step + step / 2} y={H - P.b + 20} fontSize="12" textAnchor="middle" fill="currentColor">{l.length > 12 ? l.slice(0, 11) + "…" : l}</text>)}
      {d.unit && <text x={P.l} y={P.t - 4} fontSize="12" fill="currentColor" opacity=".7">{d.unit}</text>}
    </>;
  }
  return <figure className="ank-chart">
    {d.title && <figcaption><b>{d.title}</b></figcaption>}
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={d.title || "Grafik"} style={{ width: "100%", height: "auto", display: "block" }}>{body}</svg>
    <table className="ank-sr"><caption>{d.title}</caption><tbody>{d.labels.map((l, i) => <tr key={i}><th scope="row">{l}</th><td>{fmt(d.values[i])} {d.unit}</td></tr>)}</tbody></table>
    {d.source && <small>Sumber: {d.source}</small>}
  </figure>;
}
