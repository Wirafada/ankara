"use client";
/**
 * /admin/konten · admin mengelola kaki halaman: platform (Tersedia di), media sosial (Ikuti ANKARA), testimoni (Kata mereka).
 * Keamanan dari RLS Supabase (005_konten_situs.sql): hanya profil ber-role admin yang bisa menulis.
 */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import Menu from "../../guest/Menu";
import { usePrefs } from "../../ui/prefs";
import { useT } from "../../ui/locale";
import { accounts, useAccount } from "../../ui/account";
import "../../../../public/aset/tema/theme.css";
import { SOCIAL_ICON, type SiteItem } from "../../atlas/more2";
import css from "../../atlas/atlas.module.css";

type Row = SiteItem & { consent?: boolean; dirty?: boolean };
const KINDS = ["platform", "social", "testimonial"] as const;
const input = { font: "inherit", borderRadius: 12, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--ink)", padding: "8px 10px", minHeight: 44, width: "100%" } as const;

export default function SiteAdmin() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const { ready, user } = useAccount();
  const [role, setRole] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    const sb = accounts(); if (!sb || !user) return;
    const { data: p } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle();
    setRole(p?.role ?? "user");
    if (p?.role !== "admin") { setRows([]); return; }
    const { data, error } = await sb.from("site_content").select("id,kind,title,subtitle,url,icon,sort,visible,consent").order("kind").order("sort");
    if (error) setMsg(t("admin.noTable")); else setRows((data ?? []) as Row[]);
  }, [user, t]);
  useEffect(() => { queueMicrotask(() => void load()); }, [load]);

  const edit = (i: number, patch: Partial<Row>) => setRows(r => r.map((x, j) => j === i ? { ...x, ...patch, dirty: true } : x));
  const save = async (i: number) => {
    const sb = accounts(); if (!sb) return;
    const { dirty: _d, ...row } = rows[i]; void _d;
    if (row.url && !/^https:\/\//.test(row.url)) { setMsg(t("admin.https")); return; }
    const { error } = row.id ? await sb.from("site_content").update({ ...row, updated_at: new Date().toISOString() }).eq("id", row.id) : await sb.from("site_content").insert(row);
    setMsg(error ? t("admin.fail", { e: error.message }) : t("admin.saved")); if (!error) void load();
  };
  const remove = async (i: number) => {
    const row = rows[i];
    if (!row.id) { setRows(r => r.filter((_, j) => j !== i)); return; }
    if (!confirm(t("admin.confirm", { title: row.title }))) return;
    const { error } = await accounts()!.from("site_content").delete().eq("id", row.id);
    setMsg(error ? t("admin.fail", { e: error.message }) : t("admin.deleted")); if (!error) void load();
  };

  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <div className={css.head}><div><span className={css.tag}>{t("admin.tag")}</span><h1>{t("admin.title")}</h1><p className={css.muted}>{t("admin.lead")}</p></div></div>
    {!ready ? <p>…</p> : !user ? <p className={css.panel}>{t("admin.login")} <Link href="/auth/login">{t("admin.loginLink")}</Link></p>
      : role !== null && role !== "admin" ? <p className={css.panel}>{t("admin.only")}</p> : <>
      {msg && <p role="status" className={css.badge} style={{ background: "#F3D27A" }}>{msg}</p>}
      {KINDS.map(kind => <section key={kind} className={css.section} aria-label={t(`admin.k_${kind}`)}>
        <div className={css.head}><h2>{t(`admin.k_${kind}`)}</h2>
          <button type="button" className={css.pill} onClick={() => setRows(r => [...r, { kind, title: "", subtitle: "", url: "", icon: kind === "social" ? "instagram" : kind === "platform" ? "web" : null, sort: r.filter(x => x.kind === kind).length + 1, visible: true, consent: false, dirty: true }])}>
            <Plus size={16} aria-hidden="true"/>{t("admin.add")}</button></div>
        <div style={{ display: "grid", gap: 10 }}>{rows.map((r, i) => r.kind !== kind ? null : <div key={r.id ?? "n" + i} className={css.panel}
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 10, alignItems: "end", borderColor: r.dirty ? "var(--aksen)" : undefined }}>
          <label><small className={css.muted}>{kind === "testimonial" ? t("admin.who") : t("admin.name")}</small><input style={input} value={r.title} onChange={e => edit(i, { title: e.target.value })} maxLength={120}/></label>
          <label style={{ gridColumn: kind === "testimonial" ? "span 2" : undefined }}><small className={css.muted}>{kind === "testimonial" ? t("admin.quote") : t("admin.sub")}</small>
            <input style={input} value={r.subtitle ?? ""} onChange={e => edit(i, { subtitle: e.target.value })} maxLength={400}/></label>
          {kind !== "testimonial" && <label><small className={css.muted}>{t("admin.url")}</small><input style={input} value={r.url ?? ""} placeholder="https://…" onChange={e => edit(i, { url: e.target.value || null })}/></label>}
          {kind !== "testimonial" && <label><small className={css.muted}>{t("admin.icon")}</small><select style={input} value={r.icon ?? ""} onChange={e => edit(i, { icon: e.target.value })}>
            {Object.keys(SOCIAL_ICON).map(k => <option key={k} value={k}>{k}</option>)}</select></label>}
          <label><small className={css.muted}>{t("admin.sort")}</small><input style={input} type="number" value={r.sort ?? 0} onChange={e => edit(i, { sort: Number(e.target.value) })}/></label>
          <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 44 }}><input type="checkbox" checked={r.visible ?? true} onChange={e => edit(i, { visible: e.target.checked })}/>{t("admin.visible")}</label>
          {kind === "testimonial" && <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 44 }}><input type="checkbox" checked={!!r.consent} onChange={e => edit(i, { consent: e.target.checked })}/>{t("admin.consent")}</label>}
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className={css.pill} disabled={!r.dirty || !r.title.trim()} onClick={() => void save(i)}><Save size={16} aria-hidden="true"/>{t("admin.save")}</button>
            <button type="button" className={css.pill} onClick={() => void remove(i)} aria-label={t("admin.delete")}><Trash2 size={16} aria-hidden="true"/></button></div>
        </div>)}</div>
      </section>)}
      <p className={css.hint} style={{ marginTop: 20 }}>{t("admin.note")}</p>
    </>}
  </main>;
}
