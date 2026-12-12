import { Tracker } from './tracker';
export { SDK_VERSION, SESSION_RESET_MS, COMMON_FIELDS } from './env';
const tracker = new Tracker();
/** Configure the SDK once at app launch. `endpoint` is required. */
export function init(options) {
    tracker.init(options);
}
/**
 * Record one event. The event name is constrained by EventMap, so an
 * undeclared name or a wrong props shape fails `tsc`, not the runtime.
 */
export function track(event, props) {
    tracker.track(event, props);
}
/** Attach the session token to subsequent events. */
export function setUser(sessionToken) {
    tracker.setUser(sessionToken);
}
/** Drop the session token from subsequent events. */
export function clearUser() {
    tracker.clearUser();
}
/** Introspection for tests and for the debug console; not part of the stable API. */
export function __debug() {
    return tracker.debugState();
}
