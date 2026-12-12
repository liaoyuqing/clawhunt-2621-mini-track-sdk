/**
 * session_id lifecycle:
 * - created once when the SDK is initialised (app launch);
 * - the hide timestamp is recorded on AppHide;
 * - on AppShow the session is rotated only when the app stayed in background
 *   strictly longer than 30 minutes.
 */
export declare class SessionManager {
    private current;
    private hiddenAt;
    private readonly now;
    private readonly create;
    constructor(now?: () => number, create?: () => string);
    get id(): string;
    onHide(): void;
    onShow(): void;
}
