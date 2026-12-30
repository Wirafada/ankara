/** Tanggal terbit RSS. Sebagian penerbit (mis. Mongabay) menulis nama bulan Indonesia ("30 Des 2026 08:30:43 +0000"),
 *  yang tidak dikenali Date.parse. Urutan: pubDate → tanggal di alamat artikel (/2026/12/30/) → null.
 *  Tanggal yang tidak diketahui dibiarkan kosong, tidak diisi jam pengambilan. */
const MONTHS: Record<string, string> = {
  jan: "Jan", feb: "Feb", mar: "Mar", apr: "Apr", mei: "May", may: "May", jun: "Jun", jul: "Jul",
  agu: "Aug", ags: "Aug", agt: "Aug", aug: "Aug", sep: "Sep", okt: "Oct", oct: "Oct", nov: "Nov", des: "Dec", dec: "Dec",
};

export function publishedAt(pubDate: string | undefined, url: string): string | null {
  const m = pubDate?.match(/(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{4})(?:\s+(\d{2}:\d{2}(?::\d{2})?)\s*(\S+)?)?/);
  const month = m && MONTHS[m[2].toLowerCase()];
  if (m && month) {
    const t = Date.parse(`${m[1]} ${month} ${m[3]} ${m[4] ?? "00:00:00"} ${m[5] ?? "+0700"}`);
    if (!Number.isNaN(t)) return new Date(t).toISOString();
  }
  if (pubDate && /^\d{4}-\d{2}-\d{2}/.test(pubDate)) {
    const t = Date.parse(pubDate);
    if (!Number.isNaN(t)) return new Date(t).toISOString();
  }
  const u = url.match(/\/(20\d{2})\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])\//);
  return u ? new Date(`${u[1]}-${u[2]}-${u[3]}T00:00:00+07:00`).toISOString() : null;
}
