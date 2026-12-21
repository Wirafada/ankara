"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LockKeyhole } from "lucide-react";
import Space from "../../guest/Space";
import { useMessages } from "../../ui/locale";
import { accounts } from "../../ui/account";
import PasswordField from "../PasswordField";
import css from "../auth.module.css";

/**
 * Atur kata sandi baru. Dibuka dari tautan email "lupa kata sandi" (membawa ?code=…),
 * atau dari profil saat sudah masuk (ganti kata sandi).
 */
export default function Reset() {
  const m = useMessages(), a = m.account, t = m.auth;
  const router = useRouter();
  const [state, set] = useState<"cek" | "siap" | "gagal" | "selesai">("cek");
  const [note, say] = useState("");
  const [busy, lock] = useState(false);
  useEffect(() => {
    const sb = accounts();
    if (!sb) { queueMicrotask(() => set("gagal")); return; }
    const code = new URLSearchParams(location.search).get("code");
    const ready = code ? sb.auth.exchangeCodeForSession(code) : sb.auth.getSession();
    ready.then(({ data, error }) => set(!error && data.session ? "siap" : "gagal")).catch(() => set("gagal"));
  }, []);
  async function submit(form: HTMLFormElement) {
    const sb = accounts();
    if (!sb || busy) return;
    const data = new FormData(form);
    const pw = String(data.get("password")), again = String(data.get("again"));
    if (pw !== again) { say(t.mismatch); return; }
    lock(true); say("");
    const { error } = await sb.auth.updateUser({ password: pw });
    lock(false);
    if (error) say(error.message.toLowerCase().includes("different") ? t.samePassword : t.resetFailed);
    else { set("selesai"); setTimeout(() => router.push("/profil"), 1800); }
  }
  return <Space>
    <div className={css.wrap}>
      <div className={css.card} data-reveal>
        <span className={css.badge} aria-hidden="true"><LockKeyhole size={22}/></span>
        <small>{a.tag}</small>
        <h1>{t.resetTitle}</h1>
        {state === "cek" && <p role="status">{a.callback}</p>}
        {state === "gagal" && <><p role="alert" className={css.note}>{t.resetInvalid}</p>
          <Link className={css.alt} href="/auth/lupa">{t.forgotSend} →</Link></>}
        {state === "selesai" && <p role="status" data-ok className={css.note}>{t.resetDone}</p>}
        {state === "siap" && <>
          <p className={css.lead}>{t.resetLead}</p>
          <form onSubmit={e => { e.preventDefault(); void submit(e.currentTarget); }}>
            <PasswordField label={t.newPassword} name="password" autoComplete="new-password" hint={a.passwordHint}/>
            <PasswordField label={t.confirmPassword} name="again" autoComplete="new-password"/>
            <button className={css.submit} disabled={busy}>{busy ? a.busy : t.resetSave}</button>
          </form>
          <p role="status" aria-live="polite" className={css.note}>{note}</p>
        </>}
        <Link className={css.alt} href="/auth/login">← {t.backLogin}</Link>
      </div>
    </div>
  </Space>;
}
