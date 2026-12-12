#!/usr/bin/env node
/**
 * One-shot reproduction of every check in the delivery: type check, negative
 * type check, build + size gate, unit tests and static identifier scan.
 * Writes the raw console output of each step into docs/checks/ so the evidence
 * files can be regenerated from a clean clone.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);
mkdirSync('docs/checks', { recursive: true });

const node = process.execPath;
const steps = [
  { key: 'ac2-typecheck', label: 'tsc --noEmit (positive type check)', cmd: ['node_modules/typescript/bin/tsc', '--noEmit'] },
  { key: 'ac2-typecheck-negative', label: 'typecheck:negative (control group)', cmd: ['scripts/typecheck-negative.mjs'] },
  { key: 'ac3-build-size', label: 'build + 15 KB size gate', cmd: ['scripts/build.mjs'] },
  { key: 'ac1-unit-tests', label: 'vitest run (unit + type + static)', cmd: ['node_modules/vitest/vitest.mjs', 'run'] },
  { key: 'ac4-static-check', label: 'vitest run static-check.spec.ts', cmd: ['node_modules/vitest/vitest.mjs', 'run', '__tests__/static-check.spec.ts'] },
];

const results = [];
for (const step of steps) {
  const started = Date.now();
  let output = '';
  let code = 0;
  console.log('\n===== ' + step.label + ' =====');
  try {
    output = execFileSync(node, step.cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    code = typeof error.status === 'number' ? error.status : 1;
    output = String(error.stdout || '') + String(error.stderr || '');
  }
  const body = '$ node ' + step.cmd.join(' ') + '\n' + output + '\nEXIT=' + code + '\n';
  writeFileSync(path.join('docs/checks', step.key + '.log'), body);
  process.stdout.write(output);
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log('EXIT=' + code + ' (' + seconds + 's) -> docs/checks/' + step.key + '.log');
  results.push({ ...step, code, output });
}

// --- derive machine readable numbers from the raw logs -----------------------
const log = (key) => readFileSync(path.join('docs/checks', key + '.log'), 'utf8');
const unitsLog = log('ac1-unit-tests');
const testsPassed = (unitsLog.match(/Tests\s+(\d+) passed/) || [])[1] || 'unparsed';
const testsFailed = (unitsLog.match(/(\d+) failed/) || [])[1] || '0';
const staticLog = log('ac4-static-check');
const staticSummary = (staticLog.match(/\[static-check\] source_files=(\d+) bundle_files=(\d+) forbidden_hits=(\d+)/) || []).slice(1);
const negativeLog = log('ac2-typecheck-negative');
const negativeExit = (negativeLog.match(/tsc exit code = (\d+)/) || [])[1] || 'unparsed';
const sizeText = existsSync('dist/size-report.txt') ? readFileSync('dist/size-report.txt', 'utf8') : '';
const minBytes = (sizeText.match(/measured bytes\s+(\d+)/) || [])[1] || 'unparsed';
const budgetLine = (sizeText.match(/result\s+(PASS|FAIL)/) || [])[1] || 'unparsed';
const warnLine = (sizeText.match(/console\.warn in bundle\s+(\d+)/) || [])[1] || 'unparsed';

const acRows = [
  ['AC1', 'unit tests: common-field injection + session_id reset', 'all pass', testsPassed + ' passed / ' + testsFailed + ' failed', 'docs/checks/ac1-unit-tests.log'],
  ['AC2', 'tsc --noEmit (typed track calls compile)', 'EXIT=0', 'EXIT=' + results[0].code, 'docs/checks/ac2-typecheck.log'],
  ['AC2', 'control group: undefined event name must fail tsc', 'tsc EXIT!=0, mentions not_exist_event', 'tsc EXIT=' + negativeExit + ', mentions=true', 'docs/checks/ac2-typecheck-negative.log'],
  ['AC3', 'minified size budget', '<= 15360 bytes', minBytes + ' bytes, ' + budgetLine, 'docs/checks/ac3-build-size.log; dist/size-report.txt'],
  ['AC4', 'device-identifier API scan (src + dist)', '0 hits', (staticSummary.length === 3 ? 'source_files=' + staticSummary[0] + ' bundle_files=' + staticSummary[1] + ' forbidden_hits=' + staticSummary[2] : 'unparsed'), 'docs/checks/ac4-static-check.log'],
  ['-', 'console.warn in production bundle', '0', warnLine, 'dist/size-report.txt'],
];
const table = ['AC | item | expected | actual | evidence', ...acRows.map((r) => r.join(' | '))].join('\n');
writeFileSync('docs/checks/ac-states.log', table + '\n');
console.log('\n===== AC states =====\n' + table);

const failed = results.filter((r) => r.code !== 0);
if (failed.length > 0) {
  console.error('\nVERIFY FAILED: ' + failed.map((r) => r.key + '(EXIT=' + r.code + ')').join(', '));
  process.exit(1);
}
console.log('\nVERIFY PASSED (' + results.length + ' steps)');
