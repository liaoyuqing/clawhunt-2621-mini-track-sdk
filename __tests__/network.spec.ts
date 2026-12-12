import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockWx, type MockWx } from './helpers';
import type { WxApi, WxSystemInfo } from '../src/wx';

const BASE_TS = 1765440000000;
const ENDPOINT = 'https://collect.example.test/track';

const scope = globalThis as unknown as { wx?: WxApi };
let mock: MockWx;

const loadSdk = () => import('../src/index');

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers({ now: BASE_TS });
  mock = createMockWx();
  scope.wx = mock.api;
});

afterEach(() => {
  delete scope.wx;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('networkType', () => {
  it('takes the network type from the getNetworkType success callback', async () => {
    mock.setNetworkResponder((options) => options.success?.({ networkType: '4g' }));
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });
    sdk.track('page_view', { path: 'pages/a' });

    expect(mock.calls[0]!.data.events[0]!.networkType).toBe('4g');
  });

  it('falls back to unknown when getNetworkType reports a failure', async () => {
    mock.setNetworkResponder((options) => options.fail?.({ errMsg: 'getNetworkType:fail' }));
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });
    sdk.track('page_view', { path: 'pages/a' });

    expect(mock.calls[0]!.data.events[0]!.networkType).toBe('unknown');
  });

  it('falls back to unknown when the network query throws synchronously', async () => {
    mock.setNetworkResponder(() => {
      throw new Error('not supported');
    });
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });
    sdk.track('page_view', { path: 'pages/a' });

    expect(mock.calls[0]!.data.events[0]!.networkType).toBe('unknown');
  });

  it('falls back to unknown when the platform has no getNetworkType at all', async () => {
    mock.removeNetworkApi();
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });
    sdk.track('page_view', { path: 'pages/a' });

    expect(mock.calls[0]!.data.events[0]!.networkType).toBe('unknown');
  });
});

describe('system information', () => {
  it('falls back to unknown model and system when the system info call throws', async () => {
    mock.setSystemInfo(() => {
      throw new Error('system info unavailable');
    });
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });
    sdk.track('page_view', { path: 'pages/a' });

    const event = mock.calls[0]!.data.events[0]!;
    expect(event.model).toBe('unknown');
    expect(event.system).toBe('unknown');
  });

  it('reads only model and system from the system info payload', async () => {
    mock.setSystemInfo({
      model: 'Pixel 7',
      system: 'Android 14',
      brand: 'Example',
      screenWidth: 390,
      deviceId: 'should-not-be-forwarded',
    } as WxSystemInfo);
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });
    sdk.track('page_view', { path: 'pages/a' });

    const event = mock.calls[0]!.data.events[0]!;
    expect(event.model).toBe('Pixel 7');
    expect(event.system).toBe('Android 14');
    expect('brand' in event).toBe(false);
    expect('screenWidth' in event).toBe(false);
    expect('deviceId' in event).toBe(false);
  });

  it('falls back to an unknown page when the page stack is unavailable', async () => {
    mock.setPages(undefined);
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });
    sdk.track('page_view', { path: 'pages/a' });

    expect(mock.calls[0]!.data.events[0]!.page).toBe('unknown');
  });
});
