"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Languages, MonitorSmartphone, Moon, Sun } from "lucide-react";
import Space from "../guest/Space";
import { accentColors, follows, fonts, motifs, resetLook, setPrefs, themes, usePrefs, type Prefs } from "../ui/prefs";
import { useLocale, localeNames, locales, refreshScript, setLocale, useLocaleChoice, useMessages, type Locale } from "../ui/locale";
import { accounts, useAccount } from "../ui/account";
import { ANKARA_AKSARA, toAksara } from "../ui/aksara";
import css from "./settings.module.css";

const fontFamily: Record<(typeof fonts)[number], string> = {
  nusantara: "'Cinzel', Georgia, serif",
  modern: "'Plus Jakarta Sans', system-ui, sans-serif",
  terbaca: "'Atkinson Hyperlegible', system-ui, sans-serif",
  mesin: "'Special Elite', 'Courier Prime', monospace",
};
const modeIcon = { sistem: MonitorSmartphone, terang: Sun, gelap: Moon } as const;

function Switch({ on, label, sub, onChange }: { on: boolean; label: string; sub: string; onChange: (v: boolean) => void }) {
  return <div className={css.switchRow}>
    <span><b>{label}</b><small>{sub}</small></span>
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={css.switch} onClick={() => onChange(!on)}>
      <span aria-hidden="true"/>
    </button>
  </div>;
}

export default function Settings() {
  const m = useMessages();
  const t = m.settings;
  const p = usePrefs();
  const choice = useLocaleChoice();
  const activeLocale = useLocale();
  const { user } = useAccount();
  const [notice, setNotice] = useState("");
  const [trial, setTrial] = useState("");
  const set = (patch: Partial<Prefs>) => setPrefs(patch);

  return <Space>
    <div className={css.wrap}>
      <div className={css.head} data-reveal>
        <small>{t.eyebrow}</small>
        <h1>{t.title}</h1>
        <p>{t.lead}</p>
      </div>

      <section className={css.card} aria-labelledby="st-mode">
        <h2 id="st-mode">{t.mode}</h2>
        <div role="radiogroup" aria-labelledby="st-mode" className={css.modes}>
          {(["sistem", "terang", "gelap"] as const).map(k => {
            const Icon = modeIcon[k];
            const th = themes.find(x => x.id === p.theme) ?? themes[0];
            const [lb, ls, , , , ll] = th.terang, [db, ds, , , , dl] = th.gelap;
            const vars = k === "terang" ? { "--pb": lb, "--ps": ll, "--pc": ls }
              : k === "gelap" ? { "--pb": db, "--ps": dl, "--pc": ds }
              : { "--pb": `linear-gradient(135deg, ${lb} 50%, ${db} 50%)`, "--ps": ll, "--pc": ds };
            return <button key={k} type="button" role="radio" aria-checked={p.mode === k} className={css.mode}
              style={vars as React.CSSProperties} onClick={() => set({ mode: k })}>
              <span className={css.preview} aria-hidden="true"><i/><span><i/><i/><i/></span></span>
              <span className={css.modeLabel}><Icon size={16} aria-hidden="true"/>{t.modes[k]}</span>
            </button>;
          })}
        </div>
      </section>

      <section className={css.card} aria-labelledby="st-theme">
        <h2 id="st-theme">{t.theme}</h2>
        <p className={css.hint}>{t.themeHint}</p>
        <div role="radiogroup" aria-labelledby="st-theme" className={css.themes}>
          {themes.map(th => {
            const name = t.themes[th.id as keyof typeof t.themes];
            return <button key={th.id} type="button" role="radio" aria-checked={p.theme === th.id} className={css.theme}
              onClick={() => set({ theme: th.id })} title={name}>
              <span className={css.swatch} aria-hidden="true">
                <span style={{ background: th.terang[0] }}><i style={{ background: th.terang[1] }}/><i style={{ background: th.aksen }}/></span>
                <span style={{ background: th.gelap[0] }}><i style={{ background: th.gelap[1] }}/><i style={{ background: th.aksen }}/></span>
              </span>
              <span className={css.themeName}>{p.theme === th.id && <Check size={14} aria-hidden="true"/>}{name}</span>
            </button>;
          })}
        </div>

        <h3 id="st-accent">{t.accent}</h3>
        <div role="radiogroup" aria-labelledby="st-accent" className={css.accents}>
          <button type="button" role="radio" aria-checked={p.accent === "tema"} className={css.pill} onClick={() => set({ accent: "tema" })}>
            {t.accentTheme}
          </button>
          {accentColors.map(a => {
            const label = t.accents[a.id as keyof typeof t.accents];
            return <button key={a.id} type="button" role="radio" aria-checked={p.accent === a.id} aria-label={label} title={label}
              className={css.dot} style={{ background: a.c }} onClick={() => set({ accent: a.id })}>
              {p.accent === a.id && <Check size={18} aria-hidden="true"/>}
            </button>;
          })}
        </div>
      </section>

      <section className={css.card} aria-labelledby="st-size">
        <h2 id="st-size">{t.size}</h2>
        <div className={css.sizeRow}>
          <span aria-hidden="true" className={css.aaSmall}>Aa</span>
          <div role="radiogroup" aria-labelledby="st-size" className={css.sizes}>
            {t.sizes.map((label, i) => <button key={label} type="button" role="radio" aria-checked={p.size === i}
              aria-label={label} title={label} onClick={() => set({ size: i })}><span aria-hidden="true"/></button>)}
          </div>
          <span aria-hidden="true" className={css.aaBig}>Aa</span>
        </div>
        <p className={css.hint}>{t.sample}</p>

        <h3 id="st-font">{t.font}</h3>
        <div role="radiogroup" aria-labelledby="st-font" className={css.fonts}>
          {fonts.map(f => <button key={f} type="button" role="radio" aria-checked={p.font === f} className={css.font}
            style={{ fontFamily: fontFamily[f] }} onClick={() => set({ font: f })}>
            <b>Aa</b><span>{t.fonts[f]}</span>
          </button>)}
        </div>

        <h3 id="st-motif">{t.motif}</h3>
        <div role="radiogroup" aria-labelledby="st-motif" className={css.pills}>
          {motifs.map(k => <button key={k} type="button" role="radio" aria-checked={p.motif === k} className={css.pill}
            onClick={() => set({ motif: k })}>{t.motifs[k]}</button>)}
        </div>
      </section>

      <section className={css.card} aria-labelledby="st-lang">
        <h2 id="st-lang"><Languages size={20} aria-hidden="true"/> {t.language}</h2>
        <div role="radiogroup" aria-labelledby="st-lang" className={css.pills}>
          <button type="button" role="radio" aria-checked={choice === "auto"} className={css.pill} onClick={() => setLocale("auto")}>
            {t.auto}
          </button>
          {locales.map((l: Locale) => <button key={l} type="button" role="radio" aria-checked={choice === l} lang={l}
            className={css.pill} onClick={() => setLocale(l)}>{localeNames[l]}</button>)}
        </div>
        {choice === "auto" && <p className={css.hint}>{t.autoHint.replace("{name}", localeNames[activeLocale])}</p>}
      </section>

      <section className={`${css.card} ${css.jawa}`} aria-labelledby="st-aksara">
        <h2 id="st-aksara">{t.aksara}</h2>
        <div className={css.aksaraHero} lang="jv">
          <span className="aksara">{ANKARA_AKSARA} · {toAksara("Angka Kesehatan Nusantara")}</span>
          <small lang="id">ANKARA · Angka Kesehatan Nusantara</small>
        </div>
        <Switch on={p.aksara} label={t.aksaraFull} sub={t.aksaraFullSub}
          onChange={v => { set({ aksara: v }); refreshScript(); }}/>
        <Switch on={p.dual} label={t.dual} sub={t.dualSub} onChange={v => set({ dual: v })}/>
        <label className={css.try}>{t.aksaraTry}
          <input value={trial} maxLength={80} placeholder={t.aksaraTryPlaceholder} onChange={e => setTrial(e.target.value)}/>
        </label>
        {trial.trim() && <p className={`aksara ${css.tryOut}`} lang="jv" aria-live="polite">{toAksara(trial)}</p>}
        <p className={css.hint}>{t.aksaraNote}</p>
      </section>

      <section className={css.card} aria-labelledby="st-follow">
        <h2 id="st-follow">{t.follows}</h2>
        <div className={css.pills}>
          {follows.map(k => {
            const on = p.follows.includes(k);
            return <button key={k} type="button" aria-pressed={on} className={css.pill}
              onClick={() => set({ follows: on ? p.follows.filter(x => x !== k) : [...p.follows, k] })}>
              {on ? "✓" : "+"} {t.followItems[k]}
            </button>;
          })}
        </div>
      </section>

      <section className={css.card} aria-labelledby="st-privacy">
        <h2 id="st-privacy">{t.privacy}</h2>
        <Switch on={p.location} label={t.location} sub={t.locationSub} onChange={v => set({ location: v })}/>
        <Switch on={p.history} label={t.history} sub={t.historySub} onChange={v => set({ history: v })}/>
        <Switch on={p.anon} label={t.anon} sub={t.anonSub} onChange={v => set({ anon: v })}/>
      </section>

      <section className={css.card} aria-labelledby="st-a11y">
        <h2 id="st-a11y">{t.a11y}</h2>
        <div className={css.switchRow}>
          <label htmlFor="render-mode"><b>{t.renderMode[0]}</b></label>
          <select id="render-mode" value={p.render} style={{ minHeight: 44, color: "var(--ink)", background: "var(--surface)" }}
            onChange={e => set({ render: e.target.value as Prefs["render"] })}>
            {["auto", "lite", "full"].map((v, i) => <option key={v} value={v}>{t.renderMode[i + 1]}</option>)}
          </select>
        </div>
        <Switch on={p.motion} label={t.motion} sub={t.motionSub} onChange={v => set({ motion: v })}/>
        <Switch on={p.contrast} label={t.contrast} sub={t.contrastSub} onChange={v => set({ contrast: v })}/>
      </section>

      <section className={css.card} aria-labelledby="st-notify">
        <h2 id="st-notify">{t.notify}</h2>
        {(Object.keys(t.notifyItems) as (keyof typeof t.notifyItems)[]).map(k =>
          <Switch key={k} on={p.notify[k]} label={t.notifyItems[k][0]} sub={t.notifyItems[k][1]}
            onChange={v => set({ notify: { ...p.notify, [k]: v } })}/>)}
        <p className={css.hint}>{t.notifySoon}</p>
      </section>

      <footer className={css.foot}>
        <small>{t.version}</small>
        <span>
          <Link href="/profil" className={css.pill}>{t.profile}</Link>
          <button type="button" className={css.pill} onClick={() => { resetLook(); setNotice(t.resetDone); }}>{t.reset}</button>
          {user && <button type="button" className={`${css.pill} ${css.danger}`}
            onClick={() => void accounts()?.auth.signOut()}>{t.signOut}</button>}
        </span>
        <p role="status" className={css.hint}>{notice}</p>
      </footer>
    </div>
  </Space>;
}
