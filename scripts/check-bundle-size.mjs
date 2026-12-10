#!/usr/bin/env node
/**
 * Budżet wydajności builda. Uruchom po `npm run build`:
 *   npm run bundle:check
 */
import { gzipSync } from 'node:zlib';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const assetsDir = join(dist, 'assets');

const files = readdirSync(assetsDir).filter(name => {
  const path = join(assetsDir, name);
  return statSync(path).isFile();
});

const gzipBytes = files.reduce((sum, name) => (
  sum + gzipSync(readFileSync(join(assetsDir, name)), { level: 9 }).length
), 0);

const sizes = files.map(name => ({
  name,
  bytes: statSync(join(assetsDir, name)).size,
}));
const css = sizes.find(file => file.name.endsWith('.css'));
const largestJs = sizes
  .filter(file => file.name.endsWith('.js'))
  .sort((a, b) => b.bytes - a.bytes)[0];

const limits = {
  assetsGzip: 330 * 1024,
  css: 160 * 1024,
  largestJs: 380 * 1024,
};

const checks = [
  ['assets gzip', gzipBytes, limits.assetsGzip],
  ['CSS', css?.bytes ?? 0, limits.css],
  [`largest JS (${largestJs?.name ?? 'none'})`, largestJs?.bytes ?? 0, limits.largestJs],
];

let failed = false;
for (const [label, value, limit] of checks) {
  const ok = value <= limit;
  if (!ok) failed = true;
  console.log(`${ok ? 'OK ' : 'FAIL'} ${label.padEnd(38)} ${(value / 1024).toFixed(1)} kB / ${(limit / 1024).toFixed(0)} kB`);
}

if (failed) process.exitCode = 1;
