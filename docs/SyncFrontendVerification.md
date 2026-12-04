# Frontend synchronization verification

## December 4, 2026: recorder-to-teacher report verification

The earlier ingestion bridge inserted activity rows directly through fixture SQL.
That left the ActivityRecorder-to-report connection unverified. The expanded bridge
now uses the production `ActivityRecorder`, activity store, SQLite schema/triggers,
shared database queue, SyncCoordinator, HTTP transport and frontend report decoder.
The backend fixture creates a class through the Teacher API, issues a join code,
and joins the Student through the real endpoint before recording activity.

Two file-backed SQLite databases represent different authenticated accounts.
The fixture records **Saya / mau / minum**, accepts output, clears the strip, then
records **Saya / minum**. Repeated unchanged output requests add no completion.

| Metric | Expected | Observed |
| --- | ---: | ---: |
| Recorded sentences | 2 | 2 |
| Card occurrences | 5 | 5 |
| Saya | 2 | 2 |
| mau | 1 | 1 |
| minum | 2 | 2 |

The Student session contains five `asset_selected` and two `message_completed`
events. The teacher report counts only completed-sentence items, avoiding double
counting selections. Historical labels remain unchanged after an asset rename or
delete. Teacher preview creates no session/event writes. No new tracking event,
report table, schema migration or production behavior change was necessary.

Additional results:

- PASS: offline recording stays local, and pending IDs survive SQLite close/reopen.
- PASS: connectivity restoration alone sends nothing; a later action uploads.
- PASS: account switching after server commit but before acknowledgment ignores the
  late result, preserves the old queue, and uploads only the new account's records.
  Returning to the original account safely resends its unchanged event UUIDs.
- PASS: deliberate duplicate batch delivery does not inflate the teacher report.
- PASS: custom deletion after a simulated lost response follows current Hot state.
- PASS: removal excludes the Student without deleting the seven historical events.
  Rejoining excludes the former membership's activity; a new accepted sentence
  then produces one sentence/two words for the new membership.
- PASS: actual `TeacherHistoryView.tsx` server-rendering consumes the real validated
  response and agrees on top-word frequency, total usage, table order and caption.
  Width/font-scale inputs cover 400/1, 1200/1 and 1200/2.

The component check replaces React Native primitives, layout/status wrappers and
the query hook with test adapters. It verifies rendering logic, not native layout,
presses, TalkBack, actual device files or network callbacks. No Android was attached;
this is not a new Expo Go, physical-device or standalone-build verification run.

The guarded BE suite passed **538 class/sync/OpenAPI assertions**, including 166
sync assertions and the recorder/report/component bridge. All 127 FE desktop tests
and TypeScript/Expo lint passed. Run the bridge through ClassChecks with
`TEMANBICARA_FE_ROOT` as described in the API's
[sync guide](../../TemanBicaraAPI/docs/Synchronization.md). Credentials are synthetic
and passed through the child-process environment. Only disposable loopback
PostgreSQL and task-owned temporary SQLite files were used. The application Cold
DB, application accounts and schema were not changed.

The older ingestion-only run passed 524 class/sync/OpenAPI and 127 separate auth
regression assertions. Hosted deployment, native filesystem persistence, long queues
and out-of-order multi-device conflicts remain unverified or unsupported. Earlier
Android evidence below applies to the old 501 path.

## December 2, 2026: historical frontend preparation

December 2, 2026. Scope: the confirmed action-driven FE preparation in
[synchronization rules](SyncronizationRules.md). UUID-to-Cold-integer mapping and
actual backend ingestion remain deferred. The existing API was not modified;
its real `POST /sync/batches` returned `501 contract_pending` throughout the run.

### Automated checks

- PASS: `npx tsc --noEmit`.
- PASS: `npx expo lint`.
- PASS: `node --test scripts/*.test.cjs`, 122 checks, including 18 synchronization
  checks in `scripts/sync.test.cjs`.

The synchronization suite covers version-2 migration/backfill and rollback,
transactional enqueueing, retained custom-asset deletion metadata, payload
projection, account ownership, persisted operation IDs after database reopening,
offline behavior, failed transport, malformed responses, ordered batches,
mutations during upload, overlapping actions, cancellation, rate-limit cooldown,
failed acknowledgment and the UTF-8 batch budget. Successful empty-204 delivery
and queue removal are fixture tests; the real backend does not implement them.

### Android checks

The actual routed app ran in Expo Go on an Android emulator. A dedicated local
PostgreSQL fixture supplied synthetic Student/Teacher accounts through the real
loopback API. An HTTP observation proxy forwarded the API's unchanged responses
and recorded sync bodies/statuses, without recording authorization headers or
login credentials. No shared PostgreSQL instance was used.

| Result | Observed behavior |
| --- | --- |
| PASS | Explicit Student login upgraded an existing account database and attempted its pending migration/backfill queue. The real 501 response left Home showing pending data. |
| PASS | A gallery-based custom card was created online, selected and completed offline, then deleted through the catalog confirmation. Composition, local history and deletion remained usable without an HTTP sync attempt. Actual TTS remains deferred. |
| PASS | Re-enabling connectivity alone caused no sync POST. Opening class settings then attempted the pending queue, including the deleted card's metadata. |
| PASS | Retried payloads retained the original operation IDs and excluded local image paths/snapshots. |
| PASS | Force-stop/reopen preserved pending operations and the deletion operation ID. Automatic account restoration caused no upload; the next class action retried. Local history remained available. |
| PASS | Switching to the Teacher account neither uploaded the Student queue nor displayed its pending notice. Explicit Student login resumed that Student's queue. |
| PASS | The pending notice was visually inspected in phone portrait and a 1920-by-1200 landscape viewport with Android font scale 2.0. Text remained inside the viewport and navigation remained usable. The run ended logged out. |

Changing the emulator's display configuration initially interrupted Expo Go's
module initialization (`ExpoSQLite` missing). Reopening the experience after a
full stop restored it and the landscape check passed. This does not establish
standalone-build or physical-tablet behavior.

### Scoped UI delivery gate

The UI addition is passive status text under the existing Home actions. It follows
the approved neutral Home styling: ENERGY 1 / RHYTHM 1 / MOTION 1. The existing
communication action stays primary. Gray text, inherited readable typography and
16-unit spacing distinguish status without adding another control, animation or
decorative asset.

- Hard gate PASS: the new text reports actual coordinator state, adds no control
  or navigation, and fits both inspected viewports. `#4B5563` on `#F7F8F9` exceeds
  WCAG AA contrast. Existing Home controls were exercised in the native run.
- Purpose gate PASS: no decorative techniques or assets were introduced; the
  notice explains pending/sending state without blocking communication.
- Liveliness PASS: the existing communication-first hierarchy and calm visual
  treatment are preserved; no layout redesign was required.
- Quality locks PASS: native checks covered offline, 501, account switching and
  restart; the notice uses a polite accessibility live region and has no fixed
  height that clips scaled text.

### Remaining verification at that date

Real PostgreSQL ingestion, integer ID mapping, server deduplication, authoritative
deletion and receipt timestamps cannot be verified against the current 501
endpoint. Successful fixture delivery is not evidence of those features.
Physical Android devices/tablets, TalkBack announcements, an installed standalone
build and long-duration queue growth remain separate checks. No iOS verification
was performed, following the project's current Android scope.
