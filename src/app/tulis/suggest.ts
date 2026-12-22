export function localSuggestion(action:string,body:string,copy:{claim:string;empty:string;focus:string;any:string}) {
  const sentences = body.trim().split(/(?<=[.!?])\s+|\n+/).filter(Boolean);
  const lead = sentences[0].split(/\s+/).slice(0,10).join(" ").slice(0,110);
  if(action==="judul") return [lead,copy.focus+" "+lead,copy.any+" · "+lead].join("\n");
  if(action==="ringkas") return sentences.slice(0,2).join(" ").slice(0,500);
  if(action==="rapikan") return body.replace(/[ \t]+([,.;!?])/g,"$1").replace(/[ \t]{2,}/g," ").trim();
  const claims = sentences.filter(x=>/\d|\b(karena|akibat|menyebabkan|terbukti|semua|selalu|pasti|because|causes?|always)\b/i.test(x));
  return claims.length ? copy.claim+"\n\n"+claims.slice(0,8).map(s=>"• "+s.slice(0,240)).join("\n") : copy.empty;
}

export function usable(action:string,body:string,text:unknown):text is string {
  if(typeof text!=="string" || !text.trim() || text.length>20000) return false;
  const numbers = (s:string)=>s.match(/\d+(?:[.,]\d+)*%?/g)??[];
  if(action==="rapikan") return numbers(body).join("|")===numbers(text).join("|") && text.length>=body.trim().length*.75;
  return action!=="judul" || text.split("\n").filter(Boolean).length===3;
}
