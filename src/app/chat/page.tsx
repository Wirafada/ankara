"use client";

import Link from "next/link";
import { useState } from "react";
import { createTranslator } from "next-intl";
import messages from "../../../messages/id.json";
import "../../../public/aset/tema/theme.css";
import base from "../daerah/regional.module.css";
import styles from "./chat.module.css";
import { count, lookup } from "./search";

const t = createTranslator({ locale: "id", messages, namespace: "ask" });
const format = new Intl.NumberFormat("id-ID", {maximumFractionDigits: 2});

export default function Ask() {
  const [mode, setMode] = useState("sistem");
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const result = query ? lookup(query) : null;
  const { regional, nav } = messages;
  function run(value: string) {
    setInput(value);
    setQuery(value.trim());
  }
  return (
    <main className={base.page} data-mode={mode}>
      <header>
        <strong>{regional.brand}</strong>
        <Link href="/">← {t("back")}</Link>
        <label>{regional.theme}{" "}
          <select value={mode} onChange={e => setMode(e.target.value)}>
            {Object.entries(regional.modes).map(([key, value]) =>
              <option key={key} value={key}>{value}</option>)}
          </select>
        </label>
      </header>
      <div className={styles.content}>
        <small>{t("tag")}</small>
        <h1>{nav.ask}</h1>
        <p>{t("intro")}</p>
        <section>
          <form onSubmit={e => { e.preventDefault(); run(input); }}>
            <label htmlFor="question">{t("label")}</label>
            <div className={styles.line}>
              <input id="question" type="search" value={input} maxLength={160}
                placeholder={t("placeholder")} onChange={e => {
                  setInput(e.target.value);
                  setQuery("");
                }}/>
              <button className={styles.submit} disabled={!input.trim()}>{t("submit")}</button>
            </div>
          </form>
          <nav aria-label={t("examples")}>
            {(["first", "second", "third"] as const).map(key =>
              <button key={key} type="button" onClick={() => run(t(key))}>{t(key)}</button>)}
          </nav>
          <p>{t("scope", {count})}</p>
        </section>
        <div aria-live="polite" aria-atomic="true">
          {query && (!result ? <p>{t("unsupported")}</p> :
            !result.records.length ? <p>{t("missing")}</p> :
            <section>
              <h2>{t("found", {count:result.records.length})}</h2>
              <p>{t(result.kind)}</p>
              <dl>{result.records.map(row => <div key={row.id}>
                <dt>{row.region} · {row.period} · {row.indicator}</dt>
                <dd>{format.format(row.value)} {row.unit}
                  <a href={row.url} rel="noopener noreferrer" target="_blank"
                    aria-label={[t("source"),row.region,row.period].join(" · ")}>{t("source")} ↗</a>
                </dd>
              </div>)}</dl>
            </section>)}
        </div>
      </div>
    </main>
  );
}
