import type { WxApi } from './wx';
export interface SystemFields {
    model: string;
    system: string;
}
/**
 * Reads ONLY `model` and `system` from the system info interface.
 * Every other field of that payload (serial numbers, identifiers, ...) is
 * intentionally never touched; see __tests__/static-check.spec.ts.
 */
export declare function readSystemInfo(api: WxApi | undefined): SystemFields;
/** Top of the page stack (getCurrentPages); falls back to `unknown`. */
export declare function readCurrentPage(api: WxApi | undefined): string;
