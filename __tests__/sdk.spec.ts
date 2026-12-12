import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockWx, type MockWx } from './helpers';
import type { WxApi } from '../src/wx';

const BASE_TS = 1765440000000;
const ENDPOINT = 'https://collect.example.test/track';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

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

describe('init', () => {
  it('rejects an empty endpoint', async () => {
    const sdk = await loadSdk();
    expect(() => sdk.init({ endpoint: '   ' })).toThrow('endpoint required');
  });

  it('keeps the endpoint and applies defaults for optional parameters', async () => {
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });

    const state = sdk.__debug();
    expect(state.endpoint).toBe(ENDPOINT);
    expect(state.appVersion).toBe('0.0.0');
    expect(state.siteId).toBe('');
    expect(state.sessionId).toMatch(UUID_RE);
  });
});

describe('track common fields', () => {
  it('injects exactly the nine common fields plus the event name', async () => {
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT, appVersion: '1.2.3', siteId: 'site-001' });
    sdk.track('resource_click', { resource_id: 'res-001', position: 2 });

    expect(mock.calls).toHaveLength(1);
    const call = mock.calls[0]!;
    expect(call.url).toBe(ENDPOINT);
    expect(call.data.site_id).toBe('site-001');
    expect(call.data.sdk_version).toBe(sdk.SDK_VERSION);

    const event = call.data.events[0]!;
    const expectedKeys = [...sdk.COMMON_FIELDS, 'event', 'resource_id', 'position'].sort();
    expect(Object.keys(event).sort()).toEqual(expectedKeys);

    expect(event.ts).toBe(BASE_TS);
    expect(typeof event.event_id).toBe('string');
    expect(event.event_id).toMatch(UUID_RE);
    expect(event.session_id).toBe(sdk.__debug().sessionId);
    expect(event.page).toBe('pages/podcast/detail');
    expect(event.app_version).toBe('1.2.3');
    expect(event.sdk_version).toBe('0.1.0');
    expect(event.model).toBe('iPhone 13');
    expect(event.system).toBe('iOS 16.6');
    expect(event.networkType).toBe('wifi');
    expect(event.event).toBe('resource_click');
    expect(event.resource_id).toBe('res-001');
    expect(event.position).toBe(2);
  });

  it('gives every event a distinct event_id and the same session_id', async () => {
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });
    sdk.track('page_view', { path: 'pages/a' });
    sdk.track('page_view', { path: 'pages/b' });

    const first = mock.calls[0]!.data.events[0]!;
    const second = mock.calls[1]!.data.events[0]!;
    expect(first.event_id).not.toBe(second.event_id);
    expect(first.session_id).toBe(second.session_id);
  });

  it('attaches session_token only between setUser and clearUser', async () => {
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });

    sdk.track('page_view', { path: 'pages/a' });
    expect('session_token' in mock.calls[0]!.data.events[0]!).toBe(false);

    sdk.setUser('token-001');
    sdk.track('page_view', { path: 'pages/a' });
    expect(mock.calls[1]!.data.events[0]!.session_token).toBe('token-001');

    sdk.clearUser();
    sdk.track('page_view', { path: 'pages/a' });
    expect('session_token' in mock.calls[2]!.data.events[0]!).toBe(false);
  });
});

describe('development warnings', () => {
  it('warns and drops the event when track() runs before init()', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const sdk = await loadSdk();

    sdk.track('resource_click', { resource_id: 'res-001', position: 1 });

    expect(mock.calls).toHaveLength(0);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]![0])).toContain('before init');
  });

  it('warns when the event name is not declared in the event map', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });

    (sdk.track as unknown as (event: string, props: unknown) => void)('not_exist_event', {});

    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages.some((m) => m.includes('unknown event name') && m.includes('not_exist_event'))).toBe(true);
  });

  it('warns about unknown props and missing required props', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT });

    (sdk.track as unknown as (event: string, props: unknown) => void)('resource_click', {
      resource_id: 'res-001',
      extra_field: true,
    });

    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages.some((m) => m.includes('unknown prop "extra_field"'))).toBe(true);
    expect(messages.some((m) => m.includes('missing required prop "position"'))).toBe(true);
  });
});

describe('transport queue', () => {
  it('keeps events while a request fails and flushes them on the next track', async () => {
    const sdk = await loadSdk();
    mock.setResponder((options) => options.fail?.({ errMsg: 'request:fail' }));
    sdk.init({ endpoint: ENDPOINT });

    sdk.track('page_view', { path: 'pages/a' });
    expect(sdk.__debug().queueSize).toBe(1);

    mock.setResponder((options) => options.success?.({ statusCode: 204 }));
    sdk.track('page_view', { path: 'pages/b' });

    expect(sdk.__debug().queueSize).toBe(0);
    expect(mock.calls).toHaveLength(2);
    expect(mock.calls[1]!.data.events).toHaveLength(2);
    expect(mock.calls[1]!.data.events[0]!.event).toBe('page_view');
  });

  it('still builds a payload when the wx global is absent', async () => {
    delete scope.wx;
    const sdk = await loadSdk();
    sdk.init({ endpoint: ENDPOINT, appVersion: '2.0.0' });

    sdk.track('page_view', { path: 'pages/a' });

    const base = sdk.__debug().lastBase;
    expect(base).not.toBeNull();
    expect(base!.model).toBe('unknown');
    expect(base!.system).toBe('unknown');
    expect(base!.page).toBe('unknown');
    expect(base!.networkType).toBe('unknown');
    expect(base!.app_version).toBe('2.0.0');
    expect(sdk.__debug().queueSize).toBe(1);
  });
});
