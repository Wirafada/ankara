"use client";
import Link from "next/link";
import { g, messagesForMenu, update, useGuest } from "./session";
import styles from "./space.module.css";

export default function Menu() {
  const {state,error} = useGuest();
  return <>
    <header className={styles.menu}>
      <strong> {messagesForMenu.brand}</strong>
      <Link href="/">{g.home}</Link>
      <Link href="/entries">{g.library}</Link>
      <Link href="/chat">{messagesForMenu.ask}</Link>
      <Link href="/tulis">{g.write}</Link>
      <Link href="/donasi">{g.fund}</Link>
      <Link href="/profil">{g.name} · {g.history}</Link>
      <label>{messagesForMenu.theme}{" "}
        <select value={state.theme} onChange={e=>update({theme:e.target.value as typeof state.theme})}>
          {Object.entries(messagesForMenu.modes).map(([id,label])=>
            <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
    </header>
    {error && <p role="alert">{g.blocked}</p>}
  </>;
}
