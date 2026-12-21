"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogIn, UserPlus } from "lucide-react";
import Space from "../guest/Space";
import { useMessages } from "../ui/locale";
import { accounts, accountsEnabled } from "../ui/account";
import PasswordField from "./PasswordField";
import css from "./auth.module.css";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const m = useMessages(), a = m.account, t = m.auth;
  const router = useRouter();
  const [busy, lock] = useState(false);
  const [note, say] = useState<{ ok: boolean; text: string } | null>(null);
  const signup = mode === "signup";

  async function submit(form: HTMLFormElement) {
    const sb = accounts();
    if (!sb || busy) return;
    lock(true); say(null);
    const data = new FormData(form);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    try {
      if (signup) {
        const { data: res, error } = await sb.auth.signUp({
          email, password,
          options: {
            data: { display_name: String(data.get("name")).trim().slice(0, 40) },
            emailRedirectTo: location.origin + "/auth/callback",
          },
        });
        if (error) throw error;
        if (res.session) router.push("/profil");
        else { form.reset(); say({ ok: true, text: a.check }); }
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/profil");
      }
    } catch {
      say({ ok: false, text: signup ? a.signupFailed : a.failed });
    } finally {
      lock(false);
    }
  }

  return <Space>
    <div className={css.wrap}>
      <div className={css.card} data-reveal>
        <span className={css.badge} aria-hidden="true">{signup ? <UserPlus size={22}/> : <LogIn size={22}/>}</span>
        <small>{a.tag}</small>
        <h1>{signup ? a.signup : a.login}</h1>
        {!accountsEnabled ? <>
          <p>{a.off}</p>
          <Link className={css.alt} href="/profil">{a.guest} →</Link>
        </> : <>
          <form onSubmit={e => { e.preventDefault(); void submit(e.currentTarget); }}>
            {signup && <label>{a.name}<input name="name" autoComplete="nickname" maxLength={40} required/></label>}
            <label>{a.email}<input name="email" type="email" autoComplete="email" required/></label>
            <PasswordField label={a.password} name="password" autoComplete={signup ? "new-password" : "current-password"}
              hint={signup ? a.passwordHint : undefined}/>
            {!signup && <Link className={css.forgot} href="/auth/lupa">{t.forgot}</Link>}
            {signup && <label className={css.check}><input type="checkbox" required/> {a.consent}</label>}
            <button className={css.submit} disabled={busy}>{busy ? a.busy : signup ? a.submitSignup : a.submitLogin}</button>
          </form>
          <p role="status" aria-live="polite" data-ok={note?.ok || undefined} className={css.note}>{note?.text}</p>
          <Link className={css.alt} href={signup ? "/auth/login" : "/auth/signup"}>{signup ? a.toLogin : a.toSignup}</Link>
          <Link className={css.alt} href="/profil">{a.guest} →</Link>
        </>}
      </div>
    </div>
  </Space>;
}
