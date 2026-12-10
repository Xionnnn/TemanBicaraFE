# Synchronization Rules

## Current scope

Implemented December 4, 2026. The action-driven FE queue now sends UUID batches to
an implemented `POST /sync/batches`. The Cold API validates ownership and commits
sessions, events and custom asset metadata before returning an empty HTTP 204.
The user reports that Cold UUID columns have been migrated; this work applies no
migration to any application database. Migration `005` is required for an older
bigint Cold database. Legacy integer records received new UUIDs and may still
require reconciliation with pre-existing device identities.

Confirmed December 2: SQLite is the basis for the account's local changes. A
relevant explicit action requests upload; automatic readiness, foreground/network
restoration and periodic retries do not. Confirmed December 4: use existing Cold
tables, protect global builtin assets and derive custom asset existence from Hot.
No `sync_operations` table or server tombstones are added. See the sibling API's
[contract and limitations](../../TemanBicaraAPI/docs/Synchronization.md).

This is Hot-to-Cold upload. Dictionary/cloud image backup, data download, account
restoration from Cold and cross-device merging are excluded.

## Action triggers

Persist local work first. A relevant explicit action then requests an asynchronous
attempt to send all pending changes for that active account. Network failure does
not block picture selection, sentence composition, or local history.

| Action | Frontend behavior |
| --- | --- |
| Student opens/leaves communication, appends a card, confirms output, or clears the strip | Persist affected sessions/events, then request an attempt. Teacher preview records no activity. |
| Create, edit, reset or delete an asset through catalog services | Persist local changes, then request an attempt. Only custom asset metadata enters the queue; builtin global metadata stays protected. |
| Explicit successful login or registration confirmation | Request an attempt after the correct account database is open. |
| Navigate to class/roster/report data, refresh it explicitly, or submit a class mutation | Request an attempt for the caller's local queue; class operations retain their existing API behavior. |
| Create/edit/delete a dictionary or add an existing asset membership | Local dictionary work does not independently trigger synchronization. |
| Restore an account automatically, restore connectivity, or return to foreground | No automatic upload. Wait for the next relevant action. The class-code dialog's automatic foreground refresh also does not trigger sync. |
| Logout/account switch or backgrounding | Cancel the active uploader. Preserve pending data. Session closure during account teardown may enqueue data for a later action under the same account. |

Logout is not delayed by a network upload. Credential revocation and existing
account-isolation rules remain in effect. Pending records are never sent under a
different account's credential.

Connectivity is checked on an action, using the existing NetInfo connection hint.
An actual API response determines whether delivery is possible; a network link
alone does not prove API availability. This also permits the existing USB/LAN
development connection when public-internet reachability cannot be established.

## Local queue and migration

SQLite version 3 adds technical table `sync_outbox` and seven SQL triggers.
The initializer upgrades supported v1/v2 databases transactionally without resetting
data. It preserves unsupported pre-October-27 label schemas at v1 and rejects
unknown newer versions.

The migration queues existing sessions/events/custom assets once, then tracks
new inserts and meaningful updates in the transaction of the domain write. An
asset deletion queues its previous identity/metadata before the record disappears.
Queue rows have stable random operation IDs and an increasing sequence, so they
survive restart and retain operation order. A failed queue write rolls back the
corresponding domain statement/transaction; existing communication error handling
remains nonblocking.

The queued entities are:

- Sessions: times and local identity, with account ownership validated before transport.
- Events: local identity/session reference, event type, occurrence/update times,
  and the supported version-1 historical labels/ordered items.
- Custom assets: local identity, effective/default names, source type and timestamps,
  including explicit deletion operations.

Dictionary data, image bytes, local file paths/URIs, local image snapshots, and
technical metadata/signatures are not sent. Event projection strips local `image`
objects from payloads while preserving IDs, labels and repetition. Builtin asset
personalization never overwrites shared global metadata. Event/session history is
not deleted when an asset is deleted.

Only explicit asset deletions are queued. An empty account database is not treated
as authorization to delete unrelated server records or another device/account's data.
Cold deletion checks authenticated ownership of the referenced custom asset and
never changes shared builtin assets or deletes activity history.

Before each attempt, pending asset IDs are joined to current Hot rows in the same
SQLite SELECT. Present means upsert with the latest names/times; absent means delete
using retained queue metadata, even for an older queued upsert. Each operation ID
is preserved for local acknowledgment. This also handles deletions beyond the first
100 queued operations and edits after a device clock change. A mutation during an
upload creates another queue row and is sent in the following batch.

## Transport contract

`src/sync/api.ts` sends the active bearer credential to `POST /sync/batches`:

```json
{
  "version": 1,
  "batchId": "<attempt UUID>",
  "operations": [
    {
      "operationId": "<stable 32-character queue identifier>",
      "entity": "session",
      "action": "upsert",
      "recordId": "<local UUID>",
      "data": {
        "startedAt": "<UTC timestamp>",
        "endedAt": null,
        "createdAt": "<UTC timestamp>",
        "updatedAt": "<UTC timestamp>"
      }
    }
  ]
}
```

Entity values are `session`, `event` and `asset`. Only custom assets currently
emit `delete`; the other supported operations are `upsert`. Event data includes
`sessionId`, `eventType` and `payload`; asset data includes `assetName`,
`defaultName` and `sourceType`. Ownership comes from authenticated identity, not a
caller-selected `userId` inside the transmitted data.

Each batch contains at most 100 operations and fits a conservative 512 KiB UTF-8
budget. A single oversized or malformed pending record remains queued and blocks
that ordered batch; it is not silently discarded. Normal success drains subsequent
batches, while overlapping actions share one uploader.

An **empty HTTP 204** is the all-or-nothing success signal after server commit.
Malformed success responses, missing responses and other failures acknowledge
nothing. After valid success, the FE removes only the specific queue operation IDs
that were sent. Later local
actions produce new queue rows, so those changes remain pending independently.
No entity-revision protocol or partial acceptance contract has been introduced.

The Cold API sets event `received_at` from its clock on first insertion and retains
it on replay. The empty 204 does not return receipt times, so Hot `received_at`
remains unchanged. Occurrence times are preserved. Snapshot enrichment for local history may update
the local event's `updated_at`; upload itself does not modify it.

## Failures and account lifecycle

There is no periodic retry timer and no connectivity/foreground upload callback.
After failure, wait for another relevant user action. `429` respects the existing
server cooldown before a subsequent action may retry. Cooldown deadlines are kept
in memory per account and survive background cancellation and switching away from
and back to the account. They expire without triggering an automatic upload.
Cooldowns reset when the application process ends; the durable operation queue
survives process death. Persistent cooldown storage and adding a server sync rate
limiter are deferred for the current school/thesis scope. Server sync rate limiting
is not currently configured in application code; external hosting limits have not
been verified.

Network work runs through `SessionController.withCredential`; SQLite work uses
`withAccount` and the shared `withDatabase` queue. No database transaction is held
open while awaiting HTTP. Logout/switching aborts requests and rejects late work;
backgrounding cancels the uploader. A late successful response after cancellation
does not clear the old account's queue. Cold UUIDs deduplicate session/event
inserts; event snapshots are immutable, and old session updates cannot reopen a
closed session. Session parents must already exist or precede their events in the
batch. Ownership failures roll back the complete batch. Teachers can sync their
custom metadata but cannot upload Student sessions/events through preview.

Home shows a nonblocking pending/sending notice for the matching active account.
After process restart, pending operations remain in SQLite and the next relevant
action refreshes status and attempts transport. Only valid empty-204 delivery
clears sent operations; failure retains the pending notice.

## Limits and remaining verification

No server receipt table or deletion tombstone exists, as requested. `operationId`
and `batchId` are transport identifiers and are not persisted by Cold. The normal
FE re-reads Hot asset state on each retry and has one ordered uploader. However,
the server cannot identify a deliberately replayed obsolete asset upsert after its
row was deleted, or retain ownership for a deleted UUID. Requests arriving out of
order from multiple devices, including an old request arriving after a newer one
committed, have no guaranteed conflict resolution. Cancellation does not undo a
server commit. Asset IDs are not reused by normal local catalog creation.

Do not infer a deletion from an empty Hot database. Only pending asset IDs are
reconciled; unrelated server data is retained. There is no cross-device pull,
asset-image-byte backup or dictionary cloud storage. Legacy UUID reconciliation
and long-duration queue growth remain separate concerns.

December 4 disposable PostgreSQL/HTTP checks verified real FE schema/outbox/
coordinator/transport ingestion, replay, offline retention, explicit custom deletion
after a lost response and report consumption. No configured application database
was written. Successful ingestion still needs Android app/physical-device and
hosted API checks. See [verification evidence](SyncFrontendVerification.md).
