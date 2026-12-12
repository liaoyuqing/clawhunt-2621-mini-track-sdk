import { type EventName, type PropsOf } from './event-map';
import type { WxApi } from './wx';
export interface InitOptions {
    endpoint: string;
    appVersion?: string;
    siteId?: string;
}
/** The nine fields every event carries, whatever the caller passes in props. */
export interface BaseFields {
    ts: number;
    event_id: string;
    session_id: string;
    page: string;
    app_version: string;
    sdk_version: string;
    model: string;
    system: string;
    networkType: string;
}
export type TrackPayload = Record<string, unknown>;
export interface DebugState {
    endpoint: string;
    appVersion: string;
    siteId: string;
    sessionId: string;
    networkType: string;
    queueSize: number;
    lastBase: BaseFields | null;
}
export declare class Tracker {
    private api;
    private options;
    private session;
    private networkType;
    private userToken;
    private queue;
    private pending;
    private lifecycleBound;
    private lastBase;
    private readonly now;
    constructor(now?: () => number);
    init(options: InitOptions, api?: WxApi): void;
    track<E extends EventName>(event: E, props: PropsOf<E>): void;
    setUser(sessionToken: string): void;
    clearUser(): void;
    debugState(): DebugState;
    private buildBase;
    private bindLifecycle;
    private refreshNetwork;
    private flush;
    /** Development-only shape check; the production build drops this branch in full. */
    private validate;
}
