import type { WxApi } from './wx';

export interface SystemFields {
  model: string;
  system: string;
}

const UNKNOWN = 'unknown';

/**
 * Reads ONLY `model` and `system` from the system info interface.
 * Every other field of that payload (serial numbers, identifiers, ...) is
 * intentionally never touched; see __tests__/static-check.spec.ts.
 */
export function readSystemInfo(api: WxApi | undefined): SystemFields {
  try {
    if (!api) return { model: UNKNOWN, system: UNKNOWN };
    const info = api.getSystemInfoSync();
    const model = typeof info.model === 'string' && info.model.length > 0 ? info.model : UNKNOWN;
    const system = typeof info.system === 'string' && info.system.length > 0 ? info.system : UNKNOWN;
    return { model, system };
  } catch {
    return { model: UNKNOWN, system: UNKNOWN };
  }
}

/** Top of the page stack (getCurrentPages); falls back to `unknown`. */
export function readCurrentPage(api: WxApi | undefined): string {
  try {
    const pages = api && typeof api.getCurrentPages === 'function' ? api.getCurrentPages() : [];
    const top = pages.length > 0 ? pages[pages.length - 1] : undefined;
    return top && typeof top.route === 'string' && top.route.length > 0 ? top.route : UNKNOWN;
  } catch {
    return UNKNOWN;
  }
}
