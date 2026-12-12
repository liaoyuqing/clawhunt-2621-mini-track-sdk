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
  private current: string;
  private hiddenAt: number | null = null;
  private readonly now: () => number;
  private readonly create: () => string;

  constructor(now: () => number = () => Date.now(), create: () => string = uuidv4) {
    this.now = now;
    this.create = create;
    this.current = create();
  }

  get id(): string {
    return this.current;
  }

  onHide(): void {
    this.hiddenAt = this.now();
  }

  onShow(): void {
    if (this.hiddenAt === null) return;
    const awayMs = this.now() - this.hiddenAt;
    this.hiddenAt = null;
    if (awayMs >= SESSION_RESET_MS) this.current = this.create();
  }
}