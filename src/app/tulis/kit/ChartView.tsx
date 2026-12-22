"use client";
/** Tampilan simpul grafik di editor: pratinjau + panel isi data (label/nilai), jenis, judul, satuan, sumber. */
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { useState } from "react";
import { CHART_KINDS } from "@/lib/tulisan/schema";
import { ChartSvg, type ChartData } from "./ChartSvg";
import k from "./kit.module.css";

const KIND_LABEL: Record<string, string> = { bar: "Batang", line: "Garis", pie: "Lingkaran" };
export default function ChartView({ node, updateAttributes, editor, selected, deleteNode }: NodeViewProps) {
  const d = node.attrs as ChartData;
  const [open, setOpen] = useState(false);
  const rows = d.labels.map((l, i) => ({ l, v: d.values[i] }));
  const setRows = (r: { l: string; v: number }[]) => updateAttributes({ labels: r.map(x => x.l), values: r.map(x => Number.isFinite(x.v) ? x.v : 0) });
  return <NodeViewWrapper className={`${k.chartNode} ${selected ? k.sel : ""}`} data-drag-handle="">
    <ChartSvg d={d}/>
    {editor.isEditable && <div className={k.chartBar} contentEditable={false}>
      <button type="button" onClick={() => setOpen(!open)}>{open ? "Tutup data" : "Ubah data grafik"}</button>
      <button type="button" onClick={deleteNode}>Hapus grafik</button>
    </div>}
    {editor.isEditable && open && <div className={k.chartForm} contentEditable={false}>
      <label>Judul<input value={d.title} maxLength={120} onChange={e => updateAttributes({ title: e.target.value })}/></label>
      <label>Jenis<select value={d.kind} onChange={e => updateAttributes({ kind: e.target.value })}>{CHART_KINDS.map(x => <option key={x} value={x}>{KIND_LABEL[x]}</option>)}</select></label>
      <label>Satuan<input value={d.unit} maxLength={24} placeholder="ha, %, ton…" onChange={e => updateAttributes({ unit: e.target.value })}/></label>
      <label>Sumber<input value={d.source} maxLength={160} placeholder="BPS 2025, SiPongi KLHK…" onChange={e => updateAttributes({ source: e.target.value })}/></label>
      <table><thead><tr><th>Label</th><th>Nilai</th><th/></tr></thead><tbody>
        {rows.map((r, i) => <tr key={i}>
          <td><input aria-label={`Label baris ${i + 1}`} value={r.l} maxLength={40} onChange={e => setRows(rows.map((x, j) => j === i ? { ...x, l: e.target.value } : x))}/></td>
          <td><input aria-label={`Nilai baris ${i + 1}`} type="number" step="any" value={r.v} onChange={e => setRows(rows.map((x, j) => j === i ? { ...x, v: parseFloat(e.target.value) } : x))}/></td>
          <td><button type="button" aria-label={`Hapus baris ${i + 1}`} disabled={rows.length <= 1} onClick={() => setRows(rows.filter((_, j) => j !== i))}>×</button></td>
        </tr>)}
      </tbody></table>
      <button type="button" disabled={rows.length >= 24} onClick={() => setRows([...rows, { l: `Data ${rows.length + 1}`, v: 0 }])}>+ Tambah baris</button>
      <small>Tempel dari spreadsheet: pilih tabel di tulisan lalu pakai menu Tabel › Buat grafik dari tabel.</small>
    </div>}
  </NodeViewWrapper>;
}
