"use client";
/**
 * Peta interaktif 3 level (desain "02 Peta interaktif"): Indonesia → pulau → provinsi.
 * Tiap aspek punya warna skala, ikon pin, adegan dan baris data sendiri. Klik provinsi membuka profil daerah.
 */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Locate, ZoomIn, ZoomOut } from "lucide-react";
import Menu from "../guest/Menu";
import { usePrefs } from "../ui/prefs";
import { useT } from "../ui/locale";
import { track } from "../ui/history";
import "../../../public/aset/tema/theme.css";
import {
  ASPECTS, ICON, IUCN, STATUS_COLOR, animalOf, aspect as findAspect, health, islands, level, provinces, type Aspect, type Province,
} from "./data";
import { AnimalArt, AspectIcon, Live, Sample, Scene, Status } from "./ui";
import { liveAspect, liveCount, liveOf, useLive } from "./live";
import css from "./atlas.module.css";

type Box = [number, number, number, number];
const RATIO = 960 / 440;
const FULL: Box = [0, -35, 960, 405];

function fit([x0, y0, x1, y1]: Box, pad: number, min: number): Box {
  let w = Math.max(x1 - x0 + pad * 2, min), h = Math.max(y1 - y0 + pad * 2, min / RATIO);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (w / h > RATIO) h = w / RATIO; else w = h * RATIO;
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
}
const union = (list: Province[]): Box => list.reduce<Box>((b, p) =>
  [Math.min(b[0], p.box[0]), Math.min(b[1], p.box[1]), Math.max(b[2], p.box[2]), Math.max(b[3], p.box[3])], [1e9, 1e9, -1e9, -1e9]);

/** Animasi viewBox yang halus (dimatikan bila pengguna memilih kurangi gerak). */
function useTween(target: Box) {
  const [box, set] = useState<Box>(target);
  const from = useRef(box);
  useEffect(() => {
    const start = from.current;
    if (start.every((v, i) => v === target[i])) return;
    if (document.hidden || document.documentElement.classList.contains("lite") || matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "kurang") {
      from.current = target; queueMicrotask(() => set(target)); return;
    }
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 550), e = 1 - Math.pow(1 - p, 3);
      const b = start.map((v, i) => v + (target[i] - v) * e) as Box;
      from.current = b; set(b);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return box;
}

export default function MapView() {
  useLive();
  const t = useT("atlas");
  const { mode } = usePrefs();
  const [k, setK] = useState<Aspect>("hutan");
  const [island, setIsland] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [zoom, setZoom] = useState<1 | 2 | 3>(1);

  // Baca ?aspek=…&wilayah=… (nama atau slug) sekali saat dibuka.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const a = q.get("aspek"), w = q.get("wilayah");
    const p = w ? provinces.find(x => x.slug === w || x.name === w) : undefined;
    queueMicrotask(() => {
      if (a && findAspect(a)) setK(a as Aspect);
      if (p) { setIsland(p.island); setSel(p.slug); setZoom(3); }
    });
  }, []);
  // Tulis kembali ke alamat supaya bisa dibagikan.
  useEffect(() => {
    const q = new URLSearchParams({ aspek: k });
    if (sel) q.set("wilayah", sel);
    history.replaceState(null, "", "/peta?" + q);
  }, [k, sel]);

  const A = findAspect(k)!;
  const prov = sel ? provinces.find(p => p.slug === sel) ?? null : null;
  useEffect(() => {
    if (prov) void track("view", { ref: "region:" + prov.slug, title: prov.name, url: "/daerah/" + prov.slug, meta: { type: "region", aspect: k } });
  }, [prov, k]);

  const target = useMemo<Box>(() => {
    if (zoom === 3 && prov) return fit(prov.box as Box, 24, 170);
    if (zoom >= 2 && island) return fit(union(provinces.filter(p => p.island === island)), 18, 170);
    return FULL;
  }, [zoom, prov, island]);
  const [x0, y0, x1, y1] = useTween(target);
  const s = (x1 - x0) / 960; // 1 = seluruh Indonesia, makin kecil makin dekat

  const pick = (p: Province) => {
    if (zoom === 1) { setIsland(p.island); setSel(p.slug); setZoom(2); }
    else { setIsland(p.island); setSel(p.slug); setZoom(3); }
  };
  const zoomIn = () => {
    if (zoom === 1) { const p = prov ?? provinces.find(x => x.slug === "kalimantan-tengah")!; setIsland(p.island); setSel(p.slug); setZoom(2); }
    else if (zoom === 2) { const p = prov ?? provinces.find(x => x.island === island)!; setSel(p.slug); setZoom(3); }
  };
  const zoomOut = () => { if (zoom === 3) setZoom(2); else if (zoom === 2) { setZoom(1); setSel(null); } };
  const reset = () => { setZoom(1); setSel(null); setIsland(null); };
  const goLevel = (z: 1 | 2 | 3) => {
    if (z === 1) return reset();
    const p = prov ?? provinces.find(x => x.island === island) ?? provinces.find(x => x.slug === "kalimantan-tengah")!;
    setIsland(p.island);
    if (z === 3) setSel(p.slug);
    setZoom(z);
  };

  // Kejadian masih data contoh: jangan tampil di samping skor langsung karena isinya bisa bertentangan.
  const pins = liveCount(k) >= provinces.length ? [] : A.events.map(([slug, text]) => ({ p: provinces.find(x => x.slug === slug)!, text })).filter(x => x.p);
  const visible = zoom === 1 ? provinces : provinces.filter(p => p.island === island);
  const ranked = [...visible].sort((a, b) => health(a.slug, k) - health(b.slug, k));
  const animal = prov ? animalOf(prov.slug) : undefined;
  const showAnimals = k === "satwa" || zoom >= 2;
  const lvl = (slug: string) => level(100 - health(slug, k));

  return <main data-mode={mode} className={css.page}>
    <Menu/>
    <div className={css.head}>
      <div>
        <span className={css.tag}>{t("mapTag")}</span>
        <h1>{t("mapPageTitle")}</h1>
        <p className={css.muted}>{t("mapPageLead")}</p>
      </div>
    </div>

    <div className={css.tabs} role="group" aria-label={t("aspect")} style={{ marginBottom: 12 }}>
      {ASPECTS.map(a => <button key={a.key} type="button" className={css.pill} aria-pressed={a.key === k} onClick={() => setK(a.key)}>
        <AspectIcon k={a.key} size={18}/>{a.label}</button>)}
    </div>

    <div className={css.atlas}>
      <div>
        <div className={css.mapBox} style={k === "air" ? { background: "color-mix(in srgb,#2E9AB0 28%,var(--sea))" } : undefined}>
          <svg className={css.map} viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} role="group" aria-label={t("mapAria", { aspect: A.label })}>
            <defs>
              <pattern id="pola-air" width="24" height="12" patternUnits="userSpaceOnUse"><path d="M0 8 Q6 2 12 8 T24 8" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1"/></pattern>
              <pattern id="pola-cuaca" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M4 2l-3 7M13 9l-3 7" stroke="#5B96D1" strokeOpacity=".3" strokeWidth="1"/></pattern>
              <pattern id="pola-hutan" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M7 3l-3 7h6z" fill="#1d4a2c" fillOpacity=".25"/></pattern>
            </defs>
            {(k === "air" || k === "cuaca") && <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill={`url(#pola-${k})`}/>}
            {provinces.map(p => {
              const on = zoom === 1 || p.island === island;
              const v = health(p.slug, k);
              return <path key={p.slug} d={p.d} className={`${css.prov} ${on ? "" : css.dim}`} tabIndex={on ? 0 : -1} role="button"
                aria-label={`${p.name}: ${t(`status.${lvl(p.slug)}`)}, ${v}/100`} aria-pressed={sel === p.slug}
                fill={STATUS_COLOR[lvl(p.slug)]} stroke={sel === p.slug ? "var(--ink)" : "var(--surface)"} strokeWidth={(sel === p.slug ? 2.2 : .7) * s}
                onClick={() => pick(p)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(p); } }}>
                <title>{`${p.name}: ${t(`status.${lvl(p.slug)}`)} (${v})`}</title>
              </path>;
            })}
            {k === "hutan" && visible.map(p => <path key={"h" + p.slug} d={p.d} fill="url(#pola-hutan)" pointerEvents="none"/>)}
            {zoom >= 2 && visible.map(p => <text key={p.slug} className={css.label} x={p.cx} y={p.cy + (showAnimals ? (zoom === 3 ? 38 : 26) * s : 0)} textAnchor="middle"
              style={{ fontSize: 15 * s, strokeWidth: 4 * s }}>{p.name.replace("Kepulauan ", "Kep. ").replace("Sulawesi ", "Sul. ").replace("Kalimantan ", "Kal. ")}</text>)}
            {showAnimals && visible.map(p => {
              const a = animalOf(p.slug); if (!a) return null;
              const r = (zoom === 3 ? 22 : 13) * s;
              return <g key={"a" + p.slug} transform={`translate(${p.cx} ${p.cy - (zoom >= 2 ? 6 * s : 0)})`} pointerEvents="none" aria-hidden="true">
                <circle r={r} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.2 * s} strokeDasharray={`${2 * s} ${2 * s}`}/>
                {a.art
                  ? <image href={`/aset/satwa/${a.art}-terang.png`} x={-r * 1.25} y={-r * .85} width={r * 2.5} height={r * 1.7}/>
                  : <text textAnchor="middle" dy=".35em" style={{ font: `700 ${r * 1.05}px var(--font-judul)`, fill: "var(--ink)" }}>{a.name[0]}</text>}
              </g>;
            })}
            {pins.filter(({ p }) => zoom === 1 || p.island === island).map(({ p, text }) => {
              const r = 10 * s, dx = 16 * s;
              return <g key={"p" + p.slug} className={css.pin} transform={`translate(${p.cx + dx} ${p.cy - dx})`} onClick={() => pick(p)}>
                <title>{`${p.name}: ${text}`}</title>
                <circle r={r} fill={STATUS_COLOR[Math.max(3, lvl(p.slug))]} strokeWidth={1.5 * s}/>
                <path d={ICON[k]} transform={`translate(${-r * .6} ${-r * .6}) scale(${r * 1.2 / 24})`} fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
                {zoom >= 2 && <text className={css.label} x={r + 4 * s} dy=".35em" style={{ fontSize: 13 * s, strokeWidth: 4 * s }}>{text}</text>}
              </g>;
            })}
          </svg>

          <nav className={css.crumbs} aria-label={t("crumbs")}>
            <button type="button" onClick={reset}>Indonesia</button>
            {island && zoom >= 2 && <>›<button type="button" onClick={() => setZoom(2)}>{island}</button></>}
            {prov && zoom === 3 && <>›<span aria-current="location">{prov.name}</span></>}
          </nav>
          <div className={css.tools}>
            <button type="button" onClick={zoomIn} disabled={zoom === 3} aria-label={t("zoomIn")}><ZoomIn size={20} aria-hidden="true"/></button>
            <button type="button" onClick={zoomOut} disabled={zoom === 1} aria-label={t("zoomOut")}><ZoomOut size={20} aria-hidden="true"/></button>
            <button type="button" onClick={reset} aria-label={t("zoomReset")}><Locate size={20} aria-hidden="true"/></button>
          </div>
          <div className={css.levels} role="group" aria-label={t("level")}>
            {([1, 2, 3] as const).map(z => <button key={z} type="button" aria-pressed={zoom === z}
              onClick={() => goLevel(z)}>
              {t(`levels.${z}`)}</button>)}
          </div>
        </div>
        <div className={css.legend} style={{ marginTop: 10 }}>
          <b style={{ marginRight: 8 }}>{A.legend}:</b>
          {STATUS_COLOR.map((c, i) => <span key={c}><i style={{ background: c }}/>{t(`status.${i}`)}</span>)}
          {liveCount(k) >= provinces.length ? <Live sources={liveAspect(k).src} cov={liveAspect(k).cov}/> : <Sample/>}
          {liveCount(k) > 0 && liveCount(k) < provinces.length && <span style={{ flexBasis: "100%", fontSize: 13 }}>{t("liveSome", { n: liveCount(k), sources: liveAspect(k, 1).src.join(", ") })}</span>}
        </div>
        {zoom === 1 && <div className={`${css.tabs} ${css.wrap}`} role="group" aria-label={t("islands")} style={{ marginTop: 12 }}>
          {islands.map(i => <button key={i} type="button" className={css.pill} onClick={() => { setIsland(i); setSel(null); setZoom(2); }}>{i}</button>)}
        </div>}
      </div>

      <aside className={css.side} aria-live="polite">
        <div className={css.scene}>
          <Scene k={k}/>
          <span className={css.tag} style={{ color: "#fff", opacity: .85 }}>{zoom === 3 && prov ? prov.island : zoom === 2 ? t("levels.2") : t("levels.1")}</span>
          <h2>{zoom === 3 && prov ? prov.name : zoom === 2 && island ? island : "Indonesia"}</h2>
          <span style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}><AspectIcon k={k} color="#fff" size={18}/>{A.label}</span>
        </div>

        {zoom === 3 && prov ? <>
          <div className={css.panel}>
            <div className={css.cardTop}><span className={css.tag}>{A.label}</span><Status level={lvl(prov.slug)}/></div>
            <p style={{ font: "700 34px/1.2 var(--font-judul)", margin: "6px 0" }}>{health(prov.slug, k)}<span className={css.muted} style={{ fontSize: 15 }}> / 100</span> {(() => { const c = liveOf(prov.slug, k); return c ? <Live sources={c.src} cov={c.cov}/> : <Sample/>; })()}</p>
            {!liveOf(prov.slug, k) && <dl className={css.rows}>{A.rows(100 - health(prov.slug, k)).map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>}
            {pins.find(x => x.p.slug === prov.slug) && <p style={{ marginTop: 10 }}><b>{t("event")}:</b> {pins.find(x => x.p.slug === prov.slug)!.text} <Sample/></p>}
          </div>
          <div className={css.panel}>
            <span className={css.tag}>{t("otherAspects")}</span>
            <div className={css.mini} style={{ marginTop: 8 }}>
              {ASPECTS.filter(a => a.key !== k).map(a => <a key={a.key} href={"#" + a.key} onClick={e => { e.preventDefault(); setK(a.key); }}
                style={{ borderLeft: `5px solid ${STATUS_COLOR[level(100 - health(prov.slug, a.key))]}` }}>
                <span>{a.short}</span><b>{health(prov.slug, a.key)}</b></a>)}
            </div>
          </div>
          {animal && <Link prefetch={false} href={"/satwa/" + animal.id} className={`${css.panel} ${css.animal}`}>
            <AnimalArt a={animal}/>
            <span><span className={css.tag}>{t("guardian")}</span><h3>{animal.name}</h3>
              <i className={css.muted}>{animal.latin}</i><br/><small>{IUCN[animal.iucn]}</small></span>
          </Link>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <Link prefetch={false} className={css.pill} href={"/daerah/" + prov.slug}>{t("openProfile")} <ArrowRight size={16} aria-hidden="true"/></Link>
            <Link prefetch={false} className={css.pill} href={"/bidang/" + k}>{t("openField", { aspect: A.short })}</Link>
          </div>
        </> : <>
          <div className={css.panel}>
            <span className={css.tag}>{zoom === 2 ? t("rankIsland") : t("rankTitle")}</span>
            <ol className={css.rank} style={{ marginTop: 8 }}>
              {ranked.slice(0, zoom === 2 ? 10 : 6).map((p, i) => <li key={p.slug}>
                <button type="button" onClick={() => { setIsland(p.island); setSel(p.slug); setZoom(3); }}>
                  <span className={css.muted}>{i + 1}</span>
                  <span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 3, background: STATUS_COLOR[lvl(p.slug)], marginRight: 8 }}/>{p.name}</span>
                  <b>{health(p.slug, k)}</b>
                </button></li>)}
            </ol>
          </div>
          <div className={css.panel}>
            {pins.length > 0 && <><span className={css.tag}>{t("events")}</span> <Sample/>
            <ul className={css.signs} style={{ margin: "8px 0 10px" }}>
              {pins.map(({ p, text }) => <li key={p.slug}><AspectIcon k={k} size={18}/><span><b>{p.name}</b> · {text}</span></li>)}
            </ul></>}
            <p className={css.hint}>{t("mapHint")}</p>
          </div>
        </>}
      </aside>
    </div>
  </main>;
}
