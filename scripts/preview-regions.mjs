// Local QA only. Keep the production build and all source routes intact.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = fileURLToPath(new URL('../', import.meta.url));
const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
const tmp = join(root, '.next');
mkdirSync(tmp, { recursive: true });
const cwd = mkdtempSync(join(tmp, 'qa-wilayah-'));
const skip = [];
function run(...args) {
  const proc = spawnSync(process.execPath, [next, ...args], { cwd, stdio: 'inherit' });
  if (proc.error) throw proc.error;
  return proc.status ?? 1;
}
try {
  for (const name of ['src','public','docs/validasi','messages','scripts','package.json',
                      'tsconfig.json','next.config.ts','postcss.config.mjs']) {
    const source = join(root, name);
    if (!existsSync(source)) continue;
    cpSync(source, join(cwd, name), { recursive: true, filter(path) {
      if (name === 'src' && ['page.tsx','route.ts'].includes(basename(path)) &&
          !readFileSync(path, 'utf8').trim()) {
        skip.push(relative(root,path));
        return false;
      }
      return true;
    }});
  }
  console.log('QA lokal. Rute kosong yang dilewati:', skip);
  process.exitCode = run('build');
  if (process.exitCode === 0 && process.argv.includes('--serve')) {
    process.exitCode = run('start', '-H', '127.0.0.1', '-p', '3100');
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
