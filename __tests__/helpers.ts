import type { WxApi, WxNetworkTypeResult, WxPageLike, WxRequestOptions, WxSystemInfo } from '../src/wx';

export interface RequestCall {
  url: string;
  data: {
    site_id?: string;
    sdk_version?: string;
    events: Array<Record<string, unknown>>;
  };
}

export type Responder = (options: WxRequestOptions) => void;
export type NetworkResponder = (options: {
  success?: (res: WxNetworkTypeResult) => void;
  fail?: (err: unknown) => void;
}) => void;

export interface MockWx {
  api: WxApi;
  calls: RequestCall[];
  showHandlers: Array<() => void>;
  hideHandlers: Array<() => void>;
  setResponder(responder: Responder): void;
  setNetworkResponder(responder: NetworkResponder): void;
  setSystemInfo(payload: WxSystemInfo | (() => WxSystemInfo)): void;
  setPages(pages: WxPageLike[] | undefined): void;
  removeNetworkApi(): void;
}

/** Minimal wx double: records requests and lets each case drive the callbacks. */
export function createMockWx(): MockWx {
  const calls: RequestCall[] = [];
  const showHandlers: Array<() => void> = [];
  const hideHandlers: Array<() => void> = [];
  const state: {
    responder: Responder;
    networkResponder: NetworkResponder;
    systemInfo: () => WxSystemInfo;
    pages: WxPageLike[] | undefined;
  } = {
    responder: (options) => options.success?.({ statusCode: 204 }),
    networkResponder: (options) => options.success?.({ networkType: 'wifi' }),
    systemInfo: () => ({ model: 'iPhone 13', system: 'iOS 16.6' }),
    pages: [{ route: 'pages/member/index' }, { route: 'pages/podcast/detail' }],
  };

  const api = {
    getSystemInfoSync: () => state.systemInfo(),
    getNetworkType: (options: Parameters<WxApi['getNetworkType']>[0]) => state.networkResponder(options),
    getCurrentPages: () => state.pages,
    request: (options: WxRequestOptions) => {
      calls.push({ url: options.url, data: options.data as RequestCall['data'] });
      state.responder(options);
    },
    onAppShow: (callback: () => void) => {
      showHandlers.push(callback);
    },
    onAppHide: (callback: () => void) => {
      hideHandlers.push(callback);
    },
  } as unknown as WxApi;

  return {
    api,
    calls,
    showHandlers,
    hideHandlers,
    setResponder(responder) {
      state.responder = responder;
    },
    setNetworkResponder(responder) {
      state.networkResponder = responder;
    },
    setSystemInfo(payload) {
      state.systemInfo = typeof payload === 'function' ? payload : () => payload;
    },
    setPages(next) {
      state.pages = next;
    },
    removeNetworkApi() {
      delete (api as Partial<WxApi>).getNetworkType;
    },
  };
}
