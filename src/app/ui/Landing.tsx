"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BookOpen, Gavel, HandHeart, Search } from "lucide-react";
import Menu from "../guest/Menu";
import { slugs, useGuest } from "../guest/session";
import { numberLocale, useLocale, useMessages } from "./locale";
import { usePrefs } from "./prefs";
import { ANKARA_AKSARA, toAksara } from "./aksara";
import { accountsEnabled, useAccount } from "./account";
import shapes from "../daerah/provinces.json";
import "../../../public/aset/tema/theme.css";
import base from "../daerah/regional.module.css";
import css from "./landing.module.css";
import Home from "../atlas/Home";

const regions = ["Kalimantan Tengah", "DKI Jakarta", "Jawa Barat"] as const;
const animals = ["harimau", "orangutan", "cendrawasih", "badak", "komodo"] as const;
const flowIcons = [Search, Gavel, HandHeart];
const repo = "https://github.com/Wirafada/ankara";

function Count({ value }: { value: number }) {
  const locale = useLocale();
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, set] = useState(value);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / 1100);
        set(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) frame = requestAnimationFrame(step);
      };
      set(0);
      frame = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);
  return <span ref={ref}>{new Intl.NumberFormat(numberLocale(locale)).format(shown)}</span>;
}

function MiniMap({ region }: { region: string }) {
  return <svg className={css.mini} viewBox="0 0 960 370" aria-hidden="true">
    {Object.entries(shapes).map(([key, d]) =>
      <path key={key} d={d} fill={key === region ? "var(--aksen)" : "var(--land)"} stroke="var(--surface)" strokeWidth="1"/>)}
    {region === "DKI Jakarta" && <circle cx="257" cy="264" r="14" stroke="var(--ink)" fill="none" strokeWidth="3"/>}
  </svg>;
}


/** Lanskap Nusantara: gunung api, sawah berundak, kelapa dan laut. Warna mengikuti mode terang/gelap. */
function Scenery() {
  return <svg className={css.scenery} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <g className={css.sky}>
      <circle className={css.sunBody} cx="930" cy="96" r="30"/>
      <g className={css.moonBody}><circle cx="930" cy="96" r="28"/><circle cx="943" cy="87" r="26" className={css.moonCut}/></g>
      <g className={css.twinkle}>{[[120,40],[260,24],[410,58],[560,30],[700,52],[1060,34],[1130,80],[820,20]].map(([x,y],i)=>
        <circle key={i} cx={x} cy={y} r={i%3?1.6:2.4}/>)}</g>
    </g>
    <path className={css.l1} d="M0 150 L120 120 L210 132 L330 96 L420 112 L520 40 L548 34 L572 42 L690 118 L800 104 L930 132 L1060 110 L1200 128 V220 H0Z"/>
    <path className={css.smokeLine} d="M548 30 c-10 -12 12 -18 2 -32 c-8 -12 10 -16 4 -26" fill="none" strokeWidth="5" strokeLinecap="round"/>
    <path className={css.l2} d="M0 170 Q150 140 300 160 T620 156 T900 150 T1200 160 V220 H0Z"/>
    <g className={css.terraces} fill="none" strokeWidth="3">
      <path d="M40 182 Q170 160 320 176"/><path d="M20 196 Q180 174 360 190"/><path d="M0 210 Q190 188 400 204"/>
    </g>
    <path className={css.seaBody} d="M640 186 Q800 170 960 180 T1200 176 V220 H640Z"/>
    <path className={css.boat} d="M880 184 h56 l-10 10 h-36z M906 184 v-30 l22 26z"/>
    <g className={css.palms}>{[470,505,1150].map((x,i)=><g key={x} transform={`translate(${x} ${178-i*4})`}>
      <path d="M0 0 q4 -30 -2 -56" fill="none" strokeWidth="5" strokeLinecap="round"/>
      <path d="M-2 -56 q-22 -6 -34 8 q16 -4 34 -8 q-10 -20 -30 -18 q20 4 30 18 q14 -20 34 -14 q-20 2 -34 14 q24 -2 32 14 q-14 -10 -32 -14z"/>
    </g>)}</g>
  </svg>;
}

export default function Landing() {
  const { mode } = usePrefs();
  const m = useMessages();
  const l = m.landing;
  const { user } = useAccount();
  return (
    <main data-mode={mode} className={`${base.page} ${css.page}`}>
      <Menu/>

      <div className={css.hero}>
        <div className={css.copy}>
          <small className={css.tag} data-reveal>{l.tag}</small>
          <span className={`aksara ${css.jawa}`} lang="jv" aria-hidden="true" data-reveal>{ANKARA_AKSARA} · {toAksara("Angka Kesehatan Nusantara")}</span>
          <h1 data-reveal style={{ "--delay": ".08s" } as React.CSSProperties}>{l.title}</h1>
          <p className={css.lead} data-reveal style={{ "--delay": ".16s" } as React.CSSProperties}>{l.lead}</p>
          <div className={css.ctas} data-reveal style={{ "--delay": ".24s" } as React.CSSProperties}>
            <Link prefetch={false} href="/peta" className={css.primary}>{l.explore}<ArrowRight aria-hidden="true" size={18}/></Link>
            <Link prefetch={false} href="/chat" className={css.ghost}>{l.ask}</Link>
          </div>
        </div>
        <div className={css.art} role="img" aria-label={l.art}>
          <div className={css.halo}/>
          <div className={css.emblem}/>
          {animals.map((a, i) => <span key={a} className={css.animal} style={{ "--i": i } as React.CSSProperties}>
            <img className={css.light} src={`/aset/satwa/${a}-terang.png`} alt="" width={720} height={480} loading={i < 2 ? "eager" : "lazy"}/>
            <img className={css.dark} src={`/aset/satwa/${a}-gelap.png`} alt="" width={720} height={480} loading="lazy"/>
          </span>)}
        </div>
      </div>

      <Scenery/>

      <dl className={css.stats}>
        {l.stats.map((s, i) => <div key={i} data-reveal style={{ "--delay": `${i * 0.07}s` } as React.CSSProperties}>
          <dt>{s.label}</dt><dd><Count value={m.landing.stats[i].value ?? 0}/></dd>
        </div>)}
      </dl>

      <div className="ankara-home"><Home/></div>

      <div className={css.block}>
        <small className={css.tag} data-reveal>{l.flowTag}</small>
        <h2 data-reveal>{l.flowTitle}</h2>
        <ol className={css.flow}>
          {l.flow.map((step, i) => {
            const Icon = flowIcons[i];
            return <li key={step.title} data-reveal style={{ "--delay": `${i * 0.1}s` } as React.CSSProperties}>
              <span className={css.step}><Icon aria-hidden="true" size={22}/></span>
              <b>{String(i + 1).padStart(2, "0")}</b>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
              <Link prefetch={false} href={step.href}>{step.cta} →</Link>
            </li>;
          })}
        </ol>
      </div>

      <div className={css.block}>
        <div className={css.head}>
          <div><small className={css.tag} data-reveal>{l.readTag}</small><h2 data-reveal>{l.readTitle}</h2></div>
          <Link prefetch={false} href="/entries" data-reveal><BookOpen aria-hidden="true" size={17}/>&nbsp;{l.readAll} →</Link>
        </div>
        <div className={css.cards}>
          {m.guest.notes.map((n, i) => <Link prefetch={false} key={slugs[i]} href={"/entries/" + slugs[i]} className={css.card}
            data-reveal style={{ "--delay": `${i * 0.08}s` } as React.CSSProperties}>
            <small>{n.place}</small>
            <h3>{n.title}</h3>
            <p>{n.body}</p>
            <span className={css.more}>{m.guest.open} →</span>
          </Link>)}
        </div>
      </div>

      <div className={css.block}>
        <small className={css.tag} data-reveal>{l.nearTag}</small>
        <h2 data-reveal>{l.nearTitle}</h2>
        <p data-reveal>{l.nearLead}</p>
        <div className={css.regions}>
          {regions.map((r, i) => <Link prefetch={false} key={r} href={"/peta?wilayah=" + encodeURIComponent(r)} className={css.region}
            data-reveal style={{ "--delay": `${i * 0.08}s` } as React.CSSProperties}>
            <MiniMap region={r}/>
            <span>{r}<ArrowRight aria-hidden="true" size={18}/></span>
          </Link>)}
        </div>
      </div>

      <div className={css.block}>
        <small className={css.tag} data-reveal>{l.labelsTag}</small>
        <h2 data-reveal>{l.labelsTitle}</h2>
        <ul className={css.labels}>
          {(["A", "B", "C", "D"] as const).map((k, i) => <li key={k} data-grade={k} data-reveal
            style={{ "--delay": `${i * 0.07}s` } as React.CSSProperties}>
            <b>{k}</b><div><h3>{m.credibility[k]}</h3><p>{l.labels[k]}</p></div>
          </li>)}
        </ul>
      </div>

      <div className={css.join} data-reveal>
        <div>
          <h2>{l.joinTitle}</h2>
          <p>{l.joinLead}</p>
        </div>
        <div className={css.ctas}>
          {accountsEnabled && !user && <Link prefetch={false} href="/auth/login" className={css.primary}>{l.join}</Link>}
          {user && <Link prefetch={false} href="/profil" className={css.primary}>{m.shell.profile}</Link>}
          <Link prefetch={false} href="/profil" className={css.ghost}>{l.guest}</Link>
        </div>
      </div>

      <footer className={css.foot}>
        <span>{l.footer} <span className="aksara" lang="jv" aria-hidden="true">· {ANKARA_AKSARA}</span></span>
        <span>
          <a href={repo} target="_blank" rel="noopener noreferrer">{l.code} ↗</a>
          <a href={repo + "/blob/main/docs/validasi/METODE.md"} target="_blank" rel="noopener noreferrer">{l.method} ↗</a>
        </span>
      </footer>
    </main>
  );
}
