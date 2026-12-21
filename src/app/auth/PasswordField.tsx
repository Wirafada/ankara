"use client";

import { useId, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useMessages } from "../ui/locale";
import css from "./auth.module.css";

/** Kolom kata sandi dengan tombol mata untuk menampilkan / menyembunyikan isi. Fokus tetap di kolom. */
export default function PasswordField({ label, name, autoComplete, hint, minLength = 8 }:
  { label: string; name: string; autoComplete: string; hint?: string; minLength?: number }) {
  const t = useMessages().auth;
  const [shown, show] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  return <div className={css.pw}>
    <label htmlFor={id}>{label}</label>
    <div className={css.pwBox}>
      <input ref={input} id={id} name={name} type={shown ? "text" : "password"} minLength={minLength} required
        autoComplete={autoComplete} autoCapitalize="none" autoCorrect="off" spellCheck={false}
        aria-describedby={hint ? id + "-hint" : undefined}/>
      <button type="button" className={css.eye} aria-pressed={shown} aria-controls={id}
        aria-label={shown ? t.hide : t.show} title={shown ? t.hide : t.show}
        onMouseDown={e => e.preventDefault()}
        onClick={() => { show(v => !v); input.current?.focus(); }}>
        {shown ? <EyeOff size={20} aria-hidden="true"/> : <Eye size={20} aria-hidden="true"/>}
      </button>
    </div>
    {hint && <p id={id + "-hint"} className={css.hint}>{hint}</p>}
  </div>;
}
