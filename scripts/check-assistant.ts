// node --import tsx scripts/check-assistant.ts
import assert from "node:assert/strict";
import { ARTICLES } from "../src/app/baca/articles";
import { research, supported } from "../src/app/chat/research";
import { usable } from "../src/app/tulis/suggest";

const find = (q:string)=>research(q,ARTICLES,true);
const pair = find("Bandingkan IKU Jakarta dan Jabar 2024");
assert.equal(pair.length,2);
assert.ok(pair.every(x=>x.title.includes("2024") && x.title.startsWith("IKU")));
assert.ok(pair.some(x=>x.title.includes("Jawa Barat")));
assert.ok(pair.some(x=>x.title.includes("DKI Jakarta")));
for(const q of ["IKU Jakarta 1990","karhutla di Australia","IKU Jakarta hari ini","2024","Berita orangutan Jabar 2099"])assert.deepEqual(find(q),[]);
for(const q of ["Berita orangutan Kalteng","Karhutla Kalteng 2023","Pelepasliaran owa jawa","Apa berita karhutla terbaru di Kalimantan Tengah?"])assert.ok(find(q).length>0,q);
assert.ok(find("IKU Papua Barat Daya 2024").every(x=>x.title.includes("Papua Barat Daya")));
assert.ok(supported("IKU Jakarta tahun 2024 [1·A]",pair));
for(const a of ["IKU 900 [1·A]","IKU [9·A]","IKU [1·B]","Tanpa sitasi","https://example.org [1·A]"])assert.equal(supported(a,pair),null);
assert.equal(supported("* IKU Jakarta 72,59 poin [1·A]\nTanpa bukti\nSelisih 11,09 poin [1·A] [2·A]",pair),"IKU Jakarta 72,59 poin [1·A]");
assert.equal(supported("Angka tahun 2024 [1·A, 2·A]",pair),"Angka tahun 2024 [1·A] [2·A]");
assert.equal(usable("rapikan","Luas 10 ha","Luas 100 ha"),false);
assert.equal(usable("rapikan","Luas  10 ha","Luas 10 ha"),true);
console.log("Evidence and draft checks passed");
