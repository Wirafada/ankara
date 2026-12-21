// Membuat public/aset/tema/themes.css dari src/app/ui/themes.json.
import { readFileSync, writeFileSync } from "node:fs";
const { themes, aksen } = JSON.parse(readFileSync(new URL("../src/app/ui/themes.json", import.meta.url)));
const keys = ["--bg", "--surface", "--surface2", "--ink", "--muted", "--line"];
const vars = (v) => v.map((c, i) => `${keys[i]}:${c}`).join(";");
const dark = (t) => `${vars(t.gelap)};--sea:color-mix(in srgb,var(--aksen) 10%,var(--bg));--land:var(--line)`;
let css = "/* Dibuat oleh scripts/themes-css.mjs. Jangan diedit manual. */\n";
for (const t of themes) {
  const sel = `html[data-theme="${t.id}"]`;
  css += `${sel}{${vars(t.terang)};--aksen-tema:${t.aksen};--sea:color-mix(in srgb,var(--aksen) 26%,var(--bg));--land:var(--line)}\n`;
  css += `${sel}[data-mode="gelap"]{${dark(t)}}\n`;
  css += `@media (prefers-color-scheme:dark){${sel}[data-mode="sistem"]{${dark(t)}}}\n`;
}
css += `html[data-theme]{--aksen:var(--aksen-pilih,var(--aksen-tema))}\n`;
for (const a of aksen) css += `html[data-accent="${a.id}"]{--aksen-pilih:${a.c}}\n`;
writeFileSync(new URL("../public/aset/tema/themes.css", import.meta.url), css);
console.log("themes.css:", themes.length, "tema,", aksen.length, "aksen");
