"use client";
import { Bird, Fish, PawPrint, Squirrel, Turtle } from "lucide-react";
import { useT } from "../ui/locale";
import { ASPECTS, ICON, STATUS_COLOR, type Animal, type Aspect } from "./data";
import css from "./atlas.module.css";

export function AspectIcon({ k, size = 22, color = "currentColor" }: { k: Aspect; size?: number; color?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ICON[k]}/>
  </svg>;
}

/** Penanda data contoh: wajib tampil di samping angka yang belum dari tim data. */
export function Sample() {
  const t = useT("atlas");
  return <span className={css.sample} title={t("sampleHint")}>{t("sample")}</span>;
}

/** Penanda data sungguhan (dari cron ingest + compute-index), dengan sumber dan cakupan di tooltip. */
export function Live({ sources, cov }: { sources: string[]; cov: number }) {
  const t = useT("atlas");
  return <span className={`${css.sample} ${css.live}`} title={t("liveHint", { sources: sources.join(", ") || "-", cov: Math.round(cov * 100) })}>{t("live")} · {Math.round(cov * 100)}%</span>;
}

export function Status({ level }: { level: number }) {
  const t = useT("atlas");
  return <span className={css.badge} style={{ background: STATUS_COLOR[level] }}>{t(`status.${level}`)}</span>;
}

/** Ilustrasi kondisi per aspek. Bentuk sederhana di atas gradasi warna adegan, tanpa gambar berhak cipta. */
export function Scene({ k }: { k: Aspect }) {
  const [a, b] = ASPECTS.find(x => x.key === k)!.scene;
  const id = "sc-" + k;
  const w = "rgba(255,255,255,";
  return <svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a}/><stop offset="1" stopColor={b}/></linearGradient></defs>
    <rect width="400" height="160" fill={`url(#${id})`}/>
    {k === "cuaca" && <g>
      <circle cx="320" cy="42" r="24" fill={w + ".85)"}/>
      {[0, 45, 90, 135, 180, 225, 270, 315].map(r => <path key={r} d="M320 8v-6" stroke={w + ".7)"} strokeWidth="3" strokeLinecap="round" transform={`rotate(${r} 320 42)`}/>)}
      <path d="M210 70h70a20 20 0 0 0-8-38 28 28 0 0 0-52 6 16 16 0 0 0-10 32z" fill={w + ".9)"}/>
      <path d="M60 60h60a16 16 0 0 0-6-31 23 23 0 0 0-43 5 13 13 0 0 0-11 26z" fill={w + ".55)"}/>
      {[220, 238, 256, 274].map((x, i) => <path key={x} d={`M${x} ${80 + (i % 2) * 6}l-6 16`} stroke={w + ".75)"} strokeWidth="3" strokeLinecap="round"/>)}
      <path d="M0 130 Q100 112 200 128 T400 124 V160 H0z" fill={w + ".14)"}/>
      <path d="M0 140 Q120 126 240 140 T400 136" stroke={w + ".35)"} strokeWidth="2" fill="none" strokeDasharray="6 8"/>
    </g>}
    {k === "hutan" && <g>
      <path d="M0 132 H400 V160 H0z" fill="#2a120a" opacity=".55"/>
      {[30, 80, 130, 260, 310, 360].map((x, i) => <path key={x} d={`M${x} ${132}l-18 0 18-${48 + (i % 3) * 10} 18 ${48 + (i % 3) * 10}z`} fill={i > 2 ? "#14301e" : "#1d4a2c"} opacity=".9"/>)}
      <path d="M200 132c22 0 34-14 34-32 0-20-16-30-20-46-9 7-13 16-13 24-6-4-10-11-11-18-11 10-24 24-24 42 0 18 13 30 34 30z" fill="#FFB347"/>
      <path d="M200 132c10 0 16-7 16-16 0-10-8-15-10-23-5 4-7 9-7 13-3-2-5-6-5-9-6 5-11 12-11 20 0 9 7 15 17 15z" fill="#FFE29A"/>
      {[0, 1, 2].map(i => <path key={i} d={`M${206 + i * 6} ${46 - i * 4}c-14-12 8-22-4-36`} stroke={w + ".35)"} strokeWidth={10 - i * 2} fill="none" strokeLinecap="round"/>)}
      <path d="M0 146 Q100 140 200 147 T400 144" stroke="#000" strokeOpacity=".25" strokeWidth="3" fill="none"/>
    </g>}
    {k === "air" && <g>
      {[60, 88, 116].map((y, i) => <path key={y} d={`M0 ${y} Q50 ${y - 12} 100 ${y} T200 ${y} T300 ${y} T400 ${y} V160 H0z`} fill={w + (0.12 + i * 0.08) + ")"}/>)}
      <path d="M300 100c10-8 26-8 34 0-8 8-24 8-34 0zM334 100l10-7v14z" fill={w + ".85)"}/>
      <path d="M90 130c8-6 20-6 26 0-6 6-18 6-26 0zM116 130l8-5v10z" fill={w + ".6)"}/>
      {[[40, 150], [62, 146], [360, 150], [380, 144]].map(([x, y]) => <path key={x} d={`M${x} 160v-${160 - y + 14}q6 4 0 10`} stroke="#FF9E80" strokeWidth="5" fill="none" strokeLinecap="round"/>)}
      {[[200, 40], [222, 30], [240, 46]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill={w + ".6)"}/>)}
      <path d="M170 24s14 15 14 25a14 14 0 0 1-28 0c0-10 14-25 14-25z" fill={w + ".8)"}/>
    </g>}
    {k === "satwa" && <g>
      <path d="M0 120 Q90 80 190 112 T400 96 V160 H0z" fill="#1f140b" opacity=".5"/>
      {[[60, 40], [330, 30], [280, 60]].map(([x, y], i) => <path key={i} d={`M${x} ${y}c20-18 46-8 46 10-20 10-36 8-46-10z`} fill="#3E7A55" opacity=".8"/>)}
      {[[90, 132], [130, 118], [170, 130], [210, 116], [250, 128]].map(([x, y], i) => <g key={i} fill={w + ".75)"} transform={`translate(${x} ${y}) rotate(${-12 + i * 6})`}>
        <ellipse cx="0" cy="4" rx="6" ry="5"/><circle cx="-6" cy="-4" r="2.2"/><circle cx="-2" cy="-7" r="2.2"/><circle cx="3" cy="-7" r="2.2"/><circle cx="7" cy="-4" r="2.2"/>
      </g>)}
      <circle cx="330" cy="104" r="14" fill="none" stroke={w + ".5)"} strokeWidth="2" strokeDasharray="3 4"/>
    </g>}
    {k === "ekonomi" && <g>
      {[[40, 70], [80, 50], [120, 80], [160, 40], [200, 60]].map(([x, h], i) => <rect key={i} x={x} y={140 - h} width="26" height={h} rx="4" fill={w + (0.35 + i * 0.1) + ")"}/>)}
      <path d="M40 90 L93 70 L133 96 L173 56 L213 74 L250 46" stroke="#F1D27A" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M290 140V86h80v54M282 86l48-34 48 34z" fill="none" stroke={w + ".8)"} strokeWidth="4" strokeLinejoin="round"/>
      {[300, 320, 340, 360].map(x => <path key={x} d={`M${x} 96v36`} stroke={w + ".6)"} strokeWidth="5"/>)}
      {[[250, 30], [270, 22]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="10" fill="#F1D27A" stroke="#a6862b" strokeWidth="2"/>)}
      <path d="M0 140H400" stroke={w + ".4)"} strokeWidth="2"/>
    </g>}
    {k === "sosial" && <g>
      {[60, 120, 180, 240, 300, 350].map((x, i) => <g key={x} fill={w + (0.45 + (i % 3) * 0.15) + ")"}>
        <circle cx={x} cy={96 - (i % 2) * 8} r="13"/><path d={`M${x - 24} 160 a24 30 0 0 1 48 0z`} transform={`translate(0 ${-(i % 2) * 8})`}/>
      </g>)}
      <path d="M110 22h78a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-52l-16 14v-14h-10a10 10 0 0 1-10-10V32a10 10 0 0 1 10-10z" fill={w + ".85)"}/>
      <path d="M124 38h50M124 48h32" stroke={a} strokeWidth="4" strokeLinecap="round"/>
      <path d="M250 14h66a10 10 0 0 1 10 10v16a10 10 0 0 1-10 10h-10v12l-14-12h-42a10 10 0 0 1-10-10V24a10 10 0 0 1 10-10z" fill={w + ".55)"}/>
      <path d="M268 30l8 8 16-16" stroke={a} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    </g>}
  </svg>;
}

const KIND = { mamalia: PawPrint, primata: Squirrel, burung: Bird, reptil: Turtle, air: Fish } as const;

/** Gambar satwa: wayang yang sudah ada, atau siluet sementara sampai ilustrasi 38 satwa selesai. */
export function AnimalArt({ a, big }: { a: Animal; big?: boolean }) {
  const t = useT("atlas");
  const Icon = KIND[a.kind];
  return <div className={big ? css.bigArt : css.art} role="img" aria-label={a.name + (a.art ? "" : " · " + t("artSoon"))}>
    {a.art
      ? <><img className={css.light} src={`/aset/satwa/${a.art}-terang.png`} alt="" loading="lazy" width={720} height={480}/>
        <img className={css.dark} src={`/aset/satwa/${a.art}-gelap.png`} alt="" loading="lazy" width={720} height={480}/></>
      : <Icon aria-hidden="true" strokeWidth={1.5}/>}
  </div>;
}
