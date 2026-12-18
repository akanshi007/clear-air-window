import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const functions = [
  'get-health',
  'get-air-quality',
  'get-forecast',
  'get-history',
  'get-recommendations',
  'search-locations',
  'compare-locations',
  'preferences',
  'alerts',
  'assistant',
  'scheduled-refresh',
];

for (const fn of functions) {
  const outdir = resolve('dist', fn);
  mkdirSync(outdir, { recursive: true });
  await build({
    entryPoints: [resolve('functions', fn, 'index.ts')],
    outfile: resolve(outdir, 'index.mjs'),
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    sourcemap: true,
    minify: true,
    external: ['@aws-sdk/*'],
  });
  console.log(`Built dist/${fn}/index.mjs`);
}
