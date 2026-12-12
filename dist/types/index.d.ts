import { type DebugState, type InitOptions } from './tracker';
import type { EventName, PropsOf } from './event-map';
export type { EventMap, EventName, PropsOf } from './event-map';
export type { BaseFields, DebugState, InitOptions, TrackPayload } from './tracker';
export { SDK_VERSION, SESSION_RESET_MS, COMMON_FIELDS } from './env';
/** Configure the SDK once at app launch. `endpoint` is required. */
export declare function init(options: InitOptions): void;
/**
 * Record one event. The event name is constrained by EventMap, so an
 * undeclared name or a wrong props shape fails `tsc`, not the runtime.
 */
export declare function track<E extends EventName>(event: E, props: PropsOf<E>): void;
/** Attach the session token to subsequent events. */
export declare function setUser(sessionToken: string): void;
/** Drop the session token from subsequent events. */
export declare function clearUser(): void;
/** Introspection for tests and for the debug console; not part of the stable API. */
export declare function __debug(): DebugState;
