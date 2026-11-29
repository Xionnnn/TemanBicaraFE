# Cold API integration

Inspected November 28, 2026. The frontend calls the existing sibling
`TemanBicaraAPI.MobileAPI` HTTP host. `TemanBicaraAPI` is its application logic
library. No backend source, settings, contracts, or database migrations were
changed for this integration.

## Available features

The current feature controller exposes authentication only. The frontend uses
these existing contracts through `src/auth/api.ts`:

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

There are no API endpoints for classes, class membership/codes, teacher student
lists, teacher history, assets, PECS sessions/events, or synchronization. Those
screens remain labeled UI previews. Saved custom words still use local SQLite
and account-scoped image files. No preview data is sent to the server, and no
provisional business endpoints or direct PostgreSQL connection were introduced.

## Verification

Run the frontend contract tests and existing account/storage checks:

```powershell
node --test scripts/auth-api.test.cjs scripts/auth-session.test.cjs scripts/database-schema.test.cjs scripts/catalog-store.test.cjs scripts/catalog-paging.test.cjs
npx tsc --noEmit
npx expo lint
```

The contract suite exercises all nine HTTP request/response shapes using a local
fixture server, plus validation errors, challenges, rate limiting, response
rejection, timeouts, and retaining local access after 401. These fixtures do not
establish real registration, email delivery, or successful authenticated login.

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
