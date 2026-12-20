"use client";

import { useState } from "react";
import { KeyRound, Lock as LockIcon } from "lucide-react";
import { project } from "@config";
import ThemeButton from "./ThemeButton";
import css from "./lock.module.css";

export default function Lock({ ready }: { ready: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function unlock(form: HTMLFormElement) {
    setBusy(true); setError("");
    const key = String(new FormData(form).get("key") ?? "");
    const res = await fetch("/api/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key }) })
      .catch(() => null);
    if (res?.ok) { location.reload(); return; }
    const data = await res?.json().catch(() => null);
    setError(data?.error ?? "Tidak bisa terhubung ke server.");
    setBusy(false);
  }

  return (
    <main className={css.wrap}>
      <div className={css.box}>
        <div className={css.head}>
          <span className={css.logo}><KeyRound size={24} aria-hidden="true"/></span>
          <div>
            <p className="eyebrow" style={{ margin: 0 }}>{project.name} · {project.longName}</p>
            <h1 className={css.title}>Developer Portal</h1>
          </div>
          <ThemeButton/>
        </div>
        <form className="card" onSubmit={e => { e.preventDefault(); void unlock(e.currentTarget); }}>
          <p className="eyebrow" style={{ color: "var(--acc)", display: "flex", gap: 8, alignItems: "center", margin: 0 }}>
            <LockIcon size={16} aria-hidden="true"/> Referensi terlindungi
          </p>
          <h2 className={css.h2}>Buka dokumentasi & alat tim</h2>
          <p className={css.lead}>Masukkan kunci akses bersama tim untuk melihat spesifikasi endpoint, panduan proyek, input data ke Katalog, dan menjalankan permintaan API secara langsung. Kuncinya ada di halaman Hub Proyek di Notion.</p>
          {!ready && <p role="alert" className={css.warn}>Server belum punya PORTAL_ACCESS_KEY. Pemilik proyek perlu mengisinya di Vercel lalu redeploy.</p>}
          <label className="field">Kunci akses developer
            <input name="key" type="password" autoComplete="current-password" required minLength={16} placeholder="Masukkan kunci akses bersama" disabled={!ready}/>
          </label>
          <p role="status" aria-live="polite" className={css.error}>{error}</p>
          <button className="btn primary" style={{ width: "100%", justifyContent: "center" }} disabled={busy || !ready}>
            {busy ? "Memeriksa…" : "Buka Developer Portal"}
          </button>
        </form>
        <p className={css.foot}>{project.team}</p>
      </div>
    </main>
  );
}
