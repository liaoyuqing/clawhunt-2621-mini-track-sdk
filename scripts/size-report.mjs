#!/usr/bin/env node
/**
 * Package size gate. Measures the minified bundles (raw bytes on disk), plus a
 * gzip and brotli figure for information, and fails when the primary bundle is
 * larger than the 15 KB budget from the order.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const BUDGET_BYTES = 15 * 1024;
const BUNDLES = ['dist/index.min.js', 'dist/index.esm.min.js'];
const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);

const rows = ['file                     raw(B)  gzip(B)  brotli(B)'];
let failed = false;

for (const file of BUNDLES) {
  if (!existsSync(file)) {
    rows.push(file.padEnd(24) + 'MISSING (build first)');
    failed = true;
    continue;
  }
  const buf = readFileSync(file);
  const raw = buf.length;
  const gzip = gzipSync(buf, { level: 9 }).length;
  const brotli = brotliCompressSync(buf).length;
  rows.push(file.padEnd(24) + String(raw).padStart(8) + String(gzip).padStart(9) + String(brotli).padStart(10));
  if (raw > BUDGET_BYTES) {
    failed = true;
    rows.push('  ! ' + file + ' exceeds the budget by ' + (raw - BUDGET_BYTES) + ' bytes');
  }
}

const primary = existsSync('dist/index.min.js') ? readFileSync('dist/index.min.js').length : 0;
const warnHits = existsSync('dist/index.min.js')
  ? (readFileSync('dist/index.min.js', 'utf8').match(/console\.warn/g) || []).length
  : -1;

rows.push('');
rows.push('budget file             dist/index.min.js');
rows.push('budget bytes            ' + BUDGET_BYTES + ' (15 KB)');
rows.push('measured bytes          ' + primary);
rows.push('headroom bytes          ' + (BUDGET_BYTES - primary));
rows.push('console.warn in bundle  ' + warnHits + ' (expected 0 in a production build)');
if (warnHits > 0) failed = true;
rows.push('result                  ' + (failed ? 'FAIL' : 'PASS'));

console.log('--- size report ---');
console.log(rows.join('\n'));
writeFileSync('dist/size-report.txt', rows.join('\n') + '\n');
if (failed) process.exit(1);
