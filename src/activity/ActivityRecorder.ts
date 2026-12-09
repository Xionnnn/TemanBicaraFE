import type { SQLiteDatabase } from 'expo-sqlite';
import type { HistoryItem } from './historyStore';
import { beginActivitySession, endActivitySession, recordActivity, resetMessageSignature } from './activityStore';
import type { ActivitySession } from './activityStore';

type Dependencies = {
  role: 'Student' | 'Teacher'; session: ActivitySession;
  run(work: (db: SQLiteDatabase) => Promise<unknown>): Promise<unknown>;
  uuid(): string; now(): string; onFailure(error: unknown): void;
};

export class ActivityRecorder {
  private deps: Dependencies;
  private closed = false;
  private completing = false;
  private resetId: string;

  constructor(deps: Dependencies) { this.deps = deps; this.resetId = deps.uuid(); }

  private enabled() { return !this.closed && this.deps.role === 'Student'; }

  private submit(work: (db: SQLiteDatabase) => Promise<unknown>): Promise<boolean> {
    const failed = (error: unknown) => { this.deps.onFailure(error); return false; };
    try { return this.deps.run(work).then(() => true, failed); }
    catch (error) { return Promise.resolve(failed(error)); }
  }

  start(): Promise<boolean> {
    return this.enabled() ? this.submit(db => beginActivitySession(db, this.deps.session)) : Promise.resolve(false);
  }

  select(item: HistoryItem): Promise<boolean> {
    if (!this.enabled()) return Promise.resolve(false);
    const event = this.event('asset_selected', [item]);
    return this.submit(db => recordActivity(db, this.deps.session, event));
  }

  complete(items: readonly HistoryItem[]): Promise<boolean> | null {
    if (!this.enabled() || this.completing || !items.length) return null;
    this.completing = true;
    return this.recordAcceptedMessage(items)!.finally(() => { this.completing = false; });
  }

  // The speech coordinator has already accepted and locked this playback request.
  recordAcceptedMessage(items: readonly HistoryItem[]): Promise<boolean> | null {
    if (!this.enabled() || !items.length) return null;
    const event = this.event('message_completed', items);
    return this.submit(db => recordActivity(db, this.deps.session, event));
  }

  clear(): Promise<boolean> {
    if (!this.enabled()) return Promise.resolve(false);
    // Keep a clear boundary even if its SQLite write fails before the next completion.
    this.resetId = this.deps.uuid();
    const at = this.deps.now();
    return this.submit(db => resetMessageSignature(db, this.deps.session, at));
  }

  close(): Promise<boolean> {
    if (!this.enabled()) { this.closed = true; return Promise.resolve(false); }
    this.closed = true;
    const at = this.deps.now();
    return this.submit(db => endActivitySession(db, this.deps.session, at));
  }

  private event(type: 'asset_selected' | 'message_completed', items: readonly HistoryItem[]) {
    return { id: this.deps.uuid(), at: this.deps.now(), type, resetId: this.resetId,
      items: items.map(item => ({ ...item, image: item.image ? { ...item.image } : undefined })) };
  }
}
