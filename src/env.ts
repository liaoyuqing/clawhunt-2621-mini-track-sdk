/** Runtime constants. Keep every magic number in one place. */
export const SDK_VERSION = '0.1.0';

/** Background of at least this long resets session_id (the spec says "超过 30 分钟"; 30 minutes exactly counts as reached). */
export const SESSION_RESET_MS = 30 * 60 * 1000;

/** Offline queue cap; oldest events are dropped first so memory stays bounded. */
export const MAX_QUEUE = 200;

/** Maximum number of events per request. */
export const BATCH_SIZE = 20;

/** Common fields injected by the SDK, in documented order. */
export const COMMON_FIELDS = [
  'ts',
  'event_id',
  'session_id',
  'page',
  'app_version',
  'sdk_version',
  'model',
  'system',
  'networkType',
] as const;

export type CommonFieldName = (typeof COMMON_FIELDS)[number];