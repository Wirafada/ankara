"use client";

import Link from "next/link";
import { useState } from "react";
import { KeyRound } from "lucide-react";
import Space from "../../guest/Space";
import { useMessages } from "../../ui/locale";
import { accounts, accountsEnabled } from "../../ui/account";
import css from "../auth.module.css";

/** Lupa kata sandi: kirim tautan atur ulang. Pesan sama untuk email terdaftar atau tidak (tidak membocorkan akun). */
export default function Forgot() {
  const m = useMessages(), a = m.account, t = m.auth;
  const [busy, lock] = useState(false);
  const [sent, done] = useState(false);
  const [error, fail] = useState(false);
  async function submit(form: HTMLFormElement) {
    const sb = accounts();
    if (!sb || busy) return;
    lock(true); fail(false);
    const email = String(new FormData(form).get("email")).trim();
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/auth/reset" });
    lock(false);
    if (error && error.status === 429) fail(true); else done(true);
  }
  return <Space>
    <div className={css.wrap}>
      <div className={css.card} data-reveal>
        <span className={css.badge} aria-hidden="true"><KeyRound size={22}/></span>
        <small>{a.tag}</small>
        <h1>{t.forgotTitle}</h1>
        {!accountsEnabled ? <p>{a.off}</p> : sent ? <p role="status" data-ok className={css.note}>{t.forgotSent}</p> : <>
          <p className={css.lead}>{t.forgotLead}</p>
          <form onSubmit={e => { e.preventDefault(); void submit(e.currentTarget); }}>
            <label>{a.email}<input name="email" type="email" autoComplete="email" required/></label>
            <button className={css.submit} disabled={busy}>{busy ? a.busy : t.forgotSend}</button>
          </form>
          <p role="status" aria-live="polite" className={css.note}>{error ? t.tooMany : ""}</p>
        </>}
        <Link className={css.alt} href="/auth/login">← {t.backLogin}</Link>
      </div>
    </div>
  </Space>;
}
