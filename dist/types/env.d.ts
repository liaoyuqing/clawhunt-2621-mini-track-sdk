/** Runtime constants. Keep every magic number in one place. */
export declare const SDK_VERSION = "0.1.0";
/** Background longer than this resets session_id (the spec says "超过 30 分钟", so strict >). */
export declare const SESSION_RESET_MS: number;
/** Offline queue cap; oldest events are dropped first so memory stays bounded. */
export declare const MAX_QUEUE = 200;
/** Maximum number of events per request. */
export declare const BATCH_SIZE = 20;
/** Common fields injected by the SDK, in documented order. */
export declare const COMMON_FIELDS: readonly ["ts", "event_id", "session_id", "page", "app_version", "sdk_version", "model", "system", "networkType"];
export type CommonFieldName = (typeof COMMON_FIELDS)[number];
