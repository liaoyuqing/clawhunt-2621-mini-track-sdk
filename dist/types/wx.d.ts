/**
 * Minimal ambient types for the subset of the WeChat mini-program `wx` global
 * that this SDK is allowed to touch. Deliberately small: if a field or API is
 * not declared here, the SDK cannot call it.
 */
export interface WxSystemInfo {
    model?: string;
    system?: string;
}
export interface WxNetworkTypeResult {
    networkType?: string;
}
export interface WxRequestResult {
    statusCode?: number;
}
export interface WxRequestOptions {
    url: string;
    method?: 'GET' | 'POST' | 'PUT';
    header?: Record<string, string>;
    data?: unknown;
    success?: (res: WxRequestResult) => void;
    fail?: (err: unknown) => void;
}
export interface WxPageLike {
    route?: string;
}
export interface WxApi {
    getSystemInfoSync(): WxSystemInfo;
    getNetworkType(options: {
        success?: (res: WxNetworkTypeResult) => void;
        fail?: (err: unknown) => void;
    }): void;
    getCurrentPages?(): WxPageLike[];
    request(options: WxRequestOptions): void;
    onAppShow?(callback: () => void): void;
    onAppHide?(callback: () => void): void;
}
declare global {
    /** Injected by the mini-program runtime; absent under plain Node. */
    const wx: WxApi | undefined;
}
