# Cold API integration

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
| Register | `POST /auth/register` | 202, verification ticket, masked email, resend delay |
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

The backend additionally provides these operations as of November 30:

| Operation | Endpoint | Frontend integration |
| --- | --- | --- |
| List the authenticated account's classes | `GET /me/classes` | Teacher classes and Student class settings |
| Create a class as Teacher | `POST /classes` | Add Class dialog |
| List students of a managed class | `GET /classes/{classId}/students` | Teacher student list |
| Remove a student's class membership | `DELETE /classes/{classId}/students/{studentId}` | Teacher removal confirmation |
| Leave a class as Student | `DELETE /me/classes/{classId}` | Student leave confirmation |

Teacher class deletion, join codes, teacher reports, and synchronization endpoints
are not implemented. Their actions show unavailable notices or disabled controls;
example classes, students, codes, and activity charts are not mixed with real class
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
