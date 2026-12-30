import data from "./evidence.json";
import type { Article } from "../baca/articles";

const aliases: Record<string,string> = {
  jakarta:"DKI Jakarta",jabar:"Jawa Barat",jateng:"Jawa Tengah",jatim:"Jawa Timur",
  jogja:"DI Yogyakarta",yogyakarta:"DI Yogyakarta",diy:"DI Yogyakarta",
  kalteng:"Kalimantan Tengah",kalbar:"Kalimantan Barat",kalsel:"Kalimantan Selatan",
  kaltara:"Kalimantan Utara",kaltim:"Kalimantan Timur",ntt:"Nusa Tenggara Timur",ntb:"Nusa Tenggara Barat",
  sumut:"Sumatera Utara",sumbar:"Sumatera Barat",sumsel:"Sumatera Selatan",kepri:"Kepulauan Riau",
  babel:"Kepulauan Bangka Belitung",sulsel:"Sulawesi Selatan",sulteng:"Sulawesi Tengah",
  sulut:"Sulawesi Utara",sultra:"Sulawesi Tenggara",sulbar:"Sulawesi Barat",malut:"Maluku Utara"
};
for (const {region} of data.rows) aliases[region.toLowerCase()] = region;
const names = new RegExp("\\b("+Object.keys(aliases).sort((a,b)=>b.length-a.length).join("|")+")\\b","g");
const topics = [
  [/\b(iku|kualitas udara|air quality)\b/,"IKU"],
  [/\b(ika|kualitas air|water quality)\b/,"IKA"],
  [/\b(karhutla|kebakaran hutan|luas terbakar|forest fires?)\b/,"karhutla"],
  [/\b(sensus|penduduk|population)\b/,"penduduk"],
  [/\b(pelepasliaran|orangutan|owa jawa|penyu sisik)\b/,"pelepasliaran"]
] as const;
const stop = new Set("ada apa apakah saja tentang tahun yang dan bagaimana berapa mengapa kenapa siapa kapan untuk pada dengan atau dari data terbaru hari ini berita situasi kondisi indonesia wilayah provinsi bandingkan vs antara dampak jelaskan penyebab analisis periksa ringkas tolong nilai jumlah luas the and for what latest compare".split(" "));
const normalize = (s:string)=>s.toLowerCase().replace(/[^\p{L}\d]+/gu," ").trim();

export function research(q:string, articles:Article[], deep:boolean) {
  // Unknown locations must not silently become national averages.
  const regions = new Set<string>();
  const query = normalize(q);
  const rest = query.replace(names, name=>{regions.add(aliases[name]);return " ";});
  const years = new Set(query.match(/\b(?:19|20)\d\d\b/g));
  const kinds = topics.filter(([re])=>re.test(query)).map(([,k])=>k);
  const animal = query.match(/\b(orangutan|owa jawa|penyu sisik)\b/)?.[0];
  const terms = [...new Set(rest.split(/\s+/).filter(w=>w.length>2 && !stop.has(w) && !years.has(w)))];
  if (!regions.size && /\b(di|in)\s+(?!indonesia\b|nasional\b|tahun\b|provinsi\b|wilayah\b|\d)/.test(rest)) return [];
  const news = /\b(berita|news|terkini|hari ini|sekarang|today)\b/.test(query);
  if (!regions.size && /\b(indonesia|nasional)\b/.test(query)) regions.add("Nasional");
  const current = /\b(hari ini|sekarang|terkini|today)\b/.test(query);
  const rows = data.rows.filter(x=> !news && kinds.some(k=>x.indicator.startsWith(k)) &&
    (!animal || x.indicator.toLowerCase().includes(animal)) &&
    (!years.size || years.has(x.period.slice(0,4))) &&
    (regions.size ? regions.has(x.region) : !!animal || x.region==="Nasional"))
    .sort((a,b)=>b.period.localeCompare(a.period));
  const locations = new Set(Array.from(regions,x=>normalize(x==="Nasional"?"indonesia":x)));
  const seen = new Set<string>();
  const reports = articles.flatMap(a=>{
    if (a.label!=="A" && a.label!=="B" || !/^https?:\/\//.test(a.url) || seen.has(a.url)) return [];
    if (locations.size && !locations.has(normalize(a.region)) && !locations.has("indonesia")) return [];
    if(years.size && !years.has(a.date?.slice(0,4)??"")) return [];
    if(current && a.date!==new Date().toISOString().slice(0,10))return [];
    const words = normalize(a.title).split(" ");
    const score = terms.filter(w=>words.includes(w)).length;
    if (!score && !(news && !terms.length && locations.size)) return [];
    seen.add(a.url);
    return [{a,score}];
  }).sort((x,y)=>y.score-x.score || (y.a.date??"").localeCompare(x.a.date??""));
  return [
    ...rows.slice(0,deep?12:6).map(x=>({title:`${x.indicator} · ${x.region} · ${x.period} · ${x.value} ${x.unit} (${x.scope})`,url:data.sources[x.sourceIndex],label:"A",kind:"data"})),
    ...reports.slice(0,deep?8:4).map(({a})=>({title:a.title.slice(0,240),url:a.url,label:a.label,kind:a.kind,source:a.source,date:a.date??null}))
  ].map((s,i)=>({...s,n:i+1}));
}

/** Simpan hanya baris yang setiap angkanya ada di sumber yang dikutip. Baris lain dibuang; null bila tak ada yang lolos. */
export function supported(text:string|null, sources:ReturnType<typeof research>): string|null {
  if(!text?.trim()) return null;
  // Model kadang menggabungkan sitasi: [1·A, 2·A] → [1·A] [2·A].
  const lines = text.replace(/\[(\d+·[AB](?:\s*[,;]\s*\d+·[AB])+)\]/g,(_,x:string)=>x.split(/\s*[,;]\s*/).map(y=>`[${y}]`).join(" ")).split("\n");
  const kept = lines.map(x=>x.trim().replace(/^[*•-]\s+/,"")).filter(line=>{
    if(!line || /https?:|www\./i.test(line)) return false;
    const refs = [...line.matchAll(/\[(\d+)·([AB])\]/g)];
    const plain = line.replace(/\[\d+·[AB]\]/g,"");
    if(!refs.length || /[\[\]]/.test(plain) || refs.some(m=>sources[+m[1]-1]?.label!==m[2])) return false;
    const numbers = refs.flatMap(m=>sources[+m[1]-1].title.match(/\d+(?:[.,]\d+)*/g)??[]);
    return (plain.match(/\d+(?:[.,]\d+)*/g)??[]).every(n=>numbers.some(x=>x.replace(",",".")===n.replace(",",".")));
  });
  return kept.length?kept.join("\n"):null;
}
