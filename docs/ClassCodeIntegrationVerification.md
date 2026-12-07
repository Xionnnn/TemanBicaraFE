# Class-code frontend integration verification

December 3 note: this is historical evidence for the original database-backed
codes. The current implementation preserves the wire/UI contract but stores codes
in BE memory; `003`/`004` are retired, and restart invalidates active codes. See
[current API integration](ApiIntegration.md) before using this report for setup.

December 1, 2026. Scope: connect the existing Teacher code dialog and Student
class-settings flow to the implemented Cold API. The backend's contract is in
`TemanBicaraAPI/docs/ClassJoinCodes.md` in the sibling repository.

## Changes

`classesApi.joinCode` posts the class ID and regeneration flag; `classesApi.join`
posts a normalized code. Both use the existing authenticated transport. Response
validation rejects wrong-class codes, malformed codes/timestamps, lifetimes outside
the ten-minute contract, and invalid class summaries. No request includes a caller
UUID from the form, and credentials remain inside `withCredential`.

Teacher Add Student retrieves the active code when the dialog opens. New Code
explicitly regenerates; reopening and Retrieve Active Code reuse a valid code.
Countdown timing uses server timestamps and monotonic elapsed time, conservatively
subtracting round-trip duration. Expired codes become an expiry message. Busy/error
states hide old codes; uncertain regeneration errors direct the user to retrieve
the current code. Closing refreshes the roster and class counts. Returning from
the background revalidates the open dialog. There is no polling or realtime feed.

Student Add Class now opens the real join form. Input errors remain in the dialog;
server failures preserve the draft. Pending requests disable input, confirm, and
cancel. A 429 response starts a cooldown using Retry-After. Success adds/replaces
the returned class without duplicate rows and refreshes the server list. Repeated
joins follow the backend's idempotent membership behavior. Cancel/reopen resets
the draft. Account transitions and unmounting cancel pending requests and reject
late results through the existing hooks/controller.

The visual direction remains the supplied Figma monochrome dialogs: one code/input
area, readable status text, large controls, and the existing confirmation icons.
The new retrieval button recovers uncertain server state; regeneration follows the
approved activity diagram. ENERGY 1, RHYTHM 2, MOTION 1 remain unchanged. Scrollable
dialogs support short landscape viewports and the Android keyboard.

## Automated checks

Passed `npx tsc --noEmit` and `npx expo lint` without errors or lint warnings.
All 71 desktop regression tests passed:

```powershell
node --test scripts/classes-api.test.cjs scripts/auth-api.test.cjs scripts/auth-session.test.cjs scripts/database-schema.test.cjs scripts/catalog-store.test.cjs scripts/catalog-paging.test.cjs
```

The class suite exercises all eight API methods and both regeneration modes,
including routes/bodies/bearer headers, code normalization, response rejection,
expiry timing/latency, permission/ownership/invalid-code errors, Retry-After,
cancellation, and timeout without automatic resend. Existing session checks cover
account-bound credentials, logout/switch cancellation, late-result rejection, and
preserved SQLite access after 401. These are desktop checks, not native persistence
certification.

## Android checks

The actual Expo Router application ran in Expo Go against the real ASP.NET Core
host and the dedicated loopback PostgreSQL database `temanbicara_fe_class_tests`.
Verified test accounts used normal login and UUID-scoped local initialization.
There was no real email delivery or shared Cold DB write.

| Check | Result |
| --- | --- |
| Teacher opens a code, closes, and reopens | Same server code and unchanged expiry; displayed values inspected. |
| Explicit New Code | Server code changes and the displayed replacement matches. |
| Countdown expiry | Shortened test-fixture expiry reaches Kedaluwarsa; New Code recovers. |
| API outage during regeneration | Previous code disappears; recovery guidance appears; retrieval works after API restart. |
| Student empty input and replaced code | Clear validation/server errors; failed join retains the form and code. |
| Cancel and reopen | Empty draft; no membership mutation. |
| Lowercase valid code | Real membership appears in the API and refreshed Student list. |
| Duplicate join | Success with one membership and one visible class row. |
| Teacher roster after Student join | Student appears when the Teacher detail flow is reopened. |
| Request held by a database row lock | Input, cancel, and confirmation disabled until completion. |
| Real API rate limit | Error and 60-second cooldown visible; confirmation disabled; membership unchanged. |
| Phone portrait | Dialogs inspected at 1080x2424. |
| Tablet landscape, text 200% | Actual 1920x1200 screenshots inspected; code readable, join input and confirmation usable with the software keyboard. |
| Scrolled Teacher dialog at 200% text | All three controls reachable; regeneration changes the server code. |
| Android Back | Cancels an idle join dialog and closes the Teacher code dialog. |

The continuously updating countdown prevented UIAutomator's idle dump from
completing, so active-code checks used screenshots, observed control coordinates,
and server comparisons. Idle/error/pending forms also used accessibility dumps.
The emulator initially showed a System UI startup failure; restarting Expo Go
after bundle readiness recovered. No new application JavaScript errors were
observed in the completed flows. Display and keyboard settings were restored.

Contrast checks passed: `#626262` on white 6.10:1, `#9B1C1C` on white 8.15:1,
`#111827` on `#BDBDBD` 9.44:1, and input boundary `#737373` on white 4.74:1.
The existing focused controls and readable neutral text remain unchanged.

## Remaining verification and deployment

Apply backend migration `004-class-join-codes.sql` after `003` through the normal
Cold DB deployment process. Neither was applied to the shared database by these
checks. SQLite, dependencies, native configuration, backend source, and offline
picture communication were not changed.

Physical Android devices, TalkBack, and hardware-keyboard traversal were not
verified in this integration. The previously recorded Expo Go hardware-Escape
issue and standalone-build limitation in `UICompletionVerification.md` remain
open; this report does not claim that the full antislop delivery gate is clean.
