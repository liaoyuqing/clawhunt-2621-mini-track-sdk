import { Tracker, type DebugState, type InitOptions } from './tracker';
import type { EventName, PropsOf } from './event-map';

export type { EventMap, EventName, PropsOf } from './event-map';
export type { BaseFields, DebugState, InitOptions, TrackPayload } from './tracker';
export { SDK_VERSION, SESSION_RESET_MS, COMMON_FIELDS } from './env';

const tracker = new Tracker();

/** Configure the SDK once at app launch. `endpoint` is required. */
export function init(options: InitOptions): void {
  tracker.init(options);
}

/**
 * Record one event. The event name is constrained by EventMap, so an
 * undeclared name or a wrong props shape fails `tsc`, not the runtime.
 */
export function track<E extends EventName>(event: E, props: PropsOf<E>): void {
  tracker.track(event, props);
}

/** Attach the session token to subsequent events. */
export function setUser(sessionToken: string): void {
  tracker.setUser(sessionToken);
}

/** Drop the session token from subsequent events. */
export function clearUser(): void {
  tracker.clearUser();
}

/** Introspection for tests and for the debug console; not part of the stable API. */
export function __debug(): DebugState {
  return tracker.debugState();
}
