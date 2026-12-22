"use client";
/** Bilah alat Ruang tulis: gaya blok, format huruf, warna & stabilo, ubah huruf besar/kecil, perataan, daftar,
 *  tautan, gambar, tabel, rumus LaTeX, grafik, kotak info. Semua tombol memakai perintah Tiptap yang sama
 *  dengan dokumen tersimpan, jadi yang terlihat saat menulis = yang tampil saat terbit. */
import { useEditorState, type Editor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import katex from "katex";
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, BarChart3, Bold, CaseSensitive, Code, Eraser, Highlighter, ImagePlus, Indent,
  Info, Italic, Link2, List, ListChecks, ListOrdered, Minus, Outdent, Palette, Quote, Redo2, Sigma, Strikethrough, Table2, Underline, Undo2,
} from "lucide-react";
import { COLORS, HIGHLIGHTS, allowedHref } from "@/lib/tulisan/schema";
import k from "./kit.module.css";

type Tool = { ed: Editor };
export type MathTarget = { pos: number; block: boolean; latex: string } | null;

/* ---------- Ubah huruf besar/kecil tanpa menghapus format ---------- */
export function transformCase(ed: Editor, mode: "upper" | "lower" | "title" | "sentence") {
  const { from, to, empty } = ed.state.selection;
  if (empty) return;
  const tr = ed.state.tr;
  let first = true;
  ed.state.doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isText || !node.text) return;
    const s = Math.max(from, pos), e = Math.min(to, pos + node.text.length);
    const part = node.text.slice(s - pos, e - pos);
    let out = part;
    if (mode === "upper") out = part.toLocaleUpperCase("id");
    else if (mode === "lower") out = part.toLocaleLowerCase("id");
    else if (mode === "title") out = part.toLocaleLowerCase("id").replace(/(^|[\s(“"'-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase("id"));
    else { out = part.toLocaleLowerCase("id"); if (first) out = out.replace(/\p{L}/u, c => c.toLocaleUpperCase("id")); out = out.replace(/([.!?]\s+)(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase("id")); }
    first = false;
    if (out.length === part.length && out !== part) tr.replaceWith(s, e, ed.state.schema.text(out, node.marks));
  });
  if (tr.docChanged) ed.view.dispatch(tr);
}

/* ---------- Tabel → grafik ---------- */
const num = (s: string) => { const t = s.trim().replace(/\s|%|Rp/gi, ""); const v = /,\d+$/.test(t) ? parseFloat(t.replace(/\./g, "").replace(",", ".")) : parseFloat(t.replace(/,/g, "")); return Number.isFinite(v) ? v : NaN; };
export function chartFromTable(ed: Editor) {
  const $f = ed.state.selection.$from;
  for (let d = $f.depth; d > 0; d--) {
    const node = $f.node(d);
    if (node.type.name !== "table") continue;
    const rows: string[][] = [];
    node.forEach(r => { const cells: string[] = []; r.forEach(c => cells.push(c.textContent)); rows.push(cells); });
    const head = rows[0] ?? [];
    const body = rows.filter((r, i) => !(i === 0 && Number.isNaN(num(r[1] ?? ""))));
    const pairs = body.map(r => [r[0] ?? "", num(r[1] ?? "")] as const).filter(([, v]) => !Number.isNaN(v)).slice(0, 24);
    if (!pairs.length) return false;
    const end = $f.after(d);
    ed.chain().focus().insertContentAt(end, { type: "chart", attrs: { kind: "bar", title: head[1] ? `${head[1]} menurut ${head[0] || "kategori"}` : "Grafik dari tabel", unit: "", source: "", labels: pairs.map(p => p[0].slice(0, 40)), values: pairs.map(p => p[1]) } }).run();
    return true;
  }
  return false;
}

/* ---------- Popover sederhana ---------- */
function Pop({ label, icon, children, active }: { label: string; icon: React.ReactNode; active?: boolean; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  return <div className={k.pop} ref={ref}>
    <button type="button" className={k.tb} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} aria-pressed={active || undefined} onMouseDown={e => e.preventDefault()} onClick={() => setOpen(!open)}>{icon}</button>
    {open && <div className={k.menu} role="menu" onMouseDown={e => e.preventDefault()}>{children(() => setOpen(false))}</div>}
  </div>;
}

function B({ label, on, active, disabled, children, kbd }: { label: string; on: () => void; active?: boolean; disabled?: boolean; children: React.ReactNode; kbd?: string }) {
  return <button type="button" className={k.tb} aria-label={label} title={kbd ? `${label} (${kbd})` : label} aria-pressed={active} disabled={disabled} onMouseDown={e => e.preventDefault()} onClick={on}>{children}</button>;
}

export function Toolbar({ ed, onLink, onImage, onMath }: Tool & { onLink: () => void; onImage: () => void; onMath: (t: MathTarget) => void }) {
  const s = useEditorState({ editor: ed, selector: ({ editor: e }) => ({
    bold: e.isActive("bold"), italic: e.isActive("italic"), underline: e.isActive("underline"), strike: e.isActive("strike"), code: e.isActive("code"),
    mark: e.isActive("highlight"), link: e.isActive("link"), bullet: e.isActive("bulletList"), ordered: e.isActive("orderedList"), task: e.isActive("taskList"),
    quote: e.isActive("blockquote"), table: e.isActive("table"), callout: e.isActive("callout"),
    block: e.isActive("heading", { level: 1 }) ? "h1" : e.isActive("heading", { level: 2 }) ? "h2" : e.isActive("heading", { level: 3 }) ? "h3" : e.isActive("codeBlock") ? "code" : "p",
    align: (["left", "center", "right", "justify"] as const).find(a => e.isActive({ textAlign: a })) ?? "left",
    undo: e.can().undo(), redo: e.can().redo(), inList: e.isActive("listItem") || e.isActive("taskItem"),
  }) });
  const c = () => ed.chain().focus();
  return <div className={k.toolbar} role="toolbar" aria-label="Format tulisan">
    <B label="Urungkan" kbd="Ctrl+Z" on={() => c().undo().run()} disabled={!s.undo}><Undo2 size={17}/></B>
    <B label="Ulangi" kbd="Ctrl+Y" on={() => c().redo().run()} disabled={!s.redo}><Redo2 size={17}/></B>
    <span className={k.sep}/>
    <select className={k.select} aria-label="Gaya paragraf" value={s.block} onChange={e => {
      const v = e.target.value;
      if (v === "p") c().setParagraph().run(); else if (v === "code") c().toggleCodeBlock().run();
      else c().toggleHeading({ level: Number(v[1]) as 1 | 2 | 3 }).run();
    }}>
      <option value="p">Paragraf</option><option value="h1">Judul 1</option><option value="h2">Judul 2</option><option value="h3">Judul 3</option><option value="code">Blok kode</option>
    </select>
    <span className={k.sep}/>
    <B label="Tebal" kbd="Ctrl+B" active={s.bold} on={() => c().toggleBold().run()}><Bold size={17}/></B>
    <B label="Miring" kbd="Ctrl+I" active={s.italic} on={() => c().toggleItalic().run()}><Italic size={17}/></B>
    <B label="Garis bawah" kbd="Ctrl+U" active={s.underline} on={() => c().toggleUnderline().run()}><Underline size={17}/></B>
    <B label="Coret" kbd="Ctrl+Shift+S" active={s.strike} on={() => c().toggleStrike().run()}><Strikethrough size={17}/></B>
    <B label="Kode sebaris" kbd="Ctrl+E" active={s.code} on={() => c().toggleCode().run()}><Code size={17}/></B>
    <Pop label="Stabilo (highlight)" active={s.mark} icon={<Highlighter size={17}/>}>{close => <>
      <div className={k.swatches}>{HIGHLIGHTS.map(h => <button key={h} type="button" className={k.swatch} style={{ background: h }} aria-label={`Stabilo ${h}`} onClick={() => { c().toggleHighlight({ color: h }).run(); close(); }}/>)}</div>
      <button type="button" onClick={() => { c().unsetHighlight().run(); close(); }}>Hapus stabilo</button></>}</Pop>
    <Pop label="Warna huruf" icon={<Palette size={17}/>}>{close => <>
      <div className={k.swatches}>{COLORS.map(h => <button key={h} type="button" className={k.swatch} style={{ background: h }} aria-label={`Warna ${h}`} onClick={() => { c().setColor(h).run(); close(); }}/>)}</div>
      <button type="button" onClick={() => { c().unsetColor().run(); close(); }}>Warna bawaan</button></>}</Pop>
    <Pop label="Huruf besar/kecil" icon={<CaseSensitive size={18}/>}>{close => <>
      {([["upper", "SEMUA KAPITAL"], ["lower", "semua kecil"], ["title", "Kapital Tiap Kata"], ["sentence", "Kapital awal kalimat"]] as const).map(([m, l]) =>
        <button key={m} type="button" onClick={() => { transformCase(ed, m); close(); }}>{l}</button>)}
      <button type="button" disabled>Pilih teks dulu, lalu klik salah satu</button></>}</Pop>
    <span className={k.sep}/>
    {([["left", AlignLeft, "Rata kiri"], ["center", AlignCenter, "Rata tengah"], ["right", AlignRight, "Rata kanan"], ["justify", AlignJustify, "Rata kiri-kanan"]] as const).map(([a, I, l]) =>
      <B key={a} label={l} active={s.align === a} on={() => c().setTextAlign(a).run()}><I size={17}/></B>)}
    <span className={k.sep}/>
    <B label="Daftar berpoin" active={s.bullet} on={() => c().toggleBulletList().run()}><List size={17}/></B>
    <B label="Daftar bernomor" active={s.ordered} on={() => c().toggleOrderedList().run()}><ListOrdered size={17}/></B>
    <B label="Daftar centang (to-do)" active={s.task} on={() => c().toggleTaskList().run()}><ListChecks size={17}/></B>
    <B label="Masuk ke dalam (indent)" disabled={!s.inList} on={() => { if (!c().sinkListItem("listItem").run()) c().sinkListItem("taskItem").run(); }}><Indent size={17}/></B>
    <B label="Keluar (outdent)" disabled={!s.inList} on={() => { if (!c().liftListItem("listItem").run()) c().liftListItem("taskItem").run(); }}><Outdent size={17}/></B>
    <B label="Kutipan" active={s.quote} on={() => c().toggleBlockquote().run()}><Quote size={17}/></B>
    <span className={k.sep}/>
    <B label="Tautan" kbd="Ctrl+K" active={s.link} on={onLink}><Link2 size={17}/></B>
    <B label="Gambar di dalam tulisan" on={onImage}><ImagePlus size={17}/></B>
    <Pop label="Tabel" active={s.table} icon={<Table2 size={17}/>}>{close => <>
      <button type="button" onClick={() => { c().insertTable({ rows: 4, cols: 3, withHeaderRow: true }).run(); close(); }}>Sisipkan tabel 3 × 4</button>
      <button type="button" disabled={!s.table} onClick={() => { c().addRowAfter().run(); close(); }}>Tambah baris di bawah</button>
      <button type="button" disabled={!s.table} onClick={() => { c().addColumnAfter().run(); close(); }}>Tambah kolom di kanan</button>
      <button type="button" disabled={!s.table} onClick={() => { c().deleteRow().run(); close(); }}>Hapus baris</button>
      <button type="button" disabled={!s.table} onClick={() => { c().deleteColumn().run(); close(); }}>Hapus kolom</button>
      <button type="button" disabled={!s.table} onClick={() => { c().toggleHeaderRow().run(); close(); }}>Baris judul on/off</button>
      <button type="button" disabled={!s.table} onClick={() => { chartFromTable(ed); close(); }}>📊 Buat grafik dari tabel <small>kolom 1 label, kolom 2 angka</small></button>
      <button type="button" disabled={!s.table} onClick={() => { c().deleteTable().run(); close(); }}>Hapus tabel</button></>}</Pop>
    <B label="Rumus (LaTeX)" on={() => onMath(null)}><Sigma size={17}/></B>
    <Pop label="Grafik" icon={<BarChart3 size={17}/>}>{close => <>
      {([["bar", "Grafik batang"], ["line", "Grafik garis"], ["pie", "Diagram lingkaran"]] as const).map(([kind, l]) =>
        <button key={kind} type="button" onClick={() => { c().insertContent({ type: "chart", attrs: { kind, title: "", unit: "", source: "", labels: ["2022", "2023", "2024"], values: [10, 14, 9] } }).run(); close(); }}>{l}</button>)}
      <button type="button" disabled={!s.table} onClick={() => { chartFromTable(ed); close(); }}>Dari tabel yang dipilih</button></>}</Pop>
    <Pop label="Kotak info" active={s.callout} icon={<Info size={17}/>}>{close => <>
      {([["info", "ℹ️ Info"], ["catatan", "📝 Catatan"], ["peringatan", "⚠️ Peringatan"]] as const).map(([tone, l]) =>
        <button key={tone} type="button" onClick={() => { if (s.callout) c().lift("callout").run(); else c().wrapIn("callout", { tone }).run(); close(); }}>{s.callout ? "Lepas kotak info" : l}</button>)}</>}</Pop>
    <B label="Garis pemisah" on={() => c().setHorizontalRule().run()}><Minus size={17}/></B>
    <B label="Hapus format" on={() => c().unsetAllMarks().clearNodes().run()}><Eraser size={17}/></B>
  </div>;
}

/* ---------- Dialog tautan ---------- */
const INTERNAL = [["/daerah", "Profil daerah"], ["/baca", "Ruang baca"], ["/isu/karhutla", "Isu karhutla"], ["/data", "Panel data"], ["/transparansi", "Transparansi"]];
export function LinkDialog({ ed, open, close }: Tool & { open: boolean; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [href, setHref] = useState(""), [err, setErr] = useState("");
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) { setHref(ed.getAttributes("link").href ?? ""); setErr(""); d.showModal(); }
    if (!open && d.open) d.close();
  }, [open, ed]);
  function apply() {
    let v = href.trim();
    if (v && !/^(\/|https?:|mailto:)/i.test(v)) v = "https://" + v;
    if (!v) { ed.chain().focus().extendMarkRange("link").unsetLink().run(); close(); return; }
    if (!allowedHref(v)) { setErr("Tautan harus https://, http://, mailto:, atau halaman ANKARA yang diawali /"); return; }
    if (ed.state.selection.empty && !ed.isActive("link")) ed.chain().focus().insertContent({ type: "text", text: v, marks: [{ type: "link", attrs: { href: v } }] }).run();
    else ed.chain().focus().extendMarkRange("link").setLink({ href: v }).run();
    close();
  }
  return <dialog ref={ref} className={k.dlg} onClose={close} aria-labelledby="dlg-link">
    <h3 id="dlg-link">Tautan</h3>
    <div className={k.dlgGrid}>
      <label className={k.field}>Alamat<input autoFocus value={href} onChange={e => { setHref(e.target.value); setErr(""); }} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} placeholder="https://… atau /daerah/jawa-barat" aria-invalid={!!err}/></label>
      {err && <p className={k.warn} role="alert">{err}</p>}
      <div className={k.tpl}><small className={k.status}>Tautan ke halaman ANKARA:</small>{INTERNAL.map(([u, l]) => <button key={u} type="button" onClick={() => setHref(u)}>{l}</button>)}</div>
      <div className={k.dlgRow}>
        {ed.isActive("link") && <button type="button" className={`${k.btn} ${k.ghost}`} onClick={() => { ed.chain().focus().extendMarkRange("link").unsetLink().run(); close(); }}>Hapus tautan</button>}
        <button type="button" className={`${k.btn} ${k.ghost}`} onClick={close}>Batal</button>
        <button type="button" className={k.btn} onClick={apply}>Pasang</button>
      </div>
    </div>
  </dialog>;
}

/* ---------- Dialog rumus LaTeX ---------- */
const TEMPLATES: [string, string][] = [
  ["Pecahan", "\\frac{a}{b}"], ["Pangkat", "x^{2}"], ["Akar", "\\sqrt{x}"], ["Indeks bawah", "x_{i}"], ["Jumlah Σ", "\\sum_{i=1}^{n} x_i"],
  ["Rata-rata", "\\bar{x} = \\frac{1}{n}\\sum_{i=1}^{n} x_i"], ["Perubahan %", "\\Delta\\% = \\frac{x_{t}-x_{t-1}}{x_{t-1}} \\times 100\\%"],
  ["Indeks ANKARA", "I = \\sum_{k=1}^{6} w_k \\, s_k, \\quad \\sum w_k = 1"], ["Simpangan baku", "\\sigma = \\sqrt{\\frac{1}{n}\\sum (x_i-\\bar{x})^2}"],
  ["Pertumbuhan majemuk", "\\text{CAGR} = \\left(\\frac{x_{akhir}}{x_{awal}}\\right)^{1/n} - 1"], ["Kurang lebih", "\\pm"], ["Kira-kira", "\\approx"], ["Kali", "\\times"],
];
export function MathDialog({ ed, target, close }: Tool & { target: MathTarget | undefined; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [latex, setLatex] = useState(""), [block, setBlock] = useState(false);
  const open = target !== undefined;
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (open && !d.open) {
      const sel = ed.state.selection.empty ? "" : ed.state.doc.textBetween(ed.state.selection.from, ed.state.selection.to, " ");
      setLatex(target?.latex ?? sel); setBlock(target?.block ?? false); d.showModal();
    }
    if (!open && d.open) d.close();
  }, [open, target, ed]);
  let html = "", bad = false;
  try { html = katex.renderToString(latex || "\\;", { throwOnError: true, displayMode: block }); } catch { bad = true; try { html = katex.renderToString(latex, { throwOnError: false, displayMode: block }); } catch { html = ""; } }
  function apply() {
    if (!latex.trim()) return;
    const ch = ed.chain().focus();
    if (target) {
      if (target.block) ch.command(({ tr }) => { tr.setNodeMarkup(target.pos, undefined, { latex }); return true; }).run();
      else ch.updateInlineMath({ latex, pos: target.pos }).run();
    } else if (block) ch.deleteSelection().insertBlockMath({ latex }).run();
    else ch.deleteSelection().insertInlineMath({ latex }).run();
    close();
  }
  return <dialog ref={ref} className={k.dlg} onClose={close} aria-labelledby="dlg-math">
    <h3 id="dlg-math">{target ? "Ubah rumus" : "Sisipkan rumus"} (LaTeX)</h3>
    <div className={k.dlgGrid}>
      <div className={k.katexPrev} aria-live="polite" dangerouslySetInnerHTML={{ __html: html }}/>
      {bad && <p className={k.warn}>Ada bagian LaTeX yang belum lengkap. Pratinjau menandainya merah.</p>}
      <label className={k.field}>LaTeX<textarea rows={3} value={latex} onChange={e => setLatex(e.target.value)} spellCheck={false} style={{ fontFamily: "ui-monospace,Menlo,monospace" }} placeholder="\frac{a}{b}"/></label>
      <div className={k.tpl}>{TEMPLATES.map(([l, t]) => <button key={l} type="button" onClick={() => setLatex(x => x + (x && !x.endsWith(" ") ? " " : "") + t)}>{l}</button>)}</div>
      {!target && <div className={k.tpl}>
        <button type="button" aria-pressed={!block} className={k.chip} onClick={() => setBlock(false)}>Sebaris dalam kalimat</button>
        <button type="button" aria-pressed={block} className={k.chip} onClick={() => setBlock(true)}>Blok sendiri (tengah)</button></div>}
      <small className={k.status}>Pintasan saat mengetik: <code>$x^2$</code> jadi rumus sebaris, <code>$$x^2$$</code> di baris sendiri jadi rumus blok. Klik rumus untuk mengubahnya.</small>
      <div className={k.dlgRow}>
        {target && <button type="button" className={`${k.btn} ${k.ghost}`} onClick={() => { ed.chain().focus().command(({ tr }) => { const n = tr.doc.nodeAt(target.pos); if (n) tr.delete(target.pos, target.pos + n.nodeSize); return true; }).run(); close(); }}>Hapus rumus</button>}
        <button type="button" className={`${k.btn} ${k.ghost}`} onClick={close}>Batal</button>
        <button type="button" className={k.btn} disabled={!latex.trim()} onClick={apply}>{target ? "Simpan" : "Sisipkan"}</button>
      </div>
    </div>
  </dialog>;
}

/* ---------- Dialog gambar ---------- */
export async function shrink(file: File, max = 1400) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) throw Error("Pakai JPG, PNG, atau WebP maksimal 8 MB.");
  const bmp = await createImageBitmap(file);
  try {
    const r = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * r); cv.height = Math.round(bmp.height * r);
    const cx = cv.getContext("2d")!; cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
    let q = .82, out = cv.toDataURL("image/webp", q);
    if (!out.startsWith("data:image/webp")) out = cv.toDataURL("image/jpeg", q);
    while (out.length > 600_000 && q > .45) { q -= .12; out = cv.toDataURL(out.startsWith("data:image/webp") ? "image/webp" : "image/jpeg", q); }
    if (out.length > 900_000) throw Error("Gambar terlalu besar setelah diperkecil.");
    return out;
  } finally { bmp.close(); }
}
export function ImageDialog({ ed, open, close }: Tool & { open: boolean; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [src, setSrc] = useState(""), [alt, setAlt] = useState(""), [credit, setCredit] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) { setSrc(""); setAlt(""); setCredit(""); setErr(""); d.showModal(); } if (!open && d.open) d.close(); }, [open]);
  let count = 0; ed.state.doc.descendants(n => { if (n.type.name === "image") count++; });
  return <dialog ref={ref} className={k.dlg} onClose={close} aria-labelledby="dlg-img">
    <h3 id="dlg-img">Gambar di dalam tulisan</h3>
    <div className={k.dlgGrid}>
      {count >= 8 ? <p className={k.warn}>Maksimal 8 gambar per tulisan.</p> : <>
        <label className={k.field}>Pilih gambar<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async e => {
          const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setBusy(true); setErr("");
          try { setSrc(await shrink(f)); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
        }}/></label>
        {src && <img src={src} alt="" style={{ maxHeight: 220, objectFit: "contain", borderRadius: 12 }}/>}
        <label className={k.field}>Teks alternatif (untuk pembaca layar)<input value={alt} maxLength={160} onChange={e => setAlt(e.target.value)} placeholder="Apa yang terlihat di gambar"/></label>
        <label className={k.field}>Kredit foto / sumber<input value={credit} maxLength={200} onChange={e => setCredit(e.target.value)} placeholder="Foto: nama pemotret / lembaga, lisensi"/></label>
        {err && <p className={k.warn} role="alert">{err}</p>}
      </>}
      <div className={k.dlgRow}>
        <button type="button" className={`${k.btn} ${k.ghost}`} onClick={close}>Batal</button>
        <button type="button" className={k.btn} disabled={!src || !alt.trim() || busy} onClick={() => { ed.chain().focus().setImage({ src, alt: alt.trim(), title: credit.trim() }).run(); close(); }}>Sisipkan</button>
      </div>
    </div>
  </dialog>;
}
