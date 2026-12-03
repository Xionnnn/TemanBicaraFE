# Synchronization Rules

## Current scope

Confirmed December 2, 2026. Synchronization is driven by user actions that relate
to Cold data. SQLite is the basis for the account's local changes. These decisions
supersede the October 23 automatic readiness/foreground/connectivity triggers and
timer-based retry proposal.

The user explicitly requested **frontend preparation only**, leaving local UUID
to Cold `int8` identity mapping as a gap. The Cold reference is the newly supplied
Supabase schema image. The existing backend `POST /sync/batches` still returns
`501 contract_pending`; it stores no submitted data. This change does not edit the
backend, apply PostgreSQL migrations, or make Teacher reports consume device data.

The frontend now maintains a durable queue and attempts transport through the
existing route. Its request shape and empty-204 success expectation are provisional
until the backend contract is implemented. No real server acceptance is claimed.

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
Future Cold deletion must apply authenticated ownership checks to the referenced
custom asset. It remains unimplemented while ID mapping is unresolved.

## Provisional transport contract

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
      "recordId": "<local UUID, not a PostgreSQL integer>",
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

An **empty HTTP 204** is the provisional all-or-nothing success signal. The current
backend does not produce that success. Malformed success responses, `501`, missing
responses and other failures acknowledge nothing. After a valid success, the FE
removes only the specific immutable queue operations that were sent. Later local
actions produce new queue rows, so those changes remain pending independently.
No entity-revision protocol or partial acceptance contract has been introduced.

The frontend does not invent a server receipt timestamp. Event `received_at`
remains unchanged until a future backend acknowledgment contract supplies it.
Occurrence times are preserved. Snapshot enrichment for local history may update
the local event's `updated_at`; upload itself does not modify it.

## Failures and account lifecycle

There is no periodic retry timer and no connectivity/foreground upload callback.
After failure, wait for another relevant user action. `429` respects the existing
server cooldown before a subsequent action may retry. The cooldown is process-local;
the durable operation queue survives process death. The server must still enforce
its rate limit after a restart.

Network work runs through `SessionController.withCredential`; SQLite work uses
`withAccount` and the shared `withDatabase` queue. No database transaction is held
open while awaiting HTTP. Logout/switching aborts requests and rejects late work;
backgrounding cancels the uploader. A late successful response after cancellation
does not clear the old account's queue. Server-side stable-ID deduplication remains
part of the ID-mapping gap, so retries cannot yet be certified against Cold storage.

Home shows a nonblocking pending/sending notice for the matching active account.
After process restart, pending operations remain in SQLite and the next relevant
action refreshes status and attempts transport. A `501` notice is not a claim that
any server data was accepted.

## Remaining backend work

- Define local UUID-to-Cold integer mapping and stable-ID retry deduplication.
- Approve/implement the actual request/response, ownership and transactional persistence contract.
- Apply custom asset updates/deletions without altering shared builtins or historical event labels.
- Return real receipt times if local receipt tracking is required.
- Replace the explicit `501`, integrate the matching FE transport contract, and
  verify with isolated PostgreSQL/HTTP tests before claiming end-to-end sync.

No shared Cold database was modified for frontend preparation. Custom image backup,
dictionary cloud storage, cross-device restoration and realtime Teacher updates
remain outside this implementation.

See [frontend verification](SyncFrontendVerification.md) for desktop checks,
Android evidence and the distinction between tested FE behavior and deferred
PostgreSQL ingestion.
