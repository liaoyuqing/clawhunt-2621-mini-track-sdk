import { describe, expect, it } from 'vitest';
import { SESSION_RESET_MS } from '../src/env';
import { SessionManager } from '../src/session';

const BASE_TS = 1765440000000;
const MINUTE = 60 * 1000;

function buildManager() {
  const clock = { now: BASE_TS };
  const created: string[] = [];
  const create = () => {
    const id = `session-${String(created.length + 1).padStart(4, '0')}-${clock.now}`;
    created.push(id);
    return id;
  };
  const manager = new SessionManager(() => clock.now, create);
  return { clock, created, manager };
}

describe('session_id lifecycle', () => {
  it('creates one session id at startup and keeps it for the run', () => {
    const { created, manager } = buildManager();

    expect(manager.id).toBe(`session-0001-${BASE_TS}`);
    expect(manager.id).toBe(`session-0001-${BASE_TS}`);
    expect(created).toHaveLength(1);
  });

  it('keeps the id when the app comes back after 29 minutes', () => {
    const { clock, created, manager } = buildManager();
    const original = manager.id;

    manager.onHide();
    clock.now = BASE_TS + 29 * MINUTE;
    manager.onShow();

    expect(manager.id).toBe(original);
    expect(created).toHaveLength(1);
  });

  it('starts a new session when the app comes back after exactly 30 minutes', () => {
    const { clock, created, manager } = buildManager();
    const original = manager.id;

    manager.onHide();
    clock.now = BASE_TS + SESSION_RESET_MS;
    manager.onShow();

    expect(manager.id).not.toBe(original);
    expect(created).toHaveLength(2);
  });

  it('starts a new session when the app comes back after 31 minutes', () => {
    const { clock, created, manager } = buildManager();
    const original = manager.id;

    manager.onHide();
    clock.now = BASE_TS + 31 * MINUTE;
    manager.onShow();

    expect(manager.id).not.toBe(original);
    expect(created).toHaveLength(2);
  });

  it('ignores show events when the app never went to the background', () => {
    const { clock, created, manager } = buildManager();

    clock.now = BASE_TS + 60 * MINUTE;
    manager.onShow();

    expect(manager.id).toBe(`session-0001-${BASE_TS}`);
    expect(created).toHaveLength(1);
  });

  it('resets again after every qualifying background period', () => {
    const { clock, created, manager } = buildManager();

    manager.onHide();
    clock.now = BASE_TS + 31 * MINUTE;
    manager.onShow();
    const second = manager.id;

    manager.onHide();
    clock.now = BASE_TS + 62 * MINUTE;
    manager.onShow();

    expect(manager.id).not.toBe(second);
    expect(created).toHaveLength(3);
  });
});