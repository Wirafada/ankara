// Run after next build. Count each initial chunk once per route, independently gzipped.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const limit = 170 * 1024;
const routes = JSON.parse(readFileSync(".next/diagnostics/route-bundle-stats.json", "utf8"));
if (!Array.isArray(routes) || !routes.length) throw Error("Build diagnostics missing");
const sizes = new Map();
function size(path) {
  if (!sizes.has(path)) sizes.set(path, gzipSync(readFileSync(path)).length);
  return sizes.get(path);
}
let over = 0;
for (const { route, firstLoadChunkPaths } of routes.sort((a,b) => a.route.localeCompare(b.route))) {
  const files = [...new Set(firstLoadChunkPaths.filter(p => p.endsWith(".js")))];
  const bytes = files.reduce((sum, p) => sum + size(p), 0);
  if (bytes >= limit) over++;
  console.log(route, bytes, (bytes / 1024).toFixed(1), "KiB", bytes >= limit ? "OVER" : "OK");
}
console.error(over + "/" + routes.length + " routes >= 170 KiB gzip");
if (over && process.argv.includes("--strict")) process.exitCode = 1;
