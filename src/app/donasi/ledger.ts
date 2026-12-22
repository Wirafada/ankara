import {z} from "zod";
export const regions=["Kalimantan Tengah","DKI Jakarta","Jawa Barat"] as const;
export const input=z.object({
  amount:z.string().regex(/^[1-9]\d{0,9}$/).transform(Number).pipe(z.number().max(1_000_000_000)),
  reference:z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{4,64}$/),
  category:z.string().regex(/^[0-4]$/).transform(Number),
  description:z.string().trim().min(8).max(320),region:z.enum(regions),
  occurred:z.iso.date()
});
export type Entry=Omit<z.infer<typeof input>,"reference">&{id:string;media:string;decided_at:string};
export type Review=Entry&{reference:string;suggestion:number|null};
export function totals(rows:Pick<Entry, "amount" | "category">[]){
  let received=0,spent=0;
  for(const row of rows){
    if(!Number.isSafeInteger(row.amount)||row.amount<=0) throw Error();
    if(row.category===0)received+=row.amount;
    else spent+=row.amount;
  }
  if(!Number.isSafeInteger(received+spent)||spent>received)throw Error();
  return [received,spent,received-spent];
}
export function mediaType(b:Uint8Array){
  if(b.length<16||b.length>3*1024*1024)return null;
  if(b[0]===255&&b[1]===216&&b[2]===255&&b.at(-2)===255&&b.at(-1)===217)return "image/jpeg";
  const head=new TextDecoder().decode(b.slice(4,12));
  if(/^ftyp(isom|mp4[12]|avc1|iso[2-6])$/.test(head))return "video/mp4";
  return null;
}
export const money=new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0});
