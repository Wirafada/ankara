"use client";
/** Ruang tulis: editor kaya-format (Tiptap) dengan sudut pandang penulis & pembaca, draf tersimpan otomatis di perangkat,
 *  rumus LaTeX, tabel, grafik, gambar, tautan, kotak info, asisten tulis, dan kirim ke moderator untuk diterbitkan. */
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import "katex/dist/katex.min.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlignLeft, BadgeCheck, BarChart3, Eye, FilePlus2, Heading1, Heading2, Heading3, ImagePlus, Info, List, ListChecks, ListOrdered, Minus, PenLine, Quote, Send, Sigma, Sparkles, Table2, Trash2, WandSparkles, Heading as HeadingIcon, ShieldCheck } from "lucide-react";
import type { Editor } from "@tiptap/core";
import { FONTS, type FontKey } from "@/lib/tulisan/schema";
import { ASPECTS, provinces } from "../atlas/data";
import { useGuest } from "../guest/session";
import { localSuggestion, usable } from "./suggest";
import { useAssistant } from "../ui/useAssistant";
import { editorExtensions } from "./kit/extensions";
import { ImageDialog, LinkDialog, MathDialog, Toolbar, shrink, type MathTarget } from "./kit/Toolbar";
import { PostPreview } from "./kit/PostView";
import k from "./kit/kit.module.css";

type AdsMode = "none" | "personal" | "donasi" | "platform";
export type Doc = {
  id: string; title: string; synopsis: string; synMode: "manual" | "awal" | "asisten" | "sembunyi";
  cover: string; coverAlt: string; coverCredit: string; content: JSONContent; font: FontKey;
  aspect: string; region: string; adsMode: AdsMode; donation: string; updated: number; remoteId?: string; remoteStatus?: string;
};
type Remote = { id: string; title: string; status: string; review_note: string | null; updated_at: string; ads_mode: string; ad_views: number; words: number };
const KEY = "ankara.tulisan.v2";
const EMPTY: JSONContent = { type: "doc", content: [{ type: "paragraph" }] };
const newDoc = (): Doc => ({ id: crypto.randomUUID(), title: "", synopsis: "", synMode: "manual", cover: "", coverAlt: "", coverCredit: "", content: EMPTY, font: "serif", aspect: "", region: "", adsMode: "none", donation: "kalimantan-tengah", updated: Date.now() });
const CAMPAIGNS = [["kalimantan-tengah", "Kalimantan Tengah · gambut"], ["dki-jakarta", "DKI Jakarta · udara"], ["jawa-barat", "Jawa Barat · air"]];
const STATUS: Record<string, string> = { review: "Menunggu moderator", published: "Terbit", rejected: "Perlu perbaikan", withdrawn: "Ditarik" };

function load(): { docs: Doc[]; current: string } {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v?.docs?.length) return v; } catch { /* rusak → mulai baru */ }
  return { docs: [], current: "" };
}
async function token(): Promise<string | null> {
  try { const { createClient } = await import("@/lib/supabase"); const { data } = await createClient().auth.getSession(); return data.session?.access_token ?? null; } catch { return null; }
}

/** Menu "/" di baris kosong. */
type Slash = { x: number; y: number; from: number } | null;
const SLASH: [string, typeof AlignLeft, (ed: Editor) => void][] = [
  ["Judul 1", Heading1, ed => ed.chain().focus().setHeading({ level: 1 }).run()], ["Judul 2", Heading2, ed => ed.chain().focus().setHeading({ level: 2 }).run()],
  ["Judul 3", Heading3, ed => ed.chain().focus().setHeading({ level: 3 }).run()], ["Daftar berpoin", List, ed => ed.chain().focus().toggleBulletList().run()],
  ["Daftar bernomor", ListOrdered, ed => ed.chain().focus().toggleOrderedList().run()], ["Daftar centang", ListChecks, ed => ed.chain().focus().toggleTaskList().run()],
  ["Kutipan", Quote, ed => ed.chain().focus().toggleBlockquote().run()], ["Tabel", Table2, ed => ed.chain().focus().insertTable({ rows: 4, cols: 3, withHeaderRow: true }).run()],
  ["Grafik", BarChart3, ed => ed.chain().focus().insertContent({ type: "chart", attrs: { kind: "bar", title: "", unit: "", source: "", labels: ["2022", "2023", "2024"], values: [10, 14, 9] } }).run()],
  ["Kotak info", Info, ed => ed.chain().focus().wrapIn("callout", { tone: "info" }).run()], ["Garis pemisah", Minus, ed => ed.chain().focus().setHorizontalRule().run()],
];

export default function WriteRoom() {
  const { state } = useGuest();
  const copy = useAssistant();
  const [store, setStore] = useState<{ docs: Doc[]; current: string }>({ docs: [], current: "" });
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<"penulis" | "pembaca">("penulis");
  const [size, setSize] = useState(19);
  const [tab, setTab] = useState<"terbit" | "asisten" | "iklan">("terbit");
  const [saved, setSaved] = useState("");
  const [dlg, setDlg] = useState<"link" | "image" | null>(null);
  const [math, setMath] = useState<MathTarget | undefined>(undefined);
  const [slash, setSlash] = useState<Slash>(null);
  const [pick, setPick] = useState(0);
  const slashRef = useRef<{ slash: Slash; pick: number; run: (i: number) => void }>({ slash: null, pick: 0, run: () => {} });
  const [remote, setRemote] = useState<{ posts: Remote[]; verified: boolean; signedIn: boolean } | null>(null);
  const [send, setSend] = useState<{ busy?: boolean; msg?: string; err?: string }>({});
  const doc = store.docs.find(d => d.id === store.current);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Muat draf; pindahkan draf versi lama (teks polos) satu kali.
  useEffect(() => {
    queueMicrotask(() => {
      let s = load();
      if (!s.docs.length) {
        const d = newDoc(), old = state.draft;
        if (old && (old.title || old.body)) Object.assign(d, { title: old.title, cover: old.image, coverAlt: old.alt, coverCredit: old.credit,
          content: { type: "doc", content: old.body.split(/\n{2,}/).filter(Boolean).map(p => ({ type: "paragraph", content: [{ type: "text", text: p }] })) } });
        s = { docs: [d], current: d.id };
      }
      setStore(s); setReady(true);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = useCallback((next: { docs: Doc[]; current: string }) => {
    setStore(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(next)); setSaved("Tersimpan otomatis di perangkat ini · " + new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })); }
      catch { setSaved("⚠️ Penyimpanan perangkat penuh. Kurangi atau perkecil gambar, lalu ekspor draf."); }
    }, 700);
  }, []);
  const patch = useCallback((p: Partial<Doc>) => setStore(prev => { const next = { ...prev, docs: prev.docs.map(d => d.id === prev.current ? { ...d, ...p, updated: Date.now() } : d) }; persist(next); return next; }), [persist]);

  const onMath = useCallback((n: { attrs: { latex?: string } }, pos: number, block: boolean) => setMath({ pos, block, latex: String(n.attrs.latex ?? "") }), []);
  const extensions = useMemo(() => editorExtensions(onMath as never), [onMath]);
  const ed = useEditor({
    extensions, content: EMPTY, immediatelyRender: false,
    editorProps: { attributes: { "aria-label": "Isi tulisan", spellcheck: "true" },
      handleKeyDown: (_v, e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setDlg("link"); return true; }
        const sl = slashRef.current;
        if (sl.slash) {
          const n = SLASH.length + 2;
          if (e.key === "ArrowDown") { setPick((sl.pick + 1) % n); return true; }
          if (e.key === "ArrowUp") { setPick((sl.pick + n - 1) % n); return true; }
          if (e.key === "Enter") { sl.run(sl.pick); return true; }
          if (e.key === "Escape") { setSlash(null); return true; }
        }
        return false;
      } },
    onUpdate: ({ editor }) => {
      patch({ content: editor.getJSON() });
      const { $from, empty } = editor.state.selection;
      if (empty && $from.parent.type.name === "paragraph" && $from.parent.textContent === "/") {
        const c = editor.view.coordsAtPos($from.pos), h = 340;
        const y = c.bottom + 6 + h > window.innerHeight ? Math.max(8, c.top - h - 6) : c.bottom + 6;
        setSlash({ x: Math.min(c.left, window.innerWidth - 270), y, from: $from.pos - 1 }); setPick(0);
      } else setSlash(null);
    },
  }, [extensions]);

  // Ganti isi editor saat berpindah draf.
  const loaded = useRef("");
  useEffect(() => {
    if (!ed || !doc || loaded.current === doc.id) return;
    loaded.current = doc.id;
    ed.commands.setContent(doc.content ?? EMPTY, { emitUpdate: false });
  }, [ed, doc]);

  // Daftar tulisan terkirim (bila masuk akun).
  const refresh = useCallback(async () => {
    const t = await token();
    if (!t) { setRemote({ posts: [], verified: false, signedIn: false }); return; }
    try { const r = await fetch("/api/tulisan", { headers: { Authorization: "Bearer " + t }, cache: "no-store" }); const j = await r.json(); setRemote({ posts: j.posts ?? [], verified: !!j.verified, signedIn: r.ok }); }
    catch { setRemote({ posts: [], verified: false, signedIn: true }); }
  }, []);
  useEffect(() => { queueMicrotask(() => void refresh()); }, [refresh]);

  const words = ed?.storage.characterCount?.words?.() ?? 0;
  const text = ed?.getText() ?? "";
  const checks = doc ? [
    [doc.title.trim().length >= 3, "Judul diisi"],
    [words >= 30, `Isi minimal 30 kata (sekarang ${words})`],
    [!doc.cover || doc.coverAlt.trim().length > 0, "Sampul punya teks alternatif"],
    [!!doc.aspect, "Pilih bidang"],
  ] as [boolean, string][] : [];

  async function submit() {
    if (!doc || !ed) return;
    const t = await token();
    if (!t) { setSend({ err: "Masuk akun dulu untuk mengirim tulisan. Draf tetap aman di perangkat ini." }); return; }
    setSend({ busy: true });
    try {
      const body = { id: doc.remoteId, title: doc.title, synopsis: doc.synMode === "sembunyi" ? "" : doc.synopsis, cover: doc.cover, coverAlt: doc.coverAlt, coverCredit: doc.coverCredit,
        content: ed.getJSON(), font: doc.font, aspect: doc.aspect || null, region: doc.region || null, adsMode: doc.adsMode, donationTarget: doc.donation };
      const r = await fetch("/api/tulisan", { method: "POST", headers: { Authorization: "Bearer " + t, "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error || (r.status === 413 ? "Tulisan terlalu besar; perkecil gambar." : "Gagal mengirim."));
      patch({ remoteId: j.id, remoteStatus: j.status });
      setSend({ msg: "Terkirim ke moderator. Tulisan tampil di Ruang baca setelah disetujui." });
      void refresh();
    } catch (e) { setSend({ err: (e as Error).message }); }
  }

  const slashItems = [...SLASH, ["Rumus (LaTeX)", Sigma, () => setMath(null)] as const, ["Gambar", ImagePlus, () => setDlg("image")] as const];
  function runSlash(i: number) {
    if (!ed || !slash) return;
    ed.chain().focus().deleteRange({ from: slash.from, to: slash.from + 1 }).run(); setSlash(null); slashItems[i][2](ed);
  }
  useEffect(() => { slashRef.current = { slash, pick, run: runSlash }; });

  if (!ready || !doc) return <p>Memuat ruang tulis…</p>;
  const remoteOf = (id?: string) => remote?.posts.find(p => p.id === id);
  const firstSentences = () => text.trim().split(/(?<=[.!?])\s+/).slice(0, 2).join(" ").slice(0, 400);

  return <div className={k.room}>
    {/* Kiri: draf & tulisan terkirim */}
    <aside className={k.side} aria-label="Daftar tulisan">
      <button type="button" className={k.btn} onClick={() => { const d = newDoc(); loaded.current = ""; persist({ docs: [d, ...store.docs], current: d.id }); }}><FilePlus2 size={16}/>Tulisan baru</button>
      <h2>Draf di perangkat</h2>
      {store.docs.map(d => <div key={d.id} style={{ display: "flex", gap: 4, alignItems: "center" }}>
        <button type="button" className={k.draft} aria-current={d.id === store.current} onClick={() => { loaded.current = ""; persist({ ...store, current: d.id }); }}>
          <b>{d.title || "Tanpa judul"}</b><small>{new Date(d.updated).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}{d.remoteStatus ? " · " + (STATUS[remoteOf(d.remoteId)?.status ?? d.remoteStatus] ?? "") : ""}</small></button>
        <button type="button" className={k.tb} aria-label={`Hapus draf ${d.title || "tanpa judul"}`} onClick={() => {
          if (!confirm("Hapus draf ini dari perangkat? Tulisan yang sudah terkirim tidak ikut terhapus.")) return;
          const docs = store.docs.filter(x => x.id !== d.id); const keep = docs.length ? docs : [newDoc()]; loaded.current = "";
          persist({ docs: keep, current: d.id === store.current ? keep[0].id : store.current });
        }}><Trash2 size={15}/></button>
      </div>)}
      <h2>Terkirim</h2>
      {!remote ? <small className={k.status}>Memeriksa akun…</small> : !remote.signedIn ? <small className={k.status}>Masuk akun untuk mengirim dan melihat status tulisan.</small>
        : remote.posts.length ? remote.posts.map(p => <a key={p.id} className={k.draft} href={p.status === "published" ? "/baca/tulisan?id=" + p.id : undefined} aria-disabled={p.status !== "published"}>
          <b>{p.title}</b><small>{STATUS[p.status] ?? p.status}{p.review_note ? " · " + p.review_note : ""}</small></a>)
        : <small className={k.status}>Belum ada tulisan terkirim.</small>}
    </aside>

    {/* Tengah: lembar */}
    <section className={k.sheet} aria-label="Lembar tulisan">
      <div className={k.mode}>
        <div role="group" aria-label="Sudut pandang" style={{ display: "flex", gap: 6 }}>
          <button type="button" className={k.chip} aria-pressed={view === "penulis"} onClick={() => setView("penulis")}><PenLine size={15}/>Penulis</button>
          <button type="button" className={k.chip} aria-pressed={view === "pembaca"} onClick={() => setView("pembaca")}><Eye size={15}/>Pembaca</button>
        </div>
        <span className={k.grow}/>
        <label className={k.status} style={{ display: "flex", gap: 6, alignItems: "center" }}>Huruf
          <select className={k.select} value={doc.font} onChange={e => patch({ font: e.target.value as FontKey })}>
            <option value="serif">Serif (buku)</option><option value="sans">Sans (modern)</option><option value="mono">Mono (catatan teknis)</option><option value="klasik">Klasik ANKARA (kapital)</option>
          </select></label>
        <button type="button" className={k.tb} aria-label="Perkecil huruf" onClick={() => setSize(s => Math.max(15, s - 1))}>A−</button>
        <button type="button" className={k.tb} aria-label="Perbesar huruf" onClick={() => setSize(s => Math.min(26, s + 1))}>A+</button>
      </div>

      {view === "pembaca" && ed ? <div className={k.page}><PostPreview doc={{ ...doc, content: ed.getJSON() }} author={state.alias || "Kamu"} verified={!!remote?.verified} size={size} words={words}/></div> : <>
        {ed && <Toolbar ed={ed} onLink={() => setDlg("link")} onImage={() => setDlg("image")} onMath={setMath}/>}
        <div className={k.page} style={{ fontFamily: FONTS[doc.font] }}>
          {!doc.cover ? <label className={k.coverDrop}><ImagePlus size={26}/>Tambahkan gambar sampul<small style={{ fontWeight: 400 }}>Opsional · JPG/PNG/WebP · cantumkan kredit</small>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { patch({ cover: await shrink(f, 1600) }); } catch (x) { setSaved("⚠️ " + (x as Error).message); } }}/></label>
            : <><div className={k.cover}><img src={doc.cover} alt={doc.coverAlt}/></div>
              <div className={k.coverTools}>
                <label className={k.field}>Teks alternatif<input value={doc.coverAlt} maxLength={160} onChange={e => patch({ coverAlt: e.target.value })}/></label>
                <label className={k.field}>Kredit foto<input value={doc.coverCredit} maxLength={240} onChange={e => patch({ coverCredit: e.target.value })}/></label>
                <button type="button" className={`${k.btn} ${k.ghost}`} onClick={() => patch({ cover: "", coverAlt: "", coverCredit: "" })}>Hapus sampul</button>
              </div></>}
          <textarea className={k.title} rows={1} value={doc.title} maxLength={140} placeholder="Judul utama" aria-label="Judul utama"
            style={{ fontFamily: FONTS[doc.font] }} onChange={e => { patch({ title: e.target.value }); e.currentTarget.style.height = "auto"; e.currentTarget.style.height = e.currentTarget.scrollHeight + "px"; }}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); ed?.commands.focus("start"); } }}/>
          {doc.synMode !== "sembunyi" && <div className={k.synRow}>
            <textarea className={k.synopsis} rows={2} value={doc.synopsis} maxLength={400} placeholder="Sinopsis: satu-dua kalimat yang membuat orang ingin membaca" aria-label="Sinopsis"
              style={{ fontFamily: FONTS[doc.font] }} onChange={e => patch({ synopsis: e.target.value, synMode: "manual" })}/>
          </div>}
          <label className={k.status} style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 18 }}>Sinopsis
            <select className={k.select} value={doc.synMode} onChange={e => {
              const m = e.target.value as Doc["synMode"];
              if (m === "awal") patch({ synMode: m, synopsis: firstSentences() });
              else if (m === "asisten") { patch({ synMode: m }); setTab("asisten"); }
              else patch({ synMode: m });
            }}>
              <option value="manual">Tulis sendiri</option><option value="awal">Ambil 2 kalimat pertama</option><option value="asisten">Ringkas dengan asisten</option><option value="sembunyi">Tanpa sinopsis</option>
            </select></label>
          <div className={k.prose} style={{ ["--prose-size" as string]: size + "px" }}><EditorContent editor={ed}/></div>
        </div>
      </>}
      <div className={k.foot}><span>{words} kata</span><span>±{Math.max(1, Math.round(words / 200))} mnt baca</span><span role="status" style={{ marginLeft: "auto" }}>{saved}</span></div>
    </section>

    {/* Kanan: terbitkan, asisten, iklan */}
    <aside className={k.panel} aria-label="Pengaturan tulisan">
      <div role="tablist" aria-label="Panel" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {([["terbit", "Terbitkan"], ["asisten", "Asisten"], ["iklan", "Iklan & pendapatan"]] as const).map(([v, l]) =>
          <button key={v} type="button" role="tab" aria-selected={tab === v} className={k.chip} aria-pressed={tab === v} onClick={() => setTab(v)}>{l}</button>)}
      </div>

      {tab === "terbit" && <>
        <label className={k.field}>Bidang<select value={doc.aspect} onChange={e => patch({ aspect: e.target.value })}><option value="">Pilih bidang</option>{ASPECTS.map(a => <option key={a.key} value={a.key}>{a.label}</option>)}</select></label>
        <label className={k.field}>Daerah<select value={doc.region} onChange={e => patch({ region: e.target.value })}><option value="">Indonesia / umum</option>{provinces.map(p => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label>
        <h2>Sebelum dikirim</h2>
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 4, fontSize: 14 }}>{checks.map(([ok, l]) => <li key={l}>{ok ? "✅" : "⬜"} {l}</li>)}</ul>
        {doc.remoteId && <p className={k.note}>Status: <b>{STATUS[remoteOf(doc.remoteId)?.status ?? doc.remoteStatus ?? "review"]}</b>{remoteOf(doc.remoteId)?.review_note ? " · " + remoteOf(doc.remoteId)!.review_note : ""}. Mengirim ulang akan memperbarui tulisan dan meminta tinjauan lagi.</p>}
        <button type="button" className={k.btn} disabled={send.busy || checks.some(([ok]) => !ok)} onClick={submit}><Send size={16}/>{doc.remoteId ? "Kirim perubahan" : "Kirim untuk ditinjau"}</button>
        {send.msg && <p className={k.note} role="status">{send.msg}</p>}
        {send.err && <p className={k.warn} role="alert">{send.err}</p>}
        <p className={k.status}>Setiap tulisan diperiksa moderator sebelum tampil di Ruang baca. Format, rumus, tabel, dan grafik tampil persis seperti di sudut pandang Pembaca.</p>
        <button type="button" className={`${k.btn} ${k.ghost}`} onClick={() => {
          const a = document.createElement("a"); a.download = (doc.title || "draf-ankara").replace(/[^\w\- ]/g, "").slice(0, 60) + ".json";
          a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...doc, content: ed?.getJSON() })], { type: "application/json" })); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }}>Ekspor draf (.json)</button>
      </>}

      {tab === "asisten" && <Helper title={doc.title} body={text} copy={copy} onTitle={t => patch({ title: t })} onSynopsis={s => patch({ synopsis: s, synMode: "asisten" })}/>}

      {tab === "iklan" && <>
        {remote?.verified ? <>
          <p className={k.note}><BadgeCheck size={15} style={{ verticalAlign: "-3px" }}/> Akunmu <b>penulis terverifikasi ANKARA</b>. Pilih apakah tulisan ini menampilkan iklan UMKM mitra dan ke mana hasilnya.</p>
          {([["none", "Tanpa iklan", "Pembaca tidak melihat iklan di tulisan ini."], ["personal", "Iklan → pemasukan pribadi", "Bagi hasil tayangan iklan masuk ke saldo penulis."], ["donasi", "Iklan → donasi", "Bagi hasil disalurkan ke kampanye lingkungan pilihanmu."]] as const).map(([v, l, d]) =>
            <label key={v} className={k.field} style={{ gridTemplateColumns: "auto 1fr", alignItems: "start" }}><input type="radio" name="ads" checked={doc.adsMode === v} onChange={() => patch({ adsMode: v })} style={{ minHeight: 0 }}/><span>{l}<br/><small className={k.status} style={{ fontWeight: 400 }}>{d}</small></span></label>)}
          {doc.adsMode === "donasi" && <label className={k.field}>Kampanye tujuan<select value={doc.donation} onChange={e => patch({ donation: e.target.value })}>{CAMPAIGNS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>}
        </> : <p className={k.note}>Tulisan dari akun yang belum terverifikasi menampilkan iklan UMKM mitra untuk mendukung platform. Setelah diverifikasi moderator, kamu bisa memilih <b>tanpa iklan</b>, <b>pemasukan pribadi</b>, atau <b>donasi</b>.</p>}
        <h2>Pendapatan</h2>
        <p style={{ fontSize: 14 }}>Tayangan iklan di tulisanmu: <b>{(remote?.posts ?? []).reduce((s, p) => s + (p.ad_views || 0), 0).toLocaleString("id-ID")}</b></p>
        <p className={k.status}>Nilai rupiah per tayangan ditetapkan setelah kontrak dengan UMKM mitra. Iklan selalu ditandai, tidak berupa pop-up, dan bisa disembunyikan pembaca.</p>
      </>}
    </aside>

    {ed && <>
      <LinkDialog ed={ed} open={dlg === "link"} close={() => setDlg(null)}/>
      <ImageDialog ed={ed} open={dlg === "image"} close={() => setDlg(null)}/>
      <MathDialog ed={ed} target={math} close={() => setMath(undefined)}/>
    </>}
    {slash && ed && <div className={`${k.menu} ${k.slash}`} role="menu" aria-label="Sisipkan blok" style={{ left: slash.x, top: slash.y }}>
      {slashItems.map(([l, I], i) =>
        <button key={l} type="button" role="menuitem" aria-current={i === pick || undefined} style={i === pick ? { background: "color-mix(in srgb,var(--aksen) 18%,transparent)" } : undefined}
          onMouseDown={e => e.preventDefault()} onMouseEnter={() => setPick(i)} onClick={() => runSlash(i)}><I size={16}/>{l}</button>)}
      <small className={k.status} style={{ padding: "4px 10px" }}>↑↓ pilih · Enter sisipkan · Esc tutup</small>
    </div>}
  </div>;
}

/** Asisten tulis (lokal, atau Gemini bila pengguna mengizinkan). Saran hanya diterapkan ke judul/sinopsis; isi tidak pernah ditimpa. */
function Helper({ title, body, copy, onTitle, onSynopsis }: { title: string; body: string; copy: ReturnType<typeof useAssistant>; onTitle: (t: string) => void; onSynopsis: (s: string) => void }) {
  const [cloud, setCloud] = useState(false);
  const [busy, setBusy] = useState("");
  const [out, setOut] = useState<{ action: string; text: string; engine: string } | null>(null);
  const actions: [string, string, typeof HeadingIcon][] = [["judul", "Saran judul", HeadingIcon], ["ringkas", "Buat sinopsis", AlignLeft], ["klaim", "Cek klaim & sumber", ShieldCheck], ["rapikan", "Periksa ejaan & kalimat", WandSparkles]];
  async function ask(action: string) {
    if (busy || !body.trim()) return;
    const local = localSuggestion(action, body, copy);
    if (!cloud) { setOut({ action, text: local, engine: "local" }); return; }
    setBusy(action);
    try {
      const r = await fetch("/api/tulis", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, title, body: body.slice(0, 20000) }), signal: AbortSignal.timeout(23000) });
      const j = await r.json();
      if (!r.ok || j.engine !== "ai" || !usable(action, body, j.text)) throw Error();
      setOut({ action, text: j.text, engine: "ai" });
    } catch { setOut({ action, text: local, engine: "fallback" }); } finally { setBusy(""); }
  }
  return <>
    <div className={k.note} style={{ display: "flex", gap: 8 }}><Sparkles size={16}/>Minta saran, lalu putuskan sendiri. Isi tulisan tidak pernah diubah otomatis.</div>
    <label style={{ display: "flex", gap: 8, fontSize: 13.5 }}><input type="checkbox" checked={cloud} onChange={e => setCloud(e.target.checked)}/>{copy.allow}</label>
    <div style={{ display: "grid", gap: 6 }}>{actions.map(([a, l, I]) => <button key={a} type="button" className={`${k.btn} ${k.ghost}`} style={{ justifyContent: "flex-start" }} disabled={!body.trim() || !!busy} onClick={() => ask(a)}><I size={16}/>{busy === a ? "Sedang bekerja…" : l}</button>)}</div>
    {!body.trim() && <small className={k.status}>Tulis isi dulu agar asisten bisa membantu.</small>}
    {out && <div aria-live="polite" style={{ display: "grid", gap: 8 }}>
      <small className={k.status}>{out.engine === "ai" ? "Saran AI" : out.engine === "local" ? copy.local : copy.fallback}</small>
      <div className={k.note} style={{ whiteSpace: "pre-wrap", color: "var(--ink)" }}>{out.text}</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {out.action === "judul" && out.text.split("\n").filter(x => x.trim()).map((line, i) => <button key={i} type="button" className={k.chip} onClick={() => onTitle(line.replace(/^(?:[-*•]|\d[.)])\s+/, "").trim().slice(0, 140))}>Pakai judul {i + 1}</button>)}
        {out.action === "ringkas" && <button type="button" className={k.chip} onClick={() => onSynopsis(out.text.slice(0, 400))}>Jadikan sinopsis</button>}
        <button type="button" className={k.chip} onClick={() => navigator.clipboard?.writeText(out.text)}>Salin</button>
      </div>
      {out.action === "rapikan" && <small className={k.status}>Saran ejaan ditampilkan untuk disalin per bagian, supaya format (tebal, rumus, tabel) tidak hilang.</small>}
    </div>}
  </>;
}
