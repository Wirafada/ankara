import {z} from "zod";
import evidence from "../app/chat/evidence.json";

export const areas=["Kalimantan Tengah","Jawa Barat","DKI Jakarta"] as const;
export const task=z.object({region:z.enum(areas),period:z.enum(["week","2024"])}).strict();
export type Task=z.infer<typeof task>;
export function parseTask(input:string):Task|null {
 const parts=/^(pantau|periksa) (?:karhutla )?(kalteng|kalimantan tengah|jabar|jawa barat|(?:dki )?jakarta) (7 hari(?: terakhir)?|2024)[?.!]?$/i.exec(input.trim().replace(/\s+/g," "));
 if(!parts)return null;
 return {region:areas[/^k/i.test(parts[2])?0:/jakarta/i.test(parts[2])?2:1],period:parts[3]==="2024"?"2024":"week"};
}

export function search(task:Task){
 return evidence.rows.filter(r=>r.indicator==="karhutla luas terbakar" && r.region===task.region)
  .map(({period,value,unit,scope,sourceIndex})=>({period,value,unit,scope,sourceIndex}))
  .sort((a,b)=>a.period.localeCompare(b.period));
}
export function check(rows:ReturnType<typeof search>){
 if(rows.length!==5||rows.some((r,i)=>r.period!==String(2020+i)||r.unit!=="ha"||r.scope!=="provinsi"||
    r.sourceIndex!==rows[0].sourceIndex||!Number.isFinite(r.value)||r.value<0))return null;
 const median=rows.slice(0,3).map(r=>r.value).sort((a,b)=>a-b)[1];
 if(!median||!rows[3].value)return null;
 const pct=(base:number)=>Number(((rows[4].value/base-1)*100).toFixed(2));
 return {median,annual:pct(rows[3].value),baseline:pct(median)};
}
export function examine(input:Task,now=Date.now()){
 const rows=search(input);
 const day=(n:number)=>new Date(now+7*3600000-n*86400000).toISOString().slice(0,10);
 const window=input.period==="week"?[day(6),day(0)]:null;
 const comparison=window?null:check(rows);
 return {...input,window,rows,comparison,url:rows.length?evidence.sources[rows[0].sourceIndex]:null,
    trace:["search_entries","check_period",...window?[]:["cross_check_sources"],...(comparison?["draft_entry"]:["hold"])],
    status:window?"stale" as const:comparison?"ok" as const:"missing" as const};
}
export type Report=ReturnType<typeof examine>&{engine:"ai"|"fallback"|"local"};
export type Draft={region:Task["region"];version:number;status:"pending"|"approved"|"rejected";note:string;report:Report;reason?:string;actor?:string;created_at?:string};
