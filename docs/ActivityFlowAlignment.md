# Activity flow alignment

December 2, 2026 update: Student selections and accepted nonempty sentence-output
presses now create local events, so the 72-hour history can populate during app
use. Session lifecycle and repetition rules were explicitly confirmed by the user.
Actual audio remains deferred and Teacher reports still require server data;
no sync/upload or backend change is included. See
[activity rules](ActivityAndPlaybackRules.md). The December 1 report below retains
its original scope and test evidence.

December 2 validation: all 104 frontend desktop checks passed, including 13 new
activity checks for real SQLite writes, ordered/repeated snapshots, repetition,
clear boundaries, rollback/retry, failed exit recovery, unsupported legacy
storage, ownership, teacher exclusion and logout ordering. TypeScript and Expo
lint passed. Android Expo Go with the actual routed app and a dedicated loopback
API/database verified a completed sentence appearing in local history, unchanged
replay producing no extra row, clear allowing another record, background/foreground
retaining the strip and repetition boundary, and force-stop/reopen retaining
history while starting an empty strip and fresh session. These checks used a real
gallery image with synthetic content, not inserted history fixtures.
Native account switching also retained the Student's history after logout,
Teacher preview on its separate empty catalog, and returning to the Student.
The test finished logged out.
Exact session timestamps and injected write failures were checked with desktop
SQLite; physical-device, TalkBack and standalone-build verification remain separate.
Screenshots are under ignored `.expo/flow-activity-*.png`; the ignored local harness
is `.expo/check_activity_events.py`. No shared Cold database or live email was used.

December 1, 2026. Scope: the user requested alignment with the Activity diagrams
under `docs/Diagram/Activity`, except sentence listening. Modal and page references
come from `docs/Desain UI`, including the tablet dictionary-order confirmation.
Android phones and landscape tablets are the target.

## Implemented behavior

- Register: validated signup returns a credential/account, shows success, and
  confirmation opens/persists the account and navigates to Home. It does not
  require registration email verification or claim the email is verified.
- Logout: confirmation or cancellation precedes the existing account lifecycle.
  Logout preserves SQLite/files and pending online revocations.
- Password recovery: expired local/server reset grants return to Forgot Password
  with an expiry message. Recovery OTP and reset grants retain their ten-minute
  lifetimes and resend cooldown.
- Teacher creation and Student joining: successful API mutations show a result
  dialog; confirmation returns to the updated list.
- Communication browsing: dictionaries, card order, labels, covers and pictures
  are loaded from the same account SQLite as catalog settings. No HTTP request is
  needed. Empty/loading/error/retry states replace mock cards.
- Dictionary creation: persist the cover, insert the tab first, shift existing
  tabs, then show success. Editing updates cover/name/color and position; changed
  order is confirmed before persistence. Confirmed deletion removes dictionary
  memberships while keeping assets available for other dictionaries.
- Image editing: update the asset's effective name/picture across its local
  dictionary memberships; reject conflicting words in any affected dictionary.
  Builtin reset restores original name/path; custom deletion removes its asset
  row and all memberships. Existing history labels stay intact and previous
  picture references/files remain available. Cancelling confirmations ends the
  edit flow without writing.
- Student history: read only this account's `message_completed` events during the
  previous 72 hours, newest first, with ordered/repeated cards and historical
  labels/images. Read 50 rows per page with a stable timestamp/ID cursor. Unsupported
  payloads are identified instead of becoming fabricated sentences.
- Teacher reports: keep the existing authorized Cold API reader and current-
  membership scope; show an empty-history state when no valid activity exists.

## Storage and API changes

Local schema version 2 adds optional dictionary cover and builtin original-path
columns plus technical one-time initialization metadata. Supported version 1
databases upgrade transactionally, preserving rows, memberships and timestamps.
Pre-October-27 label schemas stay untouched and remain unsupported by the catalog;
online account features still work. Newer versions are rejected. No reset is used.
Deleting every dictionary no longer causes starter tabs to reappear.

Registration changes from HTTP 202 verification challenge to HTTP 201
`{ credential, account }`. Deploy compatible FE and BE together. Existing optional
verification routes remain for compatibility. There is no Cold database migration
for this authentication change and no shared database was modified during tests.

Custom/dictionary images are copied to account storage using independent UUID
revision names before transactions, with cleanup if persistence fails. Before
asset changes, valid existing message items missing image snapshots are enriched
with their previous path/source type in the same transaction. Labels and original
event occurrence times are not rewritten; payload changes update `updated_at`.

## Explicit limits

Sentence listening is excluded. Its existing visual-only action has not been
converted into audio or a `message_completed` event writer. No PECS session start/
end/crash policy or synchronization contract has been invented. Student and
teacher history readers work with recorded events, but communication currently
does not generate completed-sentence events or send activity to the Cold API.
An empty history is therefore expected for an account with no recorded events.
There are no bundled builtin picture files yet; starter dictionaries are empty
until actual images are added. Builtin reset is supported for persisted builtin
assets and covered with fixtures.

## Verification

- 91 frontend desktop checks passed, including real SQLite transactions,
  data-preserving migration/rollback, dictionary ordering and deletion, shared
  asset labels, duplicate rejection, failed-copy cleanup, history image/label
  retention, ownership filtering, 72-hour boundary and pagination.
  An additional regression verifies foreign-key enforcement and complete rollback
  for a dangling membership. Native SDK exclusive transactions open a new
  connection, so catalog writes now use the configured account connection with
  `withTransactionAsync`, protected by the account's shared local-work queue.
- TypeScript and Expo lint passed. Backend solution build passed without warnings.
- 127 backend authentication/HTTP/SMTP assertions and 370 class/report/OpenAPI
  assertions passed against dedicated loopback PostgreSQL databases. SMTP tests
  use local capture; Android's API uses a loopback-only mail configuration.

Android Expo Go checks used the actual routed app, SQLite/image storage, and a
dedicated real API/PostgreSQL fixture. Passed on phone portrait:

- Teacher and Student direct registration, success confirmation and Home.
- Logout cancellation and confirmation, class creation/join result dialogs.
- Real gallery selection, persistent dictionary creation, name/order editing,
  order confirmation and cancellation.
- Word creation, image rendering and label edits, repeated card selection and
  clearing, and the genuine empty student-history state.
- Process stop/reopen with retained dictionary/card/image data; Teacher isolation
  from Student catalog, followed by returning to the same Student data.
- Custom asset deletion and dictionary deletion, including cancellation before
  confirmation and their successful result states.
- API-backed teacher report with no valid activity, showing an empty-history
  message rather than invented/zero-only charts, followed by logout.
- After the transaction-connection correction, a full JavaScript reload repeated
  dictionary/word creation, label editing, custom deletion and dictionary deletion
  successfully on Android, followed by logout. The freshly loaded order dialog
  was also visually checked with its icon above the heading.

Tablet landscape 1920x1200 was inspected at normal and 200% system text. Dictionary
and image forms scroll to their actions; order confirmation and cancellation,
category navigation, saved image rendering and communication card labels passed.
The order dialog follows the reference's icon/title/table/action hierarchy and
gray table heading. Evidence is under ignored `.expo/flow-*.png` with the local
test harness `.expo/check_local_flows.py`; fixture image contents are synthetic.

Visual decisions: retain white panels and neutral high-contrast controls from the
supplied designs, keep picture cards and explicit confirmations as focal points,
and use scrolling rather than shrinking readable text on short viewports. Dials:
ENERGY 1 / RHYTHM 1 / MOTION 1. No new decorative motion or visual assets were added.

These checks do not certify physical devices, TalkBack/hardware-keyboard behavior,
or a standalone APK. Populated student history and builtin reset were verified
with desktop SQLite fixtures, not native fixture injection. The existing Expo Go
relaunch/keyboard limits documented in UICompletionVerification.md remain separate;
this is not a claim that the global antislop delivery gate is fully certified.
Only local test databases were used; no live email or shared Cold database writes
were performed. No service should be left running after verification.
