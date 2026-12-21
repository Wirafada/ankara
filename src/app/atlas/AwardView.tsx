"use client";
/** Halaman 06 · Papan penghargaan (desain "06 Papan penghargaan"). Peringkat contoh. */
import { useState } from "react";
import { Crown } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import "../../../public/aset/tema/theme.css";
import { animalById } from "./data";
import { BOARDS, BOARD_BASE, BOARD_NAMES, MIX, TIERS } from "./more2";
import { AnimalArt, Sample } from "./ui";
import css from "./atlas.module.css";

const ARTS = ["cendrawasih-kuning-besar", "harimau-sumatra", "komodo"];

export default function AwardView() {
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [board, setBoard] = useState(0);
  const [priv, setPriv] = useState(1);
  const b = BOARDS[board];
  const names = BOARD_NAMES.slice(board * 2).concat(BOARD_NAMES.slice(0, board * 2));
  const fmt = (n: number) => board === 1 ? "Rp" + (n * 25).toLocaleString("id-ID") : n.toLocaleString("id-ID") + " " + b.unit;
  const podium = [1, 0, 2];
  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <header className={css.hero} style={{ background: "linear-gradient(150deg,#1F3F6E,#2C5E9E)", minHeight: 260 }}>
      <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i % 10) * 44 + 20} cy={Math.floor(i / 10) * 44 + 20} r="14" fill="none" stroke="#fff" strokeOpacity=".08" strokeWidth="6"/>)}
      </svg>
      <span className={css.tag} style={{ color: "#fff", opacity: .85 }}>{t("award.tag")}</span>
      <h1>{b.name}</h1><p><i>{b.gloss}</i></p><p>{b.meaning}</p>
    </header>
    <div className={css.cards} role="tablist" aria-label={t("award.pick")} style={{ marginTop: 14 }}>
      {BOARDS.map((x, i) => <button key={x.name} type="button" role="tab" aria-selected={i === board} onClick={() => setBoard(i)} className={css.card}
        style={{ textAlign: "left", font: "inherit", cursor: "pointer", borderColor: i === board ? "#D4A24C" : undefined, borderWidth: 2 }}>
        <b>{x.name}</b><small className={css.muted}>{x.scope.split(" · ")[0]}</small></button>)}
    </div>

    <section className={css.section} aria-label={t("award.top")} style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 14, alignItems: "end" }}>
      {podium.map(i => { const a = animalById(ARTS[i])!; return <article key={i} className={css.panel} style={{ display: "grid", justifyItems: "center", gap: 6, textAlign: "center", minHeight: [300, 260, 230][i] }}>
        {i === 0 && <Crown color="#D4A24C" aria-hidden="true"/>}
        <span className={css.inkNum} style={{ background: ["#D4A24C", "#A7A29A", "#B8743A"][i] }}>{i + 1}</span>
        <AnimalArt a={a}/><b>{names[i]}</b><small className={css.muted}>{TIERS[i]}</small><b style={{ font: "700 22px var(--font-judul)" }}>{fmt(BOARD_BASE[i])}</b>
        <small className={css.muted}>{MIX[(i + board) % 10]}</small></article>; })}
    </section>

    <section className={`${css.section} ${css.panel}`} aria-labelledby="peringkat">
      <div className={css.cardTop}><span id="peringkat" className={css.tag}>{t("award.rows")}</span><small className={css.muted}>DESEMBER 2026 · <Sample/></small></div>
      <ol className={css.rank} start={4} style={{ marginTop: 8 }}>{names.slice(3).map((n, j) => <li key={n}><div style={{ display: "grid", gridTemplateColumns: "28px 1fr auto", gap: 10, alignItems: "center", minHeight: 44 }}>
        <span className={css.muted}>{j + 4}</span><span><b>{n}</b><br/><small className={css.muted}>{TIERS[j + 3]} · {MIX[(j + 3 + board) % 10]}</small></span><b>{fmt(BOARD_BASE[j + 3])}</b></div></li>)}</ol>
    </section>

    <section className={`${css.section} ${css.two}`}>
      <div className={css.panel}><h2 style={{ marginBottom: 10 }}>{t("award.glossary")}</h2>
        {BOARDS.map(x => <div key={x.name} style={{ margin: "10px 0" }}><b>{x.name}</b> <small className={css.muted}>· {x.gloss}</small><p className={css.muted}>{x.meaning}</p><small>{t("award.from")}: {x.scope}</small></div>)}</div>
      <div className={css.panel}><h2 style={{ marginBottom: 6 }}>{t("award.identity")}</h2><p className={css.muted}>{t("award.identityLead")}</p>
        <div role="radiogroup" aria-label={t("award.identity")} style={{ display: "grid", gap: 8, marginTop: 10 }}>
          {[0, 1, 2].map(i => <button key={i} type="button" role="radio" aria-checked={priv === i} onClick={() => setPriv(i)} className={css.card}
            style={{ textAlign: "left", font: "inherit", cursor: "pointer", borderColor: priv === i ? "var(--aksen)" : undefined, borderWidth: 2 }}>
            <b>{t(`award.p${i}`)}</b><small className={css.muted}>{t(`award.p${i}d`)}</small></button>)}</div>
        <p className={css.hint} style={{ marginTop: 10 }}>{t("award.ledger")}</p></div>
    </section>
  </main>;
}
