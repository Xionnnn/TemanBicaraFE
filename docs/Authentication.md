# Authentication implementation

## Active-session offline access, December 10, 2026

The confirmed flow keeps the same account active until explicit Logout. After
successful online Login, startup restores that account from SecureStore and opens
its UUID-scoped local database without requiring an API call. While offline, an
active session skips Login and goes to Home; local catalog, composition, installed
offline TTS voices and local history remain available. Force stop/restart is not Logout.

Login's redirect now also permits local continuation while offline if server
access was previously marked blocked. This navigation does not unblock server
authorization: `withCredential` still rejects a blocked credential. When connected,
the blocked state still leaves Login available for online reauthentication.
Network/server failure does not clear the local account or substitute another UUID.

Logout clears the active identity and retains the existing pending revocation
handling. A subsequent Login requires the API, even for an account previously
used on the device. No offline password verifier, local password authentication,
new dependency, storage migration or backend change is added. Connectivity recovery
retains the existing validation and action-driven sync rules; simply restoring
the account does not upload its queue.

Twenty focused lifecycle/Login component tests, TypeScript and Expo lint passed.
Device checks still need to verify real SecureStore restoration, startup without
Metro, force stop and local data availability on Android. The blackbox checklist's
existing session-restoration and Logout cases describe this confirmed boundary.

December 1, 2026 Activity Diagram alignment supersedes the registration flow in
the dated snapshot below. Registration now returns `201 { credential, account }`
without sending an email or marking the email as verified. The frontend holds
the response only in memory, displays the success modal, and on confirmation
opens the account database, persists the credential, and enters Home. Login and
bearer validation no longer require `email_verified_at`. Existing verification
endpoints remain available for compatibility; they are not part of signup/login.
Password recovery still verifies an emailed OTP. Logout now requires confirmation
and continues to preserve account files and queue failed online revocations.
See [flow alignment](ActivityFlowAlignment.md) for scope and verification.

November 28, 2026: see [the current API integration guide](ApiIntegration.md) for
the available endpoints, Android USB/emulator setup, response validation,
rate-limit handling, and the limits of live verification. The dated original
snapshot below is retained as historical context.

Password recovery was added November 10, 2026; see [PasswordRecovery.md](PasswordRecovery.md)
for the current recovery flow, API dependency, and database migration. The original
authentication snapshot below retains its October 29 scope and verification history.

Implemented October 29, 2026 from the approved registration/login plan. Email verification
occurs once at registration; it is not an extra factor at subsequent logins. Both roles
can register publicly. A verified email does not establish school affiliation.

## Flow

Signed-out startup opens Login. Daftar opens registration with Guru/Siswa selection,
username, password, confirmation, and required email. Registration creates an unverified
Cold DB account and requests a six-digit SMTP code. The verification screen supports
expiry errors, limited attempts, and resend. Successful verification opens the registration
success dialog; Masuk returns to Login. Login opens the existing UUID-scoped database and
navigates to `/home`, which is intentionally blank for both roles.

No PECS sessions or activity events are created by this flow. Feature policies, student
communication screens, teacher dashboards, and synchronization remain outside this change.
The backend `Authorization/Policies/` directory contains only `.gitkeep`.

## Backend and configuration

The implementation is in the sibling `TemanBicaraAPI` repository. Its README documents
server setup, HTTP contracts, secrets, and its executable service/HTTP checks. Configure
database and SMTP credentials through .NET user secrets or server environment variables;
the example settings file is deliberately not loaded automatically.

`scripts/cold-db-auth.sql` is a one-time migration for the previously aligned empty
Cold DB. It changes users and all user foreign keys to UUID, requires and normalizes
account uniqueness, seeds Teacher/Student roles, and adds account authentication and
verification state. It aborts if affected records exist instead of dropping records.
The backend has an identical copy in `Database/001-auth.sql`. It was applied during this task.
`scripts/cold-db-auth-check.sql` checks live constraints with test records rolled back.

Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_API_URL` to the API base
address reachable from the test device, without `/auth`. Local Android development
supports HTTP through the documented USB forwarding or emulator setup. Use HTTPS
with a device-trusted certificate for hosted/release use. Do not put database or
SMTP secrets in `EXPO_PUBLIC_*` variables. Install dependencies with `npm install`,
then `npx expo start`. See [the Android connection steps](ApiIntegration.md#android-development-connection).

## Credential and account lifecycle

The backend uses PasswordHasher for password storage and issues an opaque protected bearer
credential using ASP.NET Core Data Protection. It is not a JWT or OAuth/OIDC issuer. Its
payload includes user UUID, password stamp, random identifier, and `auth_version`.
It intentionally has no fixed expiry, per the approved until-logout requirement.
Every API authentication checks the current account, email verification, role, password
stamp, and account version. Persist and protect the server key ring across restarts.

The frontend stores one small account journal in Expo SecureStore, with no biometric
prompt: active credential/account plus any pending logout revocation. It stores no password.
SQLite activity and images remain in their existing account directories. SecureStore
does not encrypt SQLite or replace the SQLite persistence mechanism.

Startup restores local account access without requiring a successful API call. Foreground
and connectivity recovery attempt validation. Connectivity is only a hint; requests still
handle server/network failure. A 401 blocks online access but preserves the local account.
The authentication context exposes connectivity and online authorization state for later
feature controls. The blank screen intentionally exposes no placeholder controls.

Logout first hides account UI and atomically stores a cleared active identity plus the
old credential queued for revocation. It closes the account database without deleting files.
The queue survives restart and is sent using the original account credential before a new
explicit login. Server logout increments auth_version only if the old version still matches,
so duplicate delivery cannot revoke a later credential version. A 401 means that queued
credential is already invalid and can be discarded. Offline server revocation is delayed
until reconnection; copied credentials remain usable until the server invalidates them.

The client authentication service implements logout; its visible control is deferred with
the home screen. There is no activity/session anchor or fake shared account. Authentication
work is serialized and late responses are ignored after logout or another account operation.

## Design and validation

The supplied reference controls the light theme and form layout. ENERGY 1 / RHYTHM 1 /
MOTION 1. Product name is text rather than an invented logo. Single-column forms support
scrolling and keyboard avoidance; selected roles have border and color feedback; labels
and live errors support assistive technology. Minimum control height is 50, and links
have minimum height 44. Only the success modal fades. Dark mode is not shipped.

Text contrast was checked: white on button #525252 is 7.81:1, white on disabled #666666
is 5.74:1, body #4B5563 on #FAFAFA is 7.24:1, and error #9B1C1C on #FAFAFA is 7.81:1.

Run `node --test scripts/auth-session.test.cjs scripts/database-schema.test.cjs`,
`npx tsc --noEmit`, `npx expo lint`, and `npx expo-doctor`. Android/iOS exports verify
bundle compilation; they do not establish native persistence or successful screen interaction.

Control behaviors inspected in source: Daftar/Masuk links navigate; Guru/Siswa changes
selection; Daftar validates and requests registration; Verifikasi submits the code; Kirim
Ulang respects the cooldown; the success dialog's Masuk and Android close return to Login;
startup retry reopens the account. Native click-through, screen-reader focus, device restart,
real SMTP delivery, and API access from a phone still require configured services/devices.
No device click-through PASS is claimed from code inspection or bundle export.

Execution results: 14 desktop lifecycle/schema tests passed; the backend's 58 service,
HTTP, and SMTP assertions passed using an in-memory repository and a loopback SMTP capture
server. Live PostgreSQL constraint checks passed with rolled-back fixtures. TypeScript,
lint, and Android/iOS bundle exports passed. Expo Doctor passed 19/20 checks, flagging
pre-existing patch differences for Expo, FileSystem, SQLite, and React Native. npm also
reports advisories in the existing Expo tooling tree; no forced SDK downgrade or broad
dependency repair was performed. A vulnerable cryptography dependency introduced by
MailKit was pinned to patched version 10.0.13; the backend build has no warnings.

At completion, `.env.local` and the backend's local user-secrets file were absent. Real
database/API and external email operation still need the server secrets described above.
