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
 {c&&<dl>
 <div><dt>{t.year}</dt><dd>{signed.format(c.annual)}%</dd></div>
 <div><dt>{t.median}</dt><dd>{fmt.format(c.median)} ha</dd></div>
 <div><dt>{t.base}</dt><dd>{signed.format(c.baseline)}%</dd></div></dl>}
 <p>{t.annual}</p>
 {r.rows.map(row=><div key={row.period}>{row.period} · {fmt.format(row.value)} ha</div>)}
 {r.url&&<a href={r.url} target="_blank" rel="noopener noreferrer">{t.source} ↗</a>}
 <p>{t.limit}</p>
 <p>{t.trace} · {r.trace.join(" → ")}</p>
 </div>;
}
