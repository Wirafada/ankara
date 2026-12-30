import type {Report} from "@/lib/curation";
import t from "../../../messages/kurasi.json";

const fmt=new Intl.NumberFormat("id-ID",{maximumFractionDigits:2});
const signed=new Intl.NumberFormat("id-ID",{signDisplay:"exceptZero",maximumFractionDigits:2});
export default function Evidence({r,approved=false,rejected=false}:{r:Report;approved?:boolean;rejected?:boolean}){
 const c=r.comparison;
 return <div>
 <small>{t[r.engine]}</small>
 <h2>{r.region}</h2>
 {r.window&&<p>{t.range} · {r.window.join(" — ")}</p>}
 <p><b>{rejected?t.rejected:approved?t.approved:t[r.status]}</b></p>
 {r.daily&&<section>
 <h3>{t.dailyTitle}</h3>
 <p>{t.dailyTotal.replace("{total}",fmt.format(r.daily.total)).replace("{covered}",String(r.daily.covered))}</p>
 {r.daily.days.map(d=><div key={d.date}>{d.date} · {d.count===null?t.dailyNone:t.dailyDay.replace("{count}",fmt.format(d.count))}</div>)}
 <a href="https://firms.modaps.eosdis.nasa.gov/" target="_blank" rel="noopener noreferrer">{t.dailySource} ↗</a>
 <p>{t.dailyLimit}</p></section>}
 {c&&<dl>
 <div><dt>{t.year}</dt><dd>{signed.format(c.annual)}%</dd></div>
 <div><dt>{t.median}</dt><dd>{fmt.format(c.median)} ha</dd></div>
 <div><dt>{t.base}</dt><dd>{signed.format(c.baseline)}%</dd></div></dl>}
 <p>{t.annual}</p>
 {r.rows.map(row=><div key={row.period}>{row.period} · {fmt.format(row.value)} ha</div>)}
 {r.url&&<a href={r.url} target="_blank" rel="noopener noreferrer">{t.source} ↗</a>}
 {!r.window&&<p>{t.limit}</p>}
 <p>{t.trace} · {r.trace.join(" → ")}</p>
 </div>;
}
