import type { PendingBatch, SyncOperation } from './store';

export type SyncSnapshot = {
  accountId: string | null; phase: 'idle' | 'checking' | 'sending' | 'offline' | 'pending' | 'blocked'; pending: number;
};
type Run = { accountId: string; abort: AbortController; again: boolean; promise: Promise<void> };
type Dependencies = {
  account(): string | null; foreground(): boolean; online(): Promise<boolean>; now(): number; uuid(): string;
  read(accountId: string): Promise<PendingBatch>;
  send(accountId: string, batchId: string, operations: SyncOperation[], signal: AbortSignal): Promise<void>;
  acknowledge(accountId: string, operations: SyncOperation[]): Promise<void>;
};

export class SyncCoordinator {
  private deps: Dependencies;
  private current: Run | null = null;
  private retryAt = new Map<string, number>();
  private listeners = new Set<() => void>();
  private snapshot: SyncSnapshot = { accountId: null, phase: 'idle', pending: 0 };
  constructor(deps: Dependencies) { this.deps = deps; }
  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private publish(snapshot: SyncSnapshot) { this.snapshot = snapshot; this.listeners.forEach(listener => listener()); }
  private valid(run: Run) {
    return this.current === run && !run.abort.signal.aborted && this.deps.account() === run.accountId && this.deps.foreground();
  }

  cancel = () => {
    this.current?.abort.abort(); this.current = null;
    this.publish({ accountId: null, phase: 'idle', pending: 0 });
  };

  trigger = (accountId: string): Promise<void> => {
    if (this.deps.account() !== accountId || !this.deps.foreground()) return Promise.resolve();
    const now = this.deps.now();
    for (const [account, deadline] of this.retryAt) if (deadline <= now) this.retryAt.delete(account);
    if (this.current?.accountId === accountId) { this.current.again = true; return this.current.promise; }
    if (this.current) this.cancel();
    const run: Run = { accountId, abort: new AbortController(), again: true, promise: Promise.resolve() };
    this.current = run;
    run.promise = this.drain(run).finally(() => { if (this.current === run) this.current = null; });
    return run.promise;
  };

  private async drain(run: Run) {
    const accountKey = run.accountId.toLowerCase();
    let pending = this.snapshot.accountId === run.accountId ? this.snapshot.pending : 0;
    try {
      while (run.again && this.valid(run)) {
        run.again = false;
        this.publish({ accountId: run.accountId, phase: 'checking', pending });
        let batch = await this.deps.read(run.accountId);
        if (!this.valid(run)) return;
        pending = batch.pending;
        if (!pending) { this.publish({ accountId: run.accountId, phase: 'idle', pending: 0 }); continue; }
        if (this.deps.now() < (this.retryAt.get(accountKey) ?? 0)) { this.publish({ accountId: run.accountId, phase: 'blocked', pending }); return; }
        const online = await this.deps.online();
        if (!this.valid(run)) return;
        if (!online) { this.publish({ accountId: run.accountId, phase: 'offline', pending }); return; }
        while (batch.operations.length && this.valid(run)) {
          this.publish({ accountId: run.accountId, phase: 'sending', pending });
          await this.deps.send(run.accountId, this.deps.uuid(), batch.operations, run.abort.signal);
          if (!this.valid(run)) return;
          await this.deps.acknowledge(run.accountId, batch.operations);
          if (!this.valid(run)) return;
          batch = await this.deps.read(run.accountId);
          if (!this.valid(run)) return;
          pending = batch.pending;
        }
        if (this.valid(run)) this.publish({ accountId: run.accountId, phase: pending ? 'pending' : 'idle', pending });
      }
    } catch (error) {
      if (!this.valid(run)) return;
      const failure = error as { status?: number; resendAfter?: number };
      if (failure?.status === 429) this.retryAt.set(accountKey, Math.max(this.retryAt.get(accountKey) ?? 0,
        this.deps.now() + Math.max(1, failure.resendAfter ?? 60) * 1000));
      this.publish({ accountId: run.accountId, phase: [401, 403, 429, 501].includes(failure?.status ?? 0) ? 'blocked' : 'pending', pending });
    }
  }
}
