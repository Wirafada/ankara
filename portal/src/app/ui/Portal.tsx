"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, Code2, Copy, Database, Download, FolderOpen, Link2, Lock, Play, PlugZap, Search, Send } from "lucide-react";
import { endpoints, guides, katalog, members, notion, project, type Endpoint } from "@config";
import ThemeButton from "./ThemeButton";
import css from "./portal.module.css";

type View = { kind: "guide"; id: string } | { kind: "endpoint"; id: string } | { kind: "tool"; id: "input" | "drive" | "status" | "links" };
const tools = [
  { id: "links", title: "Tautan proyek", Icon: Link2 },
  { id: "input", title: "Input data ke Katalog", Icon: Database },
  { id: "drive", title: "Pelacak folder Drive", Icon: FolderOpen },
  { id: "status", title: "Status integrasi", Icon: PlugZap },
] as const;

export default function Portal() {
  const [view, setView] = useState<View>({ kind: "guide", id: "mulai" });
  const [filter, setFilter] = useState("");
  useEffect(() => {
    const read = () => {
      const [kind, id] = location.hash.slice(1).split(":");
      if ((kind === "guide" || kind === "endpoint" || kind === "tool") && id) setView({ kind, id } as View);
    };
    queueMicrotask(read);
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  function go(v: View) { setView(v); history.replaceState(null, "", `#${v.kind}:${v.id}`); document.getElementById("isi")?.focus(); }

  const q = filter.trim().toLowerCase();
  const groups = useMemo(() => {
    const out = new Map<string, Endpoint[]>();
    for (const e of endpoints) {
      if (q && !`${e.path} ${e.title} ${e.group}`.toLowerCase().includes(q)) continue;
      out.set(e.group, [...(out.get(e.group) ?? []), e]);
    }
    return out;
  }, [q]);
  const show = (t: string) => !q || t.toLowerCase().includes(q);
  const active = (k: string, id: string) => view.kind === k && view.id === id ? "page" : undefined;

  async function lock() { await fetch("/api/lock", { method: "POST" }); location.reload(); }

  return (
    <div className={css.app}>
      <header className={css.top}>
        <span className={css.mark} aria-hidden="true"><Code2 size={20}/></span>
        <b className={css.brand}>{project.name}</b>
        <span className="pill mono">Developer Portal {project.version}</span>
        <span className={css.grow}/>
        <a className="btn" href="/api/openapi"><Download size={18} aria-hidden="true"/><span className={css.hideSm}>OpenAPI 3.1</span></a>
        <button className="btn" onClick={lock}><Lock size={18} aria-hidden="true"/><span className={css.hideSm}>Kunci</span></button>
        <ThemeButton/>
      </header>
      <div className={css.body}>
        <nav className={css.side} aria-label="Navigasi portal">
          <label className={css.search}><Search size={18} aria-hidden="true"/>
            <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Cari endpoint/panduan…" aria-label="Cari endpoint atau panduan"/>
          </label>
          <p className="eyebrow">Panduan proyek</p>
          {guides.filter(g => show(g.title)).map(g =>
            <button key={g.id} className={css.item} aria-current={active("guide", g.id)} onClick={() => go({ kind: "guide", id: g.id })}>
              <BookOpen size={18} aria-hidden="true"/>{g.title}</button>)}
          <p className="eyebrow">Alat tim</p>
          {tools.filter(t => show(t.title)).map(({ id, title, Icon }) =>
            <button key={id} className={css.item} aria-current={active("tool", id)} onClick={() => go({ kind: "tool", id })}>
              <Icon size={18} aria-hidden="true"/>{title}</button>)}
          {[...groups].map(([group, list]) => <div key={group}>
            <p className="eyebrow">{group}</p>
            {list.map(e => <button key={e.id} className={`${css.item} ${css.ep}`} aria-current={active("endpoint", e.id)} onClick={() => go({ kind: "endpoint", id: e.id })}>
              <span className={`pill m-${e.method}`}>{e.method}</span>
              <span><span className="mono">{e.path.replace("/api", "")}</span><small>{e.title}</small></span>
            </button>)}
          </div>)}
        </nav>
        <main id="isi" tabIndex={-1} className={css.main}>
          {view.kind === "guide" && <Guide id={view.id}/>}
          {view.kind === "endpoint" && <EndpointView ep={endpoints.find(e => e.id === view.id) ?? endpoints[0]}/>}
          {view.kind === "tool" && view.id === "links" && <Links/>}
          {view.kind === "tool" && view.id === "input" && <Input/>}
          {view.kind === "tool" && view.id === "drive" && <Drive/>}
          {view.kind === "tool" && view.id === "status" && <Status/>}
        </main>
      </div>
    </div>
  );
}

function Guide({ id }: { id: string }) {
  const g = guides.find(x => x.id === id) ?? guides[0];
  return <article className={css.article}>
    <p className="eyebrow">Panduan proyek</p>
    <h1>{g.title}</h1>
    {g.body.map((p, i) => <p key={i} className={css.lead}>{p}</p>)}
  </article>;
}

function Links() {
  return <article className={css.article}>
    <p className="eyebrow">Alat tim</p>
    <h1>Tautan proyek</h1>
    <p className={css.lead}>Semua tempat kerja tim dalam satu daftar. Tautan membuka tab baru.</p>
    <div className={css.grid}>
      {project.links.map(l => <a key={l.href} className={`card ${css.linkCard}`} href={l.href} target="_blank" rel="noopener noreferrer">
        <b>{l.label} ↗</b><span>{l.note}</span></a>)}
    </div>
  </article>;
}

function snippet(ep: Endpoint, base: string, lang: "curl" | "fetch") {
  const url = base + ep.path;
  const auth = ep.auth.startsWith("staf");
  const body = ep.sampleBody ? JSON.stringify(ep.sampleBody) : null;
  if (lang === "curl") return [`curl -X ${ep.method} "${url}"`, auth && `  -H "Authorization: Bearer $TOKEN"`,
    body && `  -H "Content-Type: application/json"`, body && `  -d '${body}'`].filter(Boolean).join(" \\\n");
  return `const res = await fetch("${url}", {\n  method: "${ep.method}",${auth || body ? `\n  headers: {${auth ? ` Authorization: \`Bearer \${token}\`,` : ""}${body ? ` "Content-Type": "application/json"` : ""} },` : ""}${body ? `\n  body: JSON.stringify(${body}),` : ""}\n});\nconst data = await res.json();`;
}

function EndpointView({ ep }: { ep: Endpoint }) {
  const [base, setBase] = useState("https://ankara-nusantara.vercel.app");
  const [lang, setLang] = useState<"curl" | "fetch">("curl");
  const [body, setBody] = useState(ep.sampleBody ? JSON.stringify(ep.sampleBody, null, 2) : "");
  const [token, setToken] = useState("");
  const [result, setResult] = useState<null | { status: number; ms: number; body: unknown }>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => { queueMicrotask(() => { setBody(ep.sampleBody ? JSON.stringify(ep.sampleBody, null, 2) : ""); setResult(null); }); }, [ep]);
  useEffect(() => { fetch("/api/status").then(r => r.json()).then(d => d?.target && setBase(d.target)).catch(() => {}); }, []);

  async function send() {
    setBusy(true); setResult(null);
    let parsed: unknown = undefined;
    if (ep.method === "POST" && body.trim()) {
      try { parsed = JSON.parse(body); } catch { setResult({ status: 0, ms: 0, body: "Body bukan JSON yang valid." }); setBusy(false); return; }
    }
    const res = await fetch("/api/proxy", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: ep.id, body: parsed, token: token || undefined }) }).then(r => r.json()).catch(() => null);
    setResult(res ?? { status: 0, ms: 0, body: "Portal tidak terjangkau." });
    setBusy(false);
  }
  const code = snippet(ep, base, lang);
  const statusClass = ep.status === "aktif" ? "s-aktif" : ep.status === "butuh env" ? "s-butuh" : "s-belum";

  return <article className={css.article}>
    <p className="eyebrow">{ep.group} · <span className={statusClass}>{ep.status}</span></p>
    <h1><span className={`pill m-${ep.method}`} style={{ fontSize: 16, verticalAlign: "middle" }}>{ep.method}</span> <span className="mono">{ep.path}</span></h1>
    <p className={css.lead}><b>{ep.title}.</b> {ep.summary}</p>
    <div className={css.split}>
      <div className={css.col}>
        <section className="card">
          <h2>Kontrak permintaan</h2>
          <p className={css.meta}>Akses: <b>{ep.auth}</b></p>
          {ep.fields.length === 0 ? <p className={css.muted}>Endpoint ini tidak memerlukan parameter path, query, maupun body.</p> :
            <table className={css.table}><thead><tr><th>Nama</th><th>Di</th><th>Tipe</th><th>Keterangan</th></tr></thead>
              <tbody>{ep.fields.map(f => <tr key={f.name}><td className="mono">{f.name}{f.required && <span title="wajib"> *</span>}</td><td>{f.in}</td><td className="mono">{f.type}</td><td>{f.note}</td></tr>)}</tbody></table>}
        </section>
        <section className="card">
          <h2>Respons & kode galat</h2>
          {ep.responses.map(r => <div key={r.code} className={css.resp}>
            <p><span className={`pill ${r.code < 300 ? "m-GET" : ""}`}>{r.code}</span> {r.meaning} <span className="mono" style={{ color: "var(--mute)" }}>application/json</span></p>
            {r.example !== undefined && <pre>{JSON.stringify(r.example, null, 2)}</pre>}
          </div>)}
        </section>
        <section className="card"><h2>Kenapa endpoint ini ada</h2><p className={css.muted}>{ep.why}</p></section>
      </div>
      <div className={css.col}>
        <section className="card">
          <h2>Live API Runner</h2>
          <label className="field">URL dasar target<input value={base} readOnly className="mono"/></label>
          <p className={css.reqline}><span className={`pill m-${ep.method}`}>{ep.method}</span> <span className="mono">{ep.path}</span></p>
          {ep.auth.startsWith("staf") && <label className="field">Token Supabase (opsional)<input value={token} onChange={e => setToken(e.target.value)} type="password" autoComplete="off" placeholder="Hanya dikirim untuk permintaan ini"/><small>Tidak disimpan oleh portal.</small></label>}
          {ep.method === "POST" && <label className="field">Body JSON<textarea rows={6} className="mono" value={body} onChange={e => setBody(e.target.value)}/></label>}
          <button className="btn primary" style={{ width: "100%", justifyContent: "center", marginTop: 12 }} onClick={send} disabled={busy}>
            <Play size={18} aria-hidden="true"/>{busy ? "Mengirim…" : "Kirim permintaan"}</button>
          {result && <div style={{ marginTop: 14 }} aria-live="polite">
            <p className={css.meta}><span className={`pill ${result.status >= 200 && result.status < 300 ? "m-GET" : ""}`}>{result.status || "—"}</span> {result.ms} ms</p>
            <pre>{typeof result.body === "string" ? result.body : JSON.stringify(result.body, null, 2)}</pre>
          </div>}
        </section>
        <section className="card">
          <div className={css.tabs} role="tablist" aria-label="Bahasa contoh">
            {(["curl", "fetch"] as const).map(l => <button key={l} role="tab" aria-selected={lang === l} className={lang === l ? css.tabOn : css.tab} onClick={() => setLang(l)}>{l === "curl" ? "cURL" : "fetch"}</button>)}
            <span className={css.grow}/>
            <button className="btn" onClick={() => { void navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
              <Copy size={16} aria-hidden="true"/>{copied ? "Tersalin" : "Salin"}</button>
          </div>
          <pre>{code}</pre>
        </section>
      </div>
    </div>
  </article>;
}

type Row = { id: string; url: string; dibuat: string; judul: string; kontributor: string; jenis: string; provinsi: string; label: string; status: string };

function Input() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<Record<string, string>>({});
  const load = () => fetch("/api/katalog").then(async r => { const d = await r.json(); if (!r.ok) throw Error(d.error); setRows(d.rows); }).catch(e => setErr(e.message));
  useEffect(() => { void load(); }, []);

  /** Link tanpa https:// dilengkapi otomatis supaya tidak gagal karena hal kecil. */
  const fixUrl = (v: FormDataEntryValue | null) => {
    const t = String(v ?? "").trim();
    return t && !/^https?:\/\//i.test(t) ? "https://" + t : t;
  };
  const isUrl = (t: string) => { if (/\s/.test(t)) return false; try { const u = new URL(t); return /^https?:$/.test(u.protocol) && u.hostname.includes("."); } catch { return false; } };

  function check(f: FormData) {
    const e: Record<string, string> = {};
    const judul = String(f.get("judul") ?? "").trim(), alasan = String(f.get("alasan") ?? "").trim();
    if (judul.length < 3) e.judul = "Judul minimal 3 huruf.";
    if (!f.get("tanggal")) e.tanggal = "Isi tanggal kejadian atau terbit.";
    if (!f.getAll("aspek").length) e.aspek = "Centang minimal satu aspek.";
    const sumber = fixUrl(f.get("sumber"));
    if (!sumber) e.sumber = "Link sumber wajib diisi.";
    else if (!isUrl(sumber)) e.sumber = "Link sumber tidak valid. Salin langsung dari address bar.";
    for (const k of ["arsip", "file"] as const) { const v = fixUrl(f.get(k)); if (v && !isUrl(v)) e[k] = "Link tidak valid."; }
    if (alasan.length < 5) e.alasan = "Tulis alasan label minimal 5 huruf, misal: \"rilis resmi BPBD\".";
    return e;
  }

  async function submit(form: HTMLFormElement) {
    setNote(null);
    const f = new FormData(form);
    const errors = check(f);
    setBad(errors);
    if (Object.keys(errors).length) {
      setNote({ ok: false, text: `Belum terkirim: ${Object.keys(errors).length} kolom perlu diperbaiki (ditandai merah).` });
      form.querySelector<HTMLElement>(`[name="${Object.keys(errors)[0]}"]`)?.focus();
      return;
    }
    setBusy(true);
    const payload = {
      judul: String(f.get("judul")).trim(), kontributor: f.get("kontributor"), jenis: f.get("jenis"), provinsi: f.get("provinsi"),
      wilayah: f.get("wilayah") ?? "", aspek: f.getAll("aspek"), tanggal: f.get("tanggal"), sumber: fixUrl(f.get("sumber")),
      arsip: fixUrl(f.get("arsip")), file: fixUrl(f.get("file")), label: f.get("label"), alasan: String(f.get("alasan")).trim(),
      rawan: f.get("rawan") === "on", sensitif: f.get("sensitif") === "on", catatan: f.get("catatan") ?? "",
    };
    try {
      const res = await fetch("/api/katalog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = await res.json().catch(() => ({}));
      if (res.ok) { setNote({ ok: true, text: "Tersimpan di Katalog Data (Status: Baru)." }); setBad({}); form.reset(); void load(); }
      else {
        const fields: string[] = d.fields ?? [];
        setBad(Object.fromEntries(fields.map(k => [k.split(".")[0], "Isian ini ditolak server. Periksa lagi."])));
        setNote({ ok: false, text: res.status === 401 ? "Sesi portal habis. Muat ulang halaman lalu masukkan kunci akses lagi." : (d.error ?? `Gagal (${res.status}).`) });
      }
    } catch {
      setNote({ ok: false, text: "Tidak tersambung ke server. Cek internet lalu coba lagi; isianmu masih ada." });
    }
    setBusy(false);
  }
  const errOf = (k: string) => bad[k] ? <small className={css.bad} id={"err-" + k}>{bad[k]}</small> : null;
  const inv = (k: string) => ({ "aria-invalid": bad[k] ? true : undefined, "aria-describedby": bad[k] ? "err-" + k : undefined });

  return <article className={css.article}>
    <p className="eyebrow">Alat tim · tersambung ke Notion</p>
    <h1>Input data ke Katalog</h1>
    <p className={css.lead}>Satu formulir = satu bahan. Simpan dulu file di folder Drive milikmu, arsipkan tautannya di web.archive.org/save, lalu isi formulir ini. Baris langsung masuk ke <a href={notion.katalogUrl} target="_blank" rel="noopener noreferrer">Katalog Data ANKARA</a>.</p>
    <div className={css.split}>
      <form noValidate className={`card ${css.col}`} onSubmit={e => { e.preventDefault(); void submit(e.currentTarget); }}>
        <label className="field">Judul singkat *<input name="judul" required maxLength={200} {...inv("judul")}/>{errOf("judul")}</label>
        <div className={css.two}>
          <label className="field">Kontributor *<select name="kontributor" required>{members.map(m => <option key={m.name}>{m.name}</option>)}</select></label>
          <label className="field">Jenis *<select name="jenis" required>{katalog.jenis.map(j => <option key={j}>{j}</option>)}</select></label>
          <label className="field">Provinsi *<select name="provinsi" required>{katalog.provinsi.map(j => <option key={j}>{j}</option>)}</select></label>
          <label className="field">Tanggal data *<input name="tanggal" type="date" required {...inv("tanggal")}/>{errOf("tanggal") ?? <small>Tanggal kejadian/terbit.</small>}</label>
        </div>
        <label className="field">Wilayah detail<input name="wilayah" maxLength={200} placeholder="mis. Kab. Merauke, DAS Batang Kuranji"/></label>
        <fieldset className={css.checks} {...inv("aspek")}><legend>Aspek * (boleh lebih dari satu)</legend>
          {katalog.aspek.map(a => <label key={a}><input type="checkbox" name="aspek" value={a}/> {a}</label>)}{errOf("aspek")}</fieldset>
        <label className="field">Link sumber *<input name="sumber" type="text" inputMode="url" required placeholder="https://…" {...inv("sumber")}/>{errOf("sumber")}</label>
        <div className={css.two}>
          <label className="field">Link arsip<input name="arsip" type="text" inputMode="url" placeholder="https://web.archive.org/…" {...inv("arsip")}/>{errOf("arsip")}</label>
          <label className="field">Link file Drive<input name="file" type="text" inputMode="url" placeholder="https://drive.google.com/…" {...inv("file")}/>{errOf("file")}</label>
        </div>
        <label className="field">Label sementara *<select name="label" required defaultValue={katalog.label[2]}>{katalog.label.map(j => <option key={j}>{j}</option>)}</select></label>
        <label className="field">Alasan label *<textarea name="alasan" required maxLength={500} rows={2} {...inv("alasan")}/>{errOf("alasan")}</label>
        <label className={css.inline}><input type="checkbox" name="rawan"/> Rawan dihapus (takedown)</label>
        <label className={css.inline}><input type="checkbox" name="sensitif"/> Konten sensitif (kekerasan grafis, korban, anak)</label>
        <label className="field">Catatan<textarea name="catatan" maxLength={1000} rows={2}/></label>
        <p role="status" aria-live="polite" className={note ? (note.ok ? css.ok : css.bad) : ""}>{note?.text}</p>
        <button className="btn primary" disabled={busy}><Send size={18} aria-hidden="true"/>{busy ? "Menyimpan…" : "Simpan ke Katalog"}</button>
      </form>
      <section className={`card ${css.col}`}>
        <h2>50 baris terbaru</h2>
        {err && <p className={css.bad}>{err}</p>}
        {!rows && !err && <p className={css.muted}>Memuat…</p>}
        {rows && <ul className={css.list}>{rows.map(r => <li key={r.id}>
          <a href={r.url} target="_blank" rel="noopener noreferrer">{r.judul || "(tanpa judul)"}</a>
          <small>{r.kontributor} · {r.jenis} · {r.provinsi} · {r.label.split(" ")[0] || "–"} · <b>{r.status}</b></small>
        </li>)}</ul>}
      </section>
    </div>
  </article>;
}

type DriveMember = { anggota: string; folder: string; total: number; perType: { jenis: string; jumlah: number; folder: string }[] };
// Target sprint totalitas 21–23 Des (sama dengan Data Science Hub di Notion)
const targets: Record<string, Record<string, number>> = {
  Riyan: { "01 Jurnal & Laporan": 25, "02 Data Tabel": 5, "03 Berita": 55, "04 Media Sosial": 33, "05 Citra & Peta": 5 },
  Fadil: { "01 Jurnal & Laporan": 22, "02 Data Tabel": 15, "03 Berita": 43, "04 Media Sosial": 23, "05 Citra & Peta": 5 },
};
const sum = (o?: Record<string, number>) => o ? Object.values(o).reduce((a, b) => a + b, 0) : 0;

function Drive() {
  const [data, setData] = useState<DriveMember[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { fetch("/api/drive").then(async r => { const d = await r.json(); if (!r.ok) throw Error(d.error); setData(d.members); }).catch(e => setErr(e.message)); }, []);
  return <article className={css.article}>
    <p className="eyebrow">Alat tim · tersambung ke Google Drive (baca saja)</p>
    <h1>Pelacak folder Drive</h1>
    <p className={css.lead}>Jumlah file di folder 03 Database per anggota dan jenis data, dibandingkan dengan target sprint totalitas 21–23 Des (±231 bahan, 38 provinsi). Berita dan media sosial yang hanya disimpan sebagai link tidak terhitung di sini; cek juga Katalog Data. Angka dihitung langsung dari Drive setiap kali halaman dibuka.</p>
    {err && <p className={css.bad}>{err}</p>}
    {!data && !err && <p className={css.muted}>Memuat…</p>}
    <div className={css.grid}>
      {data?.map(m => <section key={m.anggota} className="card">
        <h2><a href={m.folder} target="_blank" rel="noopener noreferrer">{m.anggota} ↗</a> <span className={css.muted}>· {m.total}{targets[m.anggota] ? ` / ${sum(targets[m.anggota])}` : ""} file</span></h2>
        {m.perType.length === 0 && <p className={css.muted}>Belum ada subfolder.</p>}
        {m.perType.map(t => { const goal = targets[m.anggota]?.[t.jenis]; const pct = goal ? Math.min(100, Math.round(t.jumlah / goal * 100)) : null;
          return <div key={t.jenis} className={css.meter}>
            <p><a href={t.folder} target="_blank" rel="noopener noreferrer">{t.jenis}</a><span className="mono">{t.jumlah}{goal ? ` / ${goal}` : ""}</span></p>
            {pct !== null && <div className={css.track} role="img" aria-label={`${pct}% dari target`}><div style={{ width: `${pct}%` }}/></div>}
          </div>; })}
      </section>)}
    </div>
  </article>;
}

function Status() {
  const [s, setS] = useState<null | { target: string; portal: { notion: boolean; drive: boolean; serviceEmail: string | null }; app: Record<string, unknown> }>(null);
  useEffect(() => { fetch("/api/status").then(r => r.json()).then(setS).catch(() => {}); }, []);
  const Item = ({ ok, label, hint }: { ok: boolean; label: string; hint: string }) =>
    <li className={css.stat}><span className={ok ? "s-aktif" : "s-butuh"}>{ok ? "● Tersambung" : "○ Belum"}</span><div><b>{label}</b><small>{hint}</small></div></li>;
  const integrations = (s?.app?.integrations ?? {}) as Record<string, boolean>;
  return <article className={css.article}>
    <p className="eyebrow">Alat tim</p>
    <h1>Status integrasi</h1>
    <p className={css.lead}>Hanya menunjukkan apakah sudah dikonfigurasi. Nilai rahasia tidak pernah ditampilkan.</p>
    {!s ? <p className={css.muted}>Memuat…</p> : <div className={css.grid}>
      <section className="card"><h2>Portal</h2><ul className={css.list}>
        <Item ok={s.portal.notion} label="Notion (Katalog Data)" hint="NOTION_TOKEN + halaman Data Science Hub dibagikan ke integrasi"/>
        <Item ok={s.portal.drive} label="Google Drive (baca)" hint={s.portal.serviceEmail ? `Bagikan folder 03 Database ke ${s.portal.serviceEmail} sebagai Viewer` : "GOOGLE_SERVICE_ACCOUNT_JSON"}/>
      </ul></section>
      <section className="card"><h2>Aplikasi · <span className="mono" style={{ fontSize: 14 }}>{s.target}</span></h2><ul className={css.list}>
        <Item ok={s.app?.status === "ok"} label="API hidup" hint={`GET /api/health → ${String(s.app?.status ?? "–")}`}/>
        <Item ok={!!integrations.supabase} label="Supabase" hint="NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY"/>
        <Item ok={!!integrations.gemini} label="Gemini" hint="GEMINI_API_KEY, ANKARA_GEMINI_MODEL"/>
        <Item ok={!!integrations.roles} label="Peran staf" hint="ANKARA_EDITOR_ID, ANKARA_MODERATOR_ID, ANKARA_REVIEWER_ID, ANKARA_ADMIN_ID"/>
      </ul></section>
    </div>}
  </article>;
}
