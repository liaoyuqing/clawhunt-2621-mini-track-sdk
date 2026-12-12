import { SESSION_RESET_MS } from './env';
import { uuidv4 } from './uuid';
/**
 * session_id lifecycle:
 * - created once when the SDK is initialised (app launch);
 * - the hide timestamp is recorded on AppHide;
 * - on AppShow the session is rotated when the app stayed in background
 *   for 30 minutes or longer (>= 30 minutes).
 */
export class SessionManager {
    constructor(now = () => Date.now(), create = uuidv4) {
        this.hiddenAt = null;
        this.now = now;
        this.create = create;
        this.current = create();
    }
    get id() {
        return this.current;
    }
    onHide() {
        this.hiddenAt = this.now();
    }
    onShow() {
        if (this.hiddenAt === null)
            return;
        const awayMs = this.now() - this.hiddenAt;
        this.hiddenAt = null;
        if (awayMs >= SESSION_RESET_MS)
            this.current = this.create();
    }
}
