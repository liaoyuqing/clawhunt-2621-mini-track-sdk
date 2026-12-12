import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_DIR = 'src';
const DIST_FILES = ['dist/index.min.js', 'dist/index.esm.min.js'];

/**
 * Any API that would hand back a device identifier is forbidden.
 * wx.getSystemInfoSync is allowed but may only be used for model and system.
 */
const FORBIDDEN_APIS = [
  'getDeviceId',
  'deviceId',
  'openid',
  'openId',
  'unionid',
  'unionId',
  'getStorageSync',
  'getStorage',
  'getImei',
  'getOAID',
  'getAndroidId',
  'getMacAddress',
  'getBatteryInfo',
  'getConnectedWifi',
  'getClipboardData',
  'getAccountInfoSync',
  'getUserInfo',
  'getUserProfile',
  'login(',
];

const SYSTEM_INFO_KEYS_ALLOWED = ['model', 'system'];

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      out.push(...walk(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

function hitLines(file: string, tokens: string[]): string[] {
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  const hits: string[] = [];
  lines.forEach((line, index) => {
    for (const token of tokens) {
      if (line.includes(token)) {
        hits.push(`${file}:${index + 1}: ${token}`);
      }
    }
  });
  return hits;
}

describe('AC4: no device identifier collection', () => {
  it('has a source tree to scan', () => {
    expect(existsSync(SRC_DIR)).toBe(true);
    expect(walk(SRC_DIR).filter((file) => file.endsWith('.ts')).length).toBeGreaterThan(0);
  });

  it('contains no forbidden device identifier API in src', () => {
    const hits = walk(SRC_DIR)
      .filter((file) => file.endsWith('.ts'))
      .flatMap((file) => hitLines(file, FORBIDDEN_APIS));

    expect(hits, `forbidden_hits=${hits.length}\n${hits.join('\n')}`).toEqual([]);
  });

  it('contains no forbidden device identifier API in the built bundles', () => {
    for (const file of DIST_FILES) {
      expect(existsSync(file), `missing build output ${file}`).toBe(true);
    }
    const hits = DIST_FILES.flatMap((file) => hitLines(file, FORBIDDEN_APIS));

    expect(hits, `forbidden_hits=${hits.length}\n${hits.join('\n')}`).toEqual([]);
  });

  it('reads only model and system from the system info result', () => {
    const source = readFileSync('src/system.ts', 'utf8');
    const accessed = [...source.matchAll(/info\.([A-Za-z0-9_]+)/g)].map((match) => match[1]!);
    const unexpected = [...new Set(accessed)].filter((key) => !SYSTEM_INFO_KEYS_ALLOWED.includes(key));

    expect(unexpected, `unexpected system info fields=${unexpected.join(',')}`).toEqual([]);
  });

  it('flags a forbidden token in a planted reverse-control file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'wx-track-static-'));
    const sample = join(dir, 'control.ts');
    writeFileSync(sample, 'const id = wx.getStorageSync("deviceId");\n', 'utf8');
    try {
      const hits = hitLines(sample, FORBIDDEN_APIS);
      expect(hits.length).toBeGreaterThan(0);
      expect(hits.join('\n')).toContain('getStorageSync');
      expect(hits.join('\n')).toContain('deviceId');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports the scan summary used by docs/checks/ac4-static-check.log', () => {
    const sources = walk(SRC_DIR).filter((file) => file.endsWith('.ts'));
    const sourceHits = sources.flatMap((file) => hitLines(file, FORBIDDEN_APIS));
    const bundleHits = DIST_FILES.flatMap((file) => hitLines(file, FORBIDDEN_APIS));
    const total = sourceHits.length + bundleHits.length;
    console.log(
      `[static-check] source_files=${sources.length} bundle_files=${DIST_FILES.length} forbidden_hits=${total}`,
    );
    expect(total).toBe(0);
  });

  it('ships no console.warn in the production bundles', () => {
    for (const file of DIST_FILES) {
      const bundle = readFileSync(file, 'utf8');
      expect(bundle.includes('console.warn'), `${file} still logs warnings`).toBe(false);
      expect(bundle.includes('console.log')).toBe(false);
    }
  });
});