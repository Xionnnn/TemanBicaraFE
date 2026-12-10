# SQLite and Account Storage

December 9, 2026 TTS: `app_metadata` key `speech.voice.v1` stores the selected
device voice identifier in the existing account database. Reads/writes use
`withAccount` and the shared database queue. This preference is local, creates
no sync outbox operation, and requires no schema/version change. A missing or
invalid identifier falls back to the first available Indonesian voice; it does not prove offline
availability. A preference storage failure does not block voice selection or
audio during the current catalog session. See [TTS](TTS.md).

December 10, 2026 builtin PECS content: catalog load seeds the 98 bundled assets,
13 categories and the protected `asset default` dictionary in one transaction per
account, without changing schema version 3. Existing `app_metadata` stores
`builtin_catalog_version`, `builtin_dictionary:<id>` and `protected_dictionary:<id>`.
These distinguish content updates, deleted categories and service-level deletion/
membership protection. Supported v1/v2 schemas still use the existing initializer
upgrade before catalog access; unsupported legacy schemas remain untouched.
Seed failures roll back the entire pack and retry on a later catalog read. Builtin
metadata does not enter the sync outbox. No configured application database was
opened or changed while implementing this feature. See [builtin assets](BuiltinAssets.md).

December 4, 2026 sync implementation: existing v3 `sync_outbox` now uploads through
the implemented UUID Cold endpoint. Pending custom asset IDs are projected from
current Hot existence/metadata; a deleted row becomes delete even if an older
upsert is still pending. Successful empty 204 clears only sent queue IDs. Hot
`received_at` is unchanged because receipt timestamps are not returned. No new
SQLite migration/table or Cold table is added. See [sync rules](SyncronizationRules.md).
The dated preparation notes below describe their earlier stages.

December 4, 2026 Cold ID alignment: the BE now has a UUID model and manual `005`
migration for session/event/asset IDs. Hot SQLite UUIDs/schema are unchanged. No
Cold database was migrated by this work. New records can share device UUIDs once
the migration and future ingestion are applied; old Cold records require separate
reconciliation with existing device identities. See [sync rules](SyncronizationRules.md).

December 2, 2026 frontend sync preparation: schema version 3 adds `sync_outbox`
and transactional SQL tracking of sessions, events, custom-asset updates and asset
deletions. Supported v1/v2 upgrades preserve domain data and queue existing eligible
rows. All reads/writes still use the initialized account connection and shared
queue. No HTTP request runs inside a SQLite transaction. Custom files, dictionaries
and builtin global metadata remain local/protected. Transport remains provisional:
the backend returns 501 and local-to-Cold ID mapping is explicitly deferred.
See [current synchronization rules](SyncronizationRules.md) for triggers,
acknowledgment, deletion scope and limitations. Earlier version-2 notes below are
retained as migration history.

December 2, 2026: the communication catalog now writes Student PECS sessions and
activity to the existing Hot tables. `app_metadata` keys
`activity.last_message:<session-id>` store the last completed signature atomically
with its event; keys are removed on normal close or abandoned-session recovery.
Every activity operation uses `withAccount` and the shared `withDatabase` queue on
the configured connection. Account closure waits for accepted work, attempts to
close open sessions, then closes SQLite. No schema migration or deletion of
historical records is introduced. See [activity rules](ActivityAndPlaybackRules.md)
for lifecycle, snapshots, repetition, failures and the temporary output-button
trigger while TTS is deferred. These writes do not implement pending sync bookkeeping.

These rules supplement [AGENTS.md](../AGENTS.md). Read them before changing
account storage, switching/logout, SQLite, migrations, or local image persistence.

## Account isolation and lifecycle

Support one active account at a time, with separate persistent storage for every
account that has used the device. The native database is created on Android/iOS
when that account is opened, not inside the Git repository.

```text
document/profiles/<account-uuid>/
  temanbicara.db
  custom-images/
```

- Use the stable UUID from authenticated identity, never an email or username.
  UUID shape validation does not establish authentication.
- Sessions, events, asset metadata, dictionaries, and custom images are scoped
  to the account. Bundled image files are shared application resources.
- Logout must not automatically delete local data.
- Before switching, finish/cancel account-specific work, close the old connection,
  clear account-specific UI state, and open the new account's storage.
- Never upload account A's pending data under account B. Follow
  [synchronization rules](SyncronizationRules.md) for in-flight work and acknowledgments.
- Do not open a fake shared account to bypass unfinished authentication.

Credential handling and offline account restoration are implemented separately from
SQLite; see [authentication](Authentication.md). PECS sessions do not authenticate users.
Native persistence and switching still require device verification.

## Existing initializer

The app uses `expo-sqlite` and `expo-file-system`.
`src/database/database.ts` exposes `initializeDatabase()` and
`openUserDatabase(userId)`. Pass the verified account UUID returned by Cold API;
open once and reuse the returned connection. The authentication controller connects
this initializer to successful login/restoration and closes it on logout/account switching.

The initializer normalizes UUIDs, creates persistent profile/custom-image
directories, and opens a dedicated native connection. It enables WAL and foreign
keys, initializes transactionally using `user_version`, rejects newer schema
versions, and closes the connection if initialization fails. Reopening preserves
existing data; native persistence and switching still require device verification.

Example for a future authenticated caller:

```ts
import { openUserDatabase } from '../database/database';
import { withDatabase } from '../database/workQueue';

// Run after authenticating/restoring the active account; reuse this connection.
const local = await openUserDatabase(authenticatedUser.id);

const sessions = await withDatabase(local.database, () => local.database.getAllAsync(
  'SELECT * FROM sessions WHERE user_id = ? ORDER BY started_at DESC',
  local.userId,
));

// On logout/account switch: first stop sync and finish/cancel outstanding queries.
await local.database.closeAsync();
// This does not delete the account's files.
```

## Migration and write requirements

- Reuse `src/database/`; preserve transactional initialization, foreign-key
  enforcement, and schema version checks.
- Add versioned migrations for schema changes. Editing only the initial schema
  does not upgrade existing installations.
- Never reset a user's database to avoid a migration. Preserve existing data or
  explicitly resolve conversion rules before a destructive migration.
- Bind user-provided data with `runAsync`/`getAllAsync` parameters. Reserve
  `execAsync` for trusted, static migration SQL.
- Store GUIDs and UTC ISO-8601 timestamps as TEXT. Generate IDs once and retain
  them during retries. Event `created_at` is the original occurrence time;
  initially `updated_at = created_at`, and upload alone does not change it.
- `sessions.user_id` records ownership and must match the active account; there
  is no local users table or local FK for that column.
- `sessions.ended_at` permits NULL for active sessions.
- Validate event payload semantics in application code; `json_valid(payload)`
  only checks JSON validity. Follow [activity rules](ActivityAndPlaybackRules.md).
- Store relative custom-image references; resolve bundled images through the
  catalog and `source_type`. See [asset rules](AssetsAndDictionaries.md).
  A custom asset's `path` is `custom-images/<asset-id>.<ext>`, relative to the
  profile directory. The picked file is copied there before the database
  transaction; if the copy or transaction fails, the copy is deleted unless an
  asset row uses it. Adding an already saved asset to another dictionary copies no
  file. Never store the picker's temporary cache URI.
- Account work (catalog reads and saves) runs through `SessionController.withAccount`,
  which rejects work for an account that is no longer active. Logout and account
  switching wait for started work before closing the connection.
- Class HTTP operations use `SessionController.withCredential`, which binds the
  request to the active account and cancels it during account transitions. These
  requests settle before the previous account's database closes. A server `401`
  blocks online class operations without deleting or closing the local account.
  Class lists and memberships are not added to the SQLite schema.
- Update storage documentation and schema tests whenever storage behavior changes.

## Current schema

December 1, 2026: version 2 upgrades the post-October-27 version 1 schema in a
transaction on the account connection before it is exposed. It preserves all existing rows, foreign keys, occurrence
times and receipt times. Fresh databases include the same upgrade. Added local
extensions are `dictionaries.dictionary_image_path` (nullable cover reference),
`assets.builtin_path` (original builtin image reference), and technical table
`app_metadata` (one-time starter initialization). These are explicit extensions
to the five Hot ERD domain tables, with no Cold schema change.
After deleting every dictionary, reopening keeps the catalog empty.

Catalog reads/writes are serialized per database and run within the active account's
`withAccount` work. Image revisions get independent UUID file names. Dictionary
deletion removes its memberships but keeps asset rows; custom asset deletion removes
all memberships and the asset row. Before image edits/reset/deletion, existing
valid message items without an image snapshot gain the previous path/source type.
Labels, order, event IDs and occurrence times are retained. Updated payloads get
the current `updated_at`; old image files remain for local history.

Expo SDK 58's `withExclusiveTransactionAsync` creates another connection, which
does not inherit connection-scoped `foreign_keys`. Catalog transactions therefore
use `withTransactionAsync` on the initialized account connection. Every local read
and write goes through `withDatabase`, preventing queries from interleaving with
these transactions. Future local activity writers must use the same queue.

The earlier pre-October-27 schema is left unchanged at version 1 so online account
features remain accessible. The catalog refuses its competing label fields until
a separate conversion decision is made; no data is reset. The following version 1
description is retained as migration history.

The initial version 1 schema now defines the five tables in the latest Hot ERD: `sessions`, `event_logs`,
`assets`, `dictionaries`, and `assets_dictionaries`. It replaces `assets.label`
with required `default_name`, removes `asset_settings`, adds required
`dictionary_color`, renames membership `position` to `display_order`, and adds
nullable event `received_at`. Leave `received_at` NULL until server receipt is known;
it does not replace pending/acknowledgment tracking.

This is a schema-definition update only, as requested on October 27, 2026.
The version number is unchanged and no migration is included. Existing databases
already marked version 1 are not modified by the initializer and will retain
their earlier structure. A later upgrade requires a versioned migration.

| Area | Earlier initial schema | Current initial schema or remaining decision |
| --- | --- | --- |
| Asset labels | `assets.asset_name`, `assets.label`, and nullable `asset_settings.label_override` | `asset_name` and required `default_name`; the editable role of `asset_name` and legacy conversion rules remain unresolved. |
| Per-asset settings | Unique, required `asset_settings.assetid`; nullable font size and letter spacing | `asset_settings` removed; label customization remains required. |
| Dictionary color | Absent | Required `dictionary_color`. |
| Membership ordering | `assets_dictionaries.position` | `display_order`; dictionary tab ordering also uses `dictionaries.display_order`. |
| Sync bookkeeping | No durable pending/acknowledgment mechanism or local `received_at` | Nullable `received_at` exists; durable bookkeeping remains unresolved. |

Foreign keys prevent deleting referenced parents by default; no cascading history
deletion is added. Image/history retention and deletion workflows remain open.
The implemented Hot DB has no event-level `asset_path`. Builtin asset seeding
and cloud image uploads are not implemented. Interim starter dictionaries are
seeded on the first catalog load (see [asset rules](AssetsAndDictionaries.md)).
The catalog refuses a database that still has the older version 1 structure
instead of writing to it; that upgrade still needs a versioned migration.

Resolve the mapping of legacy `asset_name`, `label`, and `label_override` and the
color for existing dictionaries before implementing a migration from the earlier schema.
See [implementation status](ImplementationStatus.md).

## Native verification

This custom-directory initializer targets Android/iOS, not web SQLite storage.
After native dependencies are added, rebuild existing development builds.

Once an authenticated lifecycle is connected, verify on both platforms:

1. Open account A, insert a session with A's ID, and restart the app.
2. Reopen A and confirm the session remains.
3. Close A, open B, and confirm B cannot see A's session.
4. Reopen A and confirm A's data is still present.

Desktop SQLite tests do not establish native filesystem persistence or live
account switching. Report the device checks actually performed.
