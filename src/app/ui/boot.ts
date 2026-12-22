import data from "./themes.json";

/* Modul ini sengaja tanpa "use client": dipakai oleh layout.tsx (server) untuk menyisipkan skrip boot. */
const key = "ankara.prefs.v1";
const themeIds = data.themes.map(t => t.id);
const accentIds = data.aksen.map(a => a.id);
const fonts = ["nusantara", "modern", "terbaca", "mesin"];
const motifs = ["polos", "batik", "kawung", "langit"];

/** Skrip kecil yang dijalankan sebelum halaman digambar: tema, ukuran, huruf, bahasa dan arah tulisan. */
export const bootScript = `(function(){var d=document.documentElement;d.classList.add('ankara-js');var s=d.dataset;s.mode='sistem';s.theme='laut';s.size='1';s.font='nusantara';s.motif='polos';
var flight=setTimeout(function(){s.flight='boot'},160);
document.addEventListener('DOMContentLoaded',function(){clearTimeout(flight);if(s.flight==='boot')delete s.flight},{once:true});
var c=navigator.connection||{},weak=navigator.hardwareConcurrency<=4||navigator.deviceMemory<=4||c.saveData||/^(slow-2g|2g|3g)$/.test(c.effectiveType);
d.classList.toggle('lite',!!weak);
try{var p=JSON.parse(localStorage.getItem('${key}')||'null');
if(!p){var g=JSON.parse(sessionStorage.getItem('ankara.guest.v1')||'{}');p={mode:g.theme}}
if(p.render==='full'||p.render==='lite')d.classList.toggle('lite',p.render==='lite');
if(/^(sistem|terang|gelap)$/.test(p.mode))s.mode=p.mode;
if(${JSON.stringify(themeIds)}.indexOf(p.theme)>=0)s.theme=p.theme;
if(${JSON.stringify(accentIds)}.indexOf(p.accent)>=0)s.accent=p.accent;
if(p.size>=0&&p.size<=3)s.size=String(p.size);
if(${JSON.stringify(fonts)}.indexOf(p.font)>=0)s.font=p.font;
if(${JSON.stringify(motifs)}.indexOf(p.motif)>=0)s.motif=p.motif;
if(p.motion)s.motion='kurang';if(p.contrast)s.contrast='tinggi';if(p.dual)s.dual='';
var l=localStorage.getItem('ankara.locale')||'auto';var L=${JSON.stringify(["id", "en", "nl", "ja", "de", "ko", "ar", "zh", "jv"])};
if(L.indexOf(l)<0){l='id';var n=navigator.languages||[navigator.language];for(var i=0;i<n.length;i++){var c=String(n[i]).toLowerCase().split('-')[0];if(c==='ms')c='id';if(L.indexOf(c)>=0){l=c;break}}}
d.lang=l;d.dir=l==='ar'?'rtl':'ltr';if(l==='jv'&&p&&p.aksara!==false)s.script='aksara'}catch(e){}})();`;
