import data from "./evidence.json";

export const count = data.rows.length;
const regions = Array.from(new Set(data.rows.map(row => row.region)))
  .sort((a, b) => b.length - a.length);
const aliases: Record<string, string> = {
  jakarta: "DKI Jakarta", kalteng: "Kalimantan Tengah", jabar: "Jawa Barat",
  jogja: "DI Yogyakarta", yogyakarta: "DI Yogyakarta", indonesia: "Nasional"
};
const topics = [
  ["air", /\b(?:iku|(?:indeks )?kualitas udara)\b/, "IKU"],
  ["water", /\b(?:ika|(?:indeks )?kualitas air)\b/, "IKA"],
  ["forest", /\b(?:karhutla|kebakaran hutan dan lahan|luas terbakar)\b/, "karhutla"],
  ["population", /\b(?:penduduk|sensus penduduk)\b/, "penduduk"],
  ["event", /\bpelepasliaran\b/, "pelepasliaran"]
] as const;

export function lookup(input: string) {
  if (input.length > 160) return null;
  let text = input.toLowerCase().replace(/[?.,!]/g, " ").replace(/\s+/g, " ").trim();
  const year = text.match(/\b\d{4}\b/)?.[0];
  if (year) text = text.replace(year, " ");
  const topic = topics.find(([, pattern]) => pattern.test(text));
  if (!topic) return null;
  text = text.replace(topic[1], " ");
  const species = topic[0] === "event"
    ? text.match(/\b(owa jawa|orangutan|penyu sisik)\b/)?.[0] : undefined;
  if (species) text = text.replace(species, " ");
  text = " " + text.replace(/\s+/g, " ").trim() + " ";
  let region = regions.find(name => text.includes(" " + name.toLowerCase() + " "));
  if (region) text = text.replace(" " + region.toLowerCase() + " ", " ");
  else {
    const key = Object.keys(aliases).find(k => text.includes(" " + k + " "));
    if (key) {
      region = aliases[key];
      text = text.replace(" " + key + " ", " ");
    }
  }
  const extra = text.replace(/\b(berapa|berapakah|tahun|pada|di|untuk|provinsi|wilayah|nilai|luas|jumlah|data|tampilkan|saja|ha|sensus|hasil|dari|indeks)\b/g, "").trim();
  if (extra) return null;
  if (!region && !species) {
    // Topik saja ("karhutla"): tampilkan wilayah dengan nilai tertinggi pada periode terbaru yang tersedia.
    const rows = data.rows.filter(row => row.indicator.startsWith(topic[2]) && row.region !== "Nasional" && (!year || row.period.slice(0, 4) === year));
    const latest = rows.reduce((m, row) => row.period > m ? row.period : m, "");
    const records = rows.filter(row => row.period === latest).sort((a, b) => b.value - a.value).slice(0, 10)
      .map(row => ({ ...row, url: data.sources[row.sourceIndex] }));
    return { kind: topic[0], records };
  }
  const records = data.rows.filter(row =>
    row.indicator.startsWith(topic[2]) && (!region || row.region === region) &&
    (!species || row.indicator.toLowerCase().endsWith(species)) &&
    (!year || row.period.slice(0, 4) === year)
  ).sort((a, b) => b.period.localeCompare(a.period))
    .map(row => ({ ...row, url: data.sources[row.sourceIndex] }));
  return { kind: topic[0], records };
}
