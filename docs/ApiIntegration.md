# Cold API integration

December 4, 2026 synchronization implementation: `POST /sync/batches` now commits
UUID session/event/custom-asset batches and returns empty 204. The FE transport is
connected, reprojects pending custom assets from current Hot state, and removes
only successfully sent queue IDs. No extra Cold table or live database migration
was introduced. See [sync rules](SyncronizationRules.md) and the sibling API's
[contract](../../TemanBicaraAPI/docs/Synchronization.md) for ownership, transactions,
retry limits and verification. Real SQLite -> HTTP -> PostgreSQL checks passed on
a disposable fixture; successful sync in the Android app remains unverified.
Earlier dated entries below describe their original implementation stage.

December 4, 2026 identity update: the BE model now expects UUID session/event/asset
IDs and event-to-session FK. Apply reviewed manual migration `005` before running
that model against a legacy bigint database. This work did not migrate the local
application DB or Supabase. Endpoint paths/class IDs are unchanged; class and role
IDs stay numeric. Synchronization ingestion remains 501. See the sibling API's
[migration guide](../../TemanBicaraAPI/docs/ActivityUuidMigration.md).

December 3, 2026 schema alignment: class-code endpoints now use a server-process
runtime store, with no additional Cold table, column or unique owner index.
The former backend migrations `003` and `004` were retired. Codes still last ten
minutes and reuse/regenerate through the same FE contracts; restarting BE
invalidates codes. Run one API instance. Class/student memberships remain in
PostgreSQL. The configured local database and Supabase were not changed. Older
dated verification notes describe their original implementation.

December 2, 2026 frontend sync preparation: action-driven queueing and provisional
`POST /sync/batches` transport are present. The backend still returns `501
contract_pending`, which never acknowledges delivery. Local UUID-to-Cold integer
mapping remains a user-approved gap; backend source/schema are unchanged. See
[current synchronization rules](SyncronizationRules.md) before interpreting this
as working PostgreSQL synchronization.

December 1, 2026 Activity Diagram alignment: registration now returns the same
credential/account shape as login with HTTP 201. Confirming the registration
success modal establishes the local account and opens Home. Email verification
is no longer required for signup/login; recovery OTP verification remains.
Class creation and joining now wait for confirmation of their success dialogs.
See [flow alignment](ActivityFlowAlignment.md). No new sync endpoint was implemented.

December 1, 2026 activity-report integration: the Teacher class row's history
action now opens the API-backed Riwayat Kelas dan Siswa view and requests
`GET /classes/{classId}/activity-summary`. It displays each current student's top
word, total card-word occurrences, and ranked frequency table from recorded
`message_completed` payloads. Removed students are excluded. As confirmed by the
user, activity starts at the student's current membership joined_at; rejoining
starts a new report interval. See the sibling backend's `docs/ActivityReports.md`.

The frontend validates report identity, metric/scope, UTC timestamps, student
uniqueness, sorted word frequencies, and matching totals. Refresh/loading/access
errors hide prior statistics; malformed responses never become zero-activity data.
Twenty word rows per student are initially rendered, with an explicit More action.
The UI identifies data received by the server and warns about unusable event
payloads. It writes no activity and does not implement device activity uploads.
There are now nine connected class operations; only batch sync remains a backend
`501` scaffold. No report schema migration is needed.
See [report verification](ActivityReportVerification.md) for the 76 desktop checks,
370 backend class checks, 122 auth regressions, and real-API Android emulator checks.

December 1, 2026 class-code integration: `POST /classes/{classId}/join-code`
and `POST /me/classes/join` are now called by the Teacher and Student dialogs.
The first returns `{ classId, code, expiresAt, serverTime }`,
reuses an active code, and creates a ten-minute code when absent/expired; sending
`{ regenerate: true }` forces replacement. The Student endpoint accepts `{ code }`
and returns the existing class-summary shape. The December 3 runtime store replaces
the original database-backed storage; `003`/`004` are no longer required. Full
contracts and local verification are in the sibling
`TemanBicaraAPI/docs/ClassJoinCodes.md`.

Teacher student lists open the real code dialog through Add Student. Opening,
manual retrieval, and returning from the background request the active code with
`regenerate: false`; Create New Code sends `true`. The countdown uses server-relative
remaining time and a monotonic elapsed clock, subtracting the request duration so
network delay does not extend it. Expiry hides the code and permits regeneration.
During loading, regeneration, or errors, the previous code is hidden. After an
uncertain regeneration result, Retrieve Active Code recovers the server state.
Closing sends no revocation and refreshes the roster/class counts. Other devices'
joins require that refresh; there is no polling or realtime feed.

Student Add Class opens the code form. Eight-character input is normalized and
validated before transport. The dialog retains errors and input on failure,
disables editing/confirmation/cancel while pending, and handles `429 Retry-After`
with a local cooldown. Successful joining replaces/adds the returned class summary
without duplicate rows, closes the form, and refreshes the list. Repeated joins
use the backend's idempotent membership behavior. Cancel/reopen clears the draft.
Requests retain account-scoped cancellation, server `401` handling, the shared
15-second timeout, and no automatic mutation retries. SQLite is unchanged.
TypeScript, Expo lint, and all 71 desktop tests passed. Real API/isolated PostgreSQL
Android checks covered phone portrait and tablet landscape at 200% text, including
code lifecycle, outage recovery, joins, pending controls, and rate-limit cooldown.
See [Class-code verification](ClassCodeIntegrationVerification.md) for the scope,
screens exercised, and remaining device/accessibility checks.

November 30, 2026 update: the frontend now calls the five class and membership
endpoints listed below. It shares the authentication HTTP transport and uses
account-scoped credential access. Backend contracts and test
instructions are in `TemanBicaraAPI/docs/ClassEndpoints.md` in the sibling repository.

Inspected November 28, 2026. The frontend calls the existing sibling
`TemanBicaraAPI.MobileAPI` HTTP host. `TemanBicaraAPI` is its application logic
library. No backend source, settings, contracts, or database migrations were
changed for this integration.

## Available features

The frontend currently uses these authentication contracts through `src/auth/api.ts`:

| Screen or operation | API request | Successful response |
| --- | --- | --- |
| Register | `POST /auth/register` | 201, credential and account |
| Verify email | `POST /auth/verify-email` | 204 |
| Resend verification | `POST /auth/resend-verification` | 200, replacement verification challenge |
| Login | `POST /auth/login` | 200, opaque credential and account UUID/username/role |
| Refresh online identity | `GET /auth/me`, bearer credential | 200, account |
| Logout | `POST /auth/logout`, bearer credential | 204 |
| Request password recovery | `POST /auth/forgot-password` | 202, recovery ticket, masked email, resend delay |
| Verify recovery code | `POST /auth/verify-password-reset` | 200, reset token and expiry in seconds |
| Change password | `POST /auth/reset-password` | 204 |

Success bodies are checked before screens receive them. Invalid JSON, unexpected
response shapes, invalid account UUIDs, and unknown roles are rejected. The
credential is opaque and is never decoded as a JWT. Structured validation errors
are included in the existing form error message. Verification/recovery challenges
are retained when the server returns them with an error, including mail delivery
failure. Cooldowns use the response body or `Retry-After`; email verification now
updates its resend timer even when a rate-limit response contains no ticket.
Requests time out after 15 seconds. There is no automatic retry of mutations.

Wi-Fi/mobile connectivity allows a request attempt even if NetInfo reports no
public internet reachability, so a reachable development API on the local network
is usable. Actual request success still determines server availability.

SecureStore credential persistence, UUID-scoped SQLite opening, offline account
restoration, and queued logout revocation retain their existing behavior. A server
401 blocks online authorization without deleting the local account or its data.
See [account storage](sqlite.md) and [authentication](Authentication.md).

## Android development connection

The existing backend launch profiles currently use port 5210. Start the API from
its repository in a separate terminal, using its existing local configuration:

```powershell
dotnet run --project .\TemanBicaraAPI.MobileAPI --launch-profile http
```

For one USB-connected physical Android device, run this from the frontend root:

```powershell
.\scripts\android-usb.bat
```

The script finds ADB through `ANDROID_HOME`, `ANDROID_SDK_ROOT`, `PATH`, or standard
Windows SDK locations. It forwards ports 8081 and 5210 and starts Expo Go with
`EXPO_PUBLIC_API_URL=http://127.0.0.1:5210` for that process only. It leaves
`.env.local` unchanged. Enable USB debugging and accept the device authorization
prompt first. The script requires one physical device; it intentionally uses
`adb -d`. It does not start or reconfigure the API.

For an Android emulator, set `.env.local` to:

```dotenv
EXPO_PUBLIC_API_URL=http://10.0.2.2:5210
```

Alternatively, use `http://127.0.0.1:5210` and run
`adb -s emulator-5554 reverse tcp:5210 tcp:5210`. Use the actual emulator serial if
it differs. A phone's loopback address reaches the development PC only after
`adb reverse`. LAN testing requires an API listener and firewall reachable by
the device; the frontend cannot change those server settings.

Use the API base address without `/auth`. Hosted/release use requires HTTPS with
a certificate trusted by Android. HTTP is intended for local development with
Expo Go or the existing debug manifest. No release cleartext exception or TLS
validation bypass was added. Expo embeds `EXPO_PUBLIC_*` values in the bundle;
store no database, SMTP, or privileged credentials there. Fully reload the app
after changing the URL. See the official [Expo environment variable guide](https://docs.expo.dev/guides/environment-variables/)
and [React Native networking guide](https://reactnative.dev/docs/network).

## Integration boundary

The frontend uses these class operations as of December 1:

| Operation | Endpoint | Frontend integration |
| --- | --- | --- |
| List the authenticated account's classes | `GET /me/classes` | Teacher classes and Student class settings |
| Create a class as Teacher | `POST /classes` | Add Class dialog |
| List students of a managed class | `GET /classes/{classId}/students` | Teacher student list |
| Remove a student's class membership | `DELETE /classes/{classId}/students/{studentId}` | Teacher removal confirmation |
| Leave a class as Student | `DELETE /me/classes/{classId}` | Student leave confirmation |
| Delete an entire class as its Teacher (December 1) | `DELETE /classes/{classId}` | Teacher class deletion confirmation |
| Retrieve/regenerate the Teacher's class code | `POST /classes/{classId}/join-code` | Add Student code dialog |
| Join a class as Student | `POST /me/classes/join` | Student Add Class form |
| Read activity of current class students | `GET /classes/{classId}/activity-summary` | Teacher history charts and frequency tables |

Class deletion is implemented in the backend as of December 1, using one teacher
per class and transactional removal of the class and all memberships. It returns
`204` on success, `404` for missing/inaccessible classes, and `409` for ambiguous
legacy ownership. The approved schema retains its existing composite Teacher
membership key; the API enforces its ownership rules without an extra unique
index. The frontend delete action is
now connected through `classesApi.deleteClass`. Its confirmation explains that the
class and all memberships will be removed while student accounts/history remain.
The controls are locked while pending, and the class disappears only after `204`.
A `404 class_not_found` removes the inaccessible row and refreshes the list with
an availability message; it does not claim that the current request deleted it.
Other failures keep the dialog and class visible, including ownership conflicts.
Network/timeout failures retain the existing uncertain-outcome guidance. There is
no automatic mutation retry, and account/unmount cancellation remains in force.

December 1 deletion verification: TypeScript, Expo lint, and all 65 desktop tests
passed. The six-operation HTTP contract check includes the exact delete route,
bearer header, and empty request body. Additional cases cover permission/ownership
errors, malformed success responses, cancellation, and timeout without resend.
Android Expo Go tests used the actual routed app and ASP.NET Core host against an
isolated PostgreSQL database. Cancel preserved the server class; unavailable API
feedback kept the dialog/class; a held database row kept confirmation/cancel disabled
during deletion and repeated taps. A populated class was deleted with teacher and
student lists verified through the API afterward. An externally deleted class
returned `404` and produced an availability message plus an empty list, rather than
a false success claim. The confirmation was inspected in phone portrait and verified
in tablet landscape (1920x1200) at 200% text with cancel and successful deletion.
No shared Cold DB, production credentials, SQLite schema, or dependencies changed.
Physical-device verification remains separate. The historical deletion run did
not change the shared database; the December 3 implementation no longer requires
migration `003`.
Restoring the emulator's display settings triggered an Expo Go native EventEmitter
initialization error; a full app restart recovered. Configuration recovery in a
standalone Android build remains unverified.

Batch sync is implemented through `src/sync/api.ts` and the account coordinator.
Teacher reporting, join-code retrieval/replacement, and Student joining are
connected through `classesApi.activitySummary`, `classesApi.joinCode`, and `classesApi.join`.
Example classes, students, codes, and activity charts are not mixed with real class
data. Academic year is displayed as `-`, since the API does not provide it.
Saved custom words still use local SQLite and account-scoped image files.
The frontend has no direct PostgreSQL connection.

`src/classes/api.ts` validates server summaries, student UUIDs, UTC join timestamps,
counts, and safe numeric class IDs. `useClassRequests.ts` owns query/mutation state;
screens render loading, empty, retry, and failure states. Mutations update visible
data only after server success and then reload the affected list. Teacher removal
also refreshes class counts. Mutation failure keeps the confirmation/form open.
Submitting is locked while the request is pending; mutations are never retried
automatically. A timeout, connection failure, or invalid success response may occur
after the server committed a mutation. The UI asks users to close the dialog and
refresh the list before trying again; canceling HTTP does not roll back the server.

`SessionController.withCredential` supplies the active account's credential without
exposing it in React state. Logout, restoration, and sign-in cancel outstanding class
requests. Unmounting cancels the screen's requests. Late/canceled results cannot
update the next account, and account storage waits for started work to settle before
closing. A `401` blocks online operations while preserving the local account and
SQLite; `403` denies only that operation. These class lists are not cached in SQLite
or queued for offline changes. Core picture communication remains independent.
Both class routes require a signed-in account with the appropriate Teacher/Student
role; backend class membership checks remain authoritative.

## Verification

Run the frontend contract tests and existing account/storage checks:

```powershell
node --test scripts/classes-api.test.cjs scripts/auth-api.test.cjs scripts/auth-session.test.cjs scripts/database-schema.test.cjs scripts/catalog-store.test.cjs scripts/catalog-paging.test.cjs
npx tsc --noEmit
npx expo lint
```

The authentication contract suite exercises all nine HTTP request/response shapes using a local
fixture server, plus validation errors, challenges, rate limiting, response
rejection, timeouts, and retaining local access after 401. These fixtures do not
establish real registration, email delivery, or successful authenticated login.

The class contract suite exercises all five requests with a loopback fixture server,
response validation, permission/conflict errors, cancellation, and timeout behavior.
Session tests check account-bound credentials, logout/switch cancellation, rejection
of late results, and preservation of local storage after `401`. On November 30 all
62 desktop tests, TypeScript, and Expo lint passed. Fixtures alone do not establish
native behavior or deployment correctness.

November 30 Android verification used the actual Expo Router app in Expo Go on an
Android emulator, the existing ASP.NET Core HTTP host on a separate loopback port,
and verified fixture accounts in an isolated PostgreSQL 18 database. It exercised
real login, teacher class isolation, class creation and duplicate-name errors,
student-list loading, removal cancel/confirm, refreshed counts, unavailable actions,
API shutdown/restart with stale-data feedback and manual retry, and tablet landscape
at normal and 200% system text. Student checks covered account switching without
teacher data, joined classes, leave cancel/confirm, and the empty-list state after
leaving both fixture classes. Restarting Expo Go restored the Student account and
reloaded the persisted empty membership list from the API. Phone portrait was checked for the teacher table,
creation form, and student list. No application Cold DB records or real email
services were used. Physical-device, hosted deployment, and cross-device membership
changes remain separate checks.

With the real API running in Development, run:

```powershell
node scripts/api-smoke.cjs http://127.0.0.1:5210
```

This checks all nine routes against the running API's OpenAPI document, submits
empty login input to exercise validation, and checks that `me` and `logout`
reject an invalid credential. It creates no accounts, sends no mail, and does not
perform an authenticated logout. It does not verify database connectivity or a
successful account lifecycle. Actual email verification, password recovery,
authenticated login/logout, and native account persistence require a configured
test account and mail service.

November 28 verification results: all 49 desktop checks passed, along with
TypeScript and Expo lint. The live OpenAPI/validation/unauthorized smoke check
passed. A separate login probe using a random, unregistered username returned
401 `invalid_login` from the running API. On the actual Android login screen in
Expo Go, the same kind of probe displayed the backend's incorrect-credentials
message and cleared the password. Stopping the API displayed the connection-error
message; retrying after restarting it reached the real login endpoint again.
The Android bundle compiled in Metro. This was a phone-portrait connection check,
not a successful authenticated lifecycle, mail-delivery test, tablet layout
review, or standalone release-build verification. No test account was created.
