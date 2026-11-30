const assert = require('node:assert/strict');
const { test } = require('node:test');
const { AccountChangedError, OnlineAccessError, SessionController, isStoredSession } = require('../src/auth/session.ts');

const a = { credential: 'credential-a', account: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', username: 'A', role: 'Student' } };
const b = { credential: 'credential-b', account: { id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', username: 'B', role: 'Teacher' } };
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; }
function fixture(initial = { active: null, pendingRevocations: [] }) {
  let saved = structuredClone(initial);
  const opened = [], closed = [], revoked = [];
  const deps = {
    load: async () => structuredClone(saved),
    save: async value => { saved = structuredClone(value); },
    open: async id => { opened.push(id); return { database: { closeAsync: async () => { closed.push(id); } } }; },
    revoke: async credential => { revoked.push(credential); },
    me: async credential => credential === a.credential ? a.account : b.account,
    isUnauthorized: error => error?.status === 401,
  };
  return { deps, opened, closed, revoked, saved: () => saved, create: () => new SessionController(deps) };
}

test('authenticated API work uses only the active account credential', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  const controller = f.create();
  await controller.restore();
  assert.equal(await controller.withCredential(a.account.id, async (credential, signal) => {
    assert.equal(credential, a.credential);
    assert.equal(signal.aborted, false);
    return 'data';
  }), 'data');
  let sent = false;
  await assert.rejects(controller.withCredential(b.account.id, async () => { sent = true; }), AccountChangedError);
  assert.equal(sent, false);
});

test('logout aborts API work and rejects a late response before closing account storage', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  const controller = f.create();
  await controller.restore();
  const started = deferred(), response = deferred();
  let signal;
  const work = controller.withCredential(a.account.id, async (_credential, value) => {
    signal = value; started.resolve(); return response.promise;
  });
  const rejected = assert.rejects(work, AccountChangedError);
  await started.promise;
  const logout = controller.logout();
  assert.equal(signal.aborted, true);
  assert.equal(controller.getSnapshot().account, null);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(f.closed, []);
  response.resolve('old account data');
  await rejected;
  await logout;
  assert.deepEqual(f.closed, [a.account.id]);
});

test('account switching cancels old requests and new requests use the new credential', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  const controller = f.create();
  await controller.restore();
  const started = deferred();
  const work = controller.withCredential(a.account.id, async (_credential, signal) => {
    started.resolve();
    return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
  });
  const rejected = assert.rejects(work, AccountChangedError);
  await started.promise;
  await controller.signIn(async () => b);
  await rejected;
  assert.equal(await controller.withCredential(b.account.id, async credential => credential), b.credential);
  await assert.rejects(controller.withCredential(a.account.id, async () => 'old'), AccountChangedError);
});

test('API 401 blocks online work while leaving SQLite and the local account accessible', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  const controller = f.create();
  await controller.restore();
  await assert.rejects(controller.withCredential(a.account.id, async () => { throw { status: 401 }; }));
  assert.equal(controller.getSnapshot().onlineAccess, 'blocked');
  assert.equal(await controller.withAccount(a.account.id, async () => 'local data'), 'local data');
  await assert.rejects(controller.withCredential(a.account.id, async () => 'blocked'), OnlineAccessError);
  assert.deepEqual(f.closed, []);
  assert.equal(f.saved().active.credential, a.credential);
});

test('API 403 does not block the account and caller cancellation rejects late data', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  const controller = f.create();
  await controller.restore();
  await assert.rejects(controller.withCredential(a.account.id, async () => { throw { status: 403 }; }));
  assert.notEqual(controller.getSnapshot().onlineAccess, 'blocked');
  const abort = new AbortController();
  const started = deferred(), response = deferred();
  const work = controller.withCredential(a.account.id, async () => { started.resolve(); return response.promise; }, abort.signal);
  const rejected = assert.rejects(work, AccountChangedError);
  await started.promise;
  abort.abort();
  response.resolve('late data');
  await rejected;
});

test('restores the verified account locally without network access', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  f.deps.me = async () => { throw new Error('offline'); };
  const controller = f.create();
  await controller.restore();
  assert.equal(controller.getSnapshot().phase, 'signedIn');
  assert.deepEqual(f.opened, [a.account.id]);
  await assert.rejects(controller.reconnect());
  assert.equal(controller.getSnapshot().account.id, a.account.id);
  assert.equal(f.closed.length, 0);
});

test('logout persists revocation and clears active identity before any network call', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  const controller = f.create();
  await controller.restore();
  f.deps.revoke = async credential => {
    assert.equal(credential, a.credential);
    assert.equal(f.saved().active, null);
    assert.deepEqual(f.closed, [a.account.id]);
    throw new Error('offline');
  };
  await controller.logout();
  assert.equal(controller.getSnapshot().phase, 'signedOut');
  assert.deepEqual(f.saved().pendingRevocations, [a]);
  const restarted = f.create();
  await restarted.restore();
  f.deps.revoke = async credential => { f.revoked.push(credential); };
  await restarted.reconnect();
  assert.deepEqual(f.revoked, [a.credential]);
  assert.deepEqual(f.saved().pendingRevocations, []);
});

test('pending revocations use the old account credential before a different login', async () => {
  const f = fixture({ active: null, pendingRevocations: [a] });
  const controller = f.create();
  await controller.restore();
  await controller.signIn(async () => { assert.deepEqual(f.revoked, [a.credential]); return b; });
  assert.equal(controller.getSnapshot().account.id, b.account.id);
  assert.deepEqual(f.opened, [b.account.id]);
});

test('failed revocation blocks a new login and preserves pending work', async () => {
  const f = fixture({ active: null, pendingRevocations: [a] });
  f.deps.revoke = async () => { throw new Error('offline'); };
  const controller = f.create();
  await controller.restore();
  let called = false;
  await assert.rejects(controller.signIn(async () => { called = true; return b; }));
  assert.equal(called, false);
  assert.deepEqual(f.saved().pendingRevocations, [a]);
});

test('logout cancels a late login response without opening or storing that account', async () => {
  const f = fixture();
  const controller = f.create();
  await controller.restore();
  const response = deferred(), started = deferred();
  const login = controller.signIn(async () => { started.resolve(); return response.promise; });
  await started.promise;
  const logout = controller.logout();
  response.resolve(a);
  await assert.rejects(login, /canceled/);
  await logout;
  assert.equal(f.saved().active, null);
  assert.equal(f.opened.length, 0);
});

test('revoked credentials block online access while retaining the local account', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  f.deps.me = async () => { throw { status: 401 }; };
  const controller = f.create();
  await controller.restore();
  await assert.rejects(controller.reconnect());
  assert.equal(controller.getSnapshot().onlineAccess, 'blocked');
  assert.equal(controller.getSnapshot().account.id, a.account.id);
  assert.equal(f.closed.length, 0);
});

test('late account validation cannot restore UI after logout', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  const result = deferred(), started = deferred();
  f.deps.me = async () => { started.resolve(); return result.promise; };
  const controller = f.create();
  await controller.restore();
  const reconnect = controller.reconnect();
  await started.promise;
  const logout = controller.logout();
  result.resolve(a.account);
  await reconnect;
  await logout;
  assert.equal(controller.getSnapshot().phase, 'signedOut');
  assert.equal(f.saved().active, null);
});

test('database errors stop restoration; account switching closes the previous database', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  const controller = f.create();
  await controller.restore();
  await controller.signIn(async () => b);
  assert.deepEqual(f.closed, [a.account.id]);
  assert.deepEqual(f.opened, [a.account.id, b.account.id]);
  f.deps.open = async () => { throw new Error('disk unavailable'); };
  await assert.rejects(controller.signIn(async () => a));
  assert.equal(controller.getSnapshot().phase, 'error');
  assert.equal(controller.getSnapshot().account, null);
});

test('already revoked credentials leave the queue and invalid identity data is rejected', async () => {
  const f = fixture({ active: null, pendingRevocations: [a] });
  f.deps.revoke = async () => { throw { status: 401 }; };
  const controller = f.create();
  await controller.restore(); await controller.reconnect();
  assert.deepEqual(f.saved().pendingRevocations, []);
  assert.equal(isStoredSession({ ...a, account: { ...a.account, id: '../other-profile' } }), false);
  assert.equal(isStoredSession({ ...a, account: { ...a.account, role: 'Admin' } }), false);
});

test('account work runs only for the signed-in account', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  const controller = f.create();
  await assert.rejects(controller.withAccount(a.account.id, async () => 'early'), AccountChangedError);
  await controller.restore();
  assert.equal(await controller.withAccount(a.account.id, async (storage) => typeof storage.database.closeAsync), 'function');
  await assert.rejects(controller.withAccount(b.account.id, async () => 'other'), AccountChangedError);
  await controller.logout();
  await assert.rejects(controller.withAccount(a.account.id, async () => 'late'), AccountChangedError);
});

test('logout and account switching wait for started account work before closing', async () => {
  const f = fixture({ active: a, pendingRevocations: [] });
  const controller = f.create();
  await controller.restore();

  const save = deferred();
  const work = controller.withAccount(a.account.id, () => save.promise);
  const logout = controller.logout();
  await assert.rejects(controller.withAccount(a.account.id, async () => 'during logout'), AccountChangedError);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(f.closed, [], 'the database stays open while work is running');
  save.resolve('saved');
  assert.equal(await work, 'saved');
  await logout;
  assert.deepEqual(f.closed, [a.account.id]);

  await controller.signIn(async () => a);
  const second = deferred();
  const secondWork = controller.withAccount(a.account.id, () => second.promise);
  const switching = controller.signIn(async () => b);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(f.closed, [a.account.id]);
  second.resolve('done');
  await secondWork;
  await switching;
  assert.deepEqual(f.closed, [a.account.id, a.account.id]);
  assert.equal(controller.getSnapshot().account.id, b.account.id);
});
