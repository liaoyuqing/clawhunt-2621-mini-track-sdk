#!/usr/bin/env node
/**
 * Build pipeline:
 *   1. tsc -p tsconfig.build.json   -> .build/*.js + dist/types/*.d.ts
 *   2. rollup -c                    -> dist/index.min.js (cjs) + dist/index.esm.min.js (es)
 *   3. scripts/size-report.mjs      -> size budget gate (15 KB) + report file
 */
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const node = process.execPath;

rmSync(path.join(root, 'dist'), { recursive: true, force: true });
rmSync(path.join(root, '.build'), { recursive: true, force: true });

const run = (script, args) => {
  console.log('$ node ' + script + ' ' + args.join(' '));
  execFileSync(node, [path.join(root, script), ...args], { cwd: root, stdio: 'inherit' });
};

run('node_modules/typescript/bin/tsc', ['-p', 'tsconfig.build.json']);
run('node_modules/rollup/dist/bin/rollup', ['-c']);
console.log('');
run('scripts/size-report.mjs', []);
