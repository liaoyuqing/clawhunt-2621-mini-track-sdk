import { BATCH_SIZE, COMMON_FIELDS, MAX_QUEUE, SDK_VERSION } from './env';
import { EVENT_SCHEMA } from './event-map';
import { SessionManager } from './session';
import { readCurrentPage, readSystemInfo } from './system';
import { uuidv4 } from './uuid';
const UNKNOWN = 'unknown';
export class Tracker {
    constructor(now = () => Date.now()) {
        this.options = null;
        this.networkType = UNKNOWN;
        this.userToken = null;
        this.queue = [];
        this.pending = false;
        this.lifecycleBound = false;
        this.lastBase = null;
        this.now = now;
        this.session = new SessionManager(now);
    }
    init(options, api) {
        const endpoint = typeof options.endpoint === 'string' ? options.endpoint.trim() : '';
        if (endpoint.length === 0)
            throw new Error('endpoint required');
        this.options = {
            endpoint,
            appVersion: options.appVersion && options.appVersion.length > 0 ? options.appVersion : '0.0.0',
            siteId: options.siteId ?? '',
        };
        this.api = api ?? (typeof wx !== 'undefined' ? wx : undefined);
        this.session = new SessionManager(this.now);
        this.networkType = UNKNOWN;
        this.userToken = null;
        this.queue = [];
        this.pending = false;
        this.lastBase = null;
        this.bindLifecycle();
        this.refreshNetwork();
    }
    track(event, props) {
        this.validate(event, props);
        if (!this.options) {
            if (process.env.NODE_ENV !== 'production') {
                console.warn('[wx-track] track() called before init(); event dropped: ' + String(event));
            }
            return;
        }
        const base = this.buildBase();
        this.lastBase = base;
        const payload = { ...props, ...base, event };
        if (this.userToken !== null)
            payload['session_token'] = this.userToken;
        this.queue.push(payload);
        if (this.queue.length > MAX_QUEUE)
            this.queue.splice(0, this.queue.length - MAX_QUEUE);
        this.flush();
    }
    setUser(sessionToken) {
        this.userToken = typeof sessionToken === 'string' && sessionToken.length > 0 ? sessionToken : null;
    }
    clearUser() {
        this.userToken = null;
    }
    debugState() {
        return {
            endpoint: this.options ? this.options.endpoint : '',
            appVersion: this.options ? this.options.appVersion : '',
            siteId: this.options ? this.options.siteId : '',
            sessionId: this.session.id,
            networkType: this.networkType,
            queueSize: this.queue.length,
            lastBase: this.lastBase,
        };
    }
    buildBase() {
        const system = readSystemInfo(this.api);
        return {
            ts: this.now(),
            event_id: uuidv4(),
            session_id: this.session.id,
            page: readCurrentPage(this.api),
            app_version: this.options ? this.options.appVersion : '0.0.0',
            sdk_version: SDK_VERSION,
            model: system.model,
            system: system.system,
            networkType: this.networkType,
        };
    }
    bindLifecycle() {
        const api = this.api;
        if (!api || this.lifecycleBound)
            return;
        if (typeof api.onAppHide === 'function')
            api.onAppHide(() => this.session.onHide());
        if (typeof api.onAppShow === 'function')
            api.onAppShow(() => this.session.onShow());
        this.lifecycleBound = true;
    }
    refreshNetwork() {
        const api = this.api;
        if (!api || typeof api.getNetworkType !== 'function') {
            this.networkType = UNKNOWN;
            return;
        }
        try {
            api.getNetworkType({
                success: (res) => {
                    this.networkType = typeof res.networkType === 'string' && res.networkType.length > 0 ? res.networkType : UNKNOWN;
                },
                fail: () => {
                    this.networkType = UNKNOWN;
                },
            });
        }
        catch {
            this.networkType = UNKNOWN;
        }
    }
    flush() {
        const options = this.options;
        const api = this.api;
        if (!options || !api || this.pending || this.queue.length === 0)
            return;
        const batch = this.queue.slice(0, BATCH_SIZE);
        this.pending = true;
        try {
            api.request({
                url: options.endpoint,
                method: 'POST',
                header: { 'content-type': 'application/json' },
                data: {
                    site_id: options.siteId,
                    sdk_version: SDK_VERSION,
                    events: batch,
                },
                success: (res) => {
                    this.pending = false;
                    const status = typeof res.statusCode === 'number' ? res.statusCode : 0;
                    if (status >= 200 && status < 300) {
                        this.queue.splice(0, batch.length);
                        if (this.queue.length > 0)
                            this.flush();
                    }
                },
                fail: () => {
                    this.pending = false;
                },
            });
        }
        catch {
            this.pending = false;
        }
    }
    /** Development-only shape check; the production build drops this branch in full. */
    validate(event, props) {
        if (process.env.NODE_ENV === 'production')
            return;
        const schema = EVENT_SCHEMA[event];
        if (!schema) {
            console.warn('[wx-track] unknown event name "' + event + '": not declared in the event map');
            return;
        }
        if (props === null || typeof props !== 'object' || Array.isArray(props)) {
            console.warn('[wx-track] props of "' + event + '" must be a plain object');
            return;
        }
        const keys = Object.keys(props);
        for (const key of keys) {
            if (schema.required.indexOf(key) === -1 && schema.optional.indexOf(key) === -1) {
                console.warn('[wx-track] unknown prop "' + key + '" for event "' + event + '"');
            }
            if (COMMON_FIELDS.indexOf(key) !== -1) {
                console.warn('[wx-track] prop "' + key + '" is a reserved common field and will be overwritten');
            }
        }
        for (const key of schema.required) {
            if (keys.indexOf(key) === -1) {
                console.warn('[wx-track] missing required prop "' + key + '" for event "' + event + '"');
            }
        }
    }
}
