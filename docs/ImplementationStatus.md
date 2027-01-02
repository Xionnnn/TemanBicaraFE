# Implementation Status

December 30, 2026 tablet rotation: tablets may now be used in portrait and landscape and
follow the system rotation setting. Phones still stay in portrait. This replaces the tablet
rules in the orientation note below. `src/orientation.ts` keeps the same 600 dp check but
requests the default orientation on tablets. `plugins/withTabletOrientation.js` and its
Android 16 manifest property are removed: with no tablet lock to protect they have no
purpose, and the API 37 recheck no longer applies. The expo-screen-orientation native module
still needs a new APK and must not ship as an OTA update to older APKs.

Tested on desktop: TypeScript, Expo lint and all 212 desktop tests, including five
orientation tests. A browser simulation with DOM adapters rotated both catalog screens
between 1280x800 and 800x1280. Rotation on real phones and tablets is not checked yet; see
BB-UX-03 in the [blackbox checklist](BlackboxTestingChecklist.md).

December 30, 2026 Android orientation lock: phones stay in portrait and tablets in
landscape, including a 180-degree turn between the two landscape directions, on every
screen and dialog. A device counts as a tablet when the shorter side of its screen is at
least 600 dp. `RootLayout` applies the lock once at startup through `src/orientation.ts` and
the new expo-screen-orientation 58.0.4 dependency, without waiting for account restore. A
failed lock is ignored and the app stays usable. `orientation` in `app.json` stays `default`,
because one value cannot serve both device types; a device held the other way can show that
direction briefly at startup. iOS, layouts and existing landscape styles are unchanged.

Android 16 ignores orientation locks on screens of 600 dp and up for apps targeting API 36,
which this SDK does. The local config plugin `plugins/withTabletOrientation.js` adds the
opt-out property to MainActivity so the tablet lock applies there. Android drops this opt-out
for apps targeting API 37: recheck tablet orientation on every Expo SDK upgrade. The native
module and the manifest property need a new APK and must not ship as an OTA update to older
APKs.

Tested on desktop: TypeScript, Expo lint, Android JavaScript export, all 213 desktop tests
including six new orientation tests, and `expo config --type introspect`, which shows the
property once in MainActivity. Expo Doctor passed 19/20 checks; the failure is still the
version alignment of 12 existing packages. No device check has been made yet; see BB-UX-03
in the [blackbox checklist](BlackboxTestingChecklist.md).

December 28, 2026 catalog editor scrolling (items 8 and 9): Pengaturan Katalog now shows
every picture of a dictionary in one list that scrolls by touch and with the up/down
arrows, like Katalog Gambar. This replaces the "on hold" status of items 8 and 9 in the
note below and the November 29 rule of eight tablet and four phone slots per page. The
add-word card appears once, first in the list; `asset default` still has none. The scroll
position stays when a dialog opens or closes and after editing, resetting or deleting a
picture or editing the open dictionary. It returns to the top after adding a word and when
the open dictionary is switched, created or deleted. The unused paging helper and its tests
are removed. Katalog Gambar behavior, storage, APIs and dependencies are unchanged.

Tested on desktop: TypeScript, Expo lint and all 207 desktop tests, including five new grid
tests. A browser simulation of the real screen with DOM adapters and an in-memory catalog
confirmed the scroll rules above, and reaching the last of 98 pictures with the arrows, at
phone and tablet landscape sizes. Still to check on devices: touch scrolling, position after
typing in a dialog with the keyboard open, and smoothness with 98 pictures. All cards render
at once and the grid re-renders on each scroll event; if it stutters, keep the scroll offset
in a ref and update state only when an arrow changes between enabled and disabled.

December 28, 2026 UI feedback fixes (items 1 to 6): the catalog and Pengaturan Katalog
backgrounds follow the selected dictionary color, with #3F4940 kept for loading, error,
missing and invalid colors. Dictionary tabs are filled with their color; the selected tab
has a thick border and bold label. Text on these backgrounds is #111827 or #FFFFFF,
whichever has the higher WCAG contrast. Cards and active grid arrows have darker borders;
disabled grid arrows are hollow. The sentence strip has a scroll indicator that follows
position and content width. Clear and speak are spaced 40 apart from width 600, and
evenly across the header below that. Delete, reset, leave and logout dialogs show confirm
first, then cancel. The OK button after joining a class uses the existing dialog button
colors. On Android the status and navigation bars are hidden app-wide through
expo-status-bar and the new expo-navigation-bar 58.0.4 dependency and config plugin.
This native module needs a new Android build and must not ship as an OTA update to older
APKs. Tablet keyboard overlap (item 7) and catalog pagination (items 8 and 9) are on hold
and unchanged. No schema, API or sync change is included.

Tested on desktop: TypeScript, Expo lint, Android JavaScript export and all 206 desktop
tests, including new tests for the indicator math and text contrast. Expo Doctor passed 19/20 checks; the failure is the
version alignment of 12 existing packages, not expo-navigation-bar. Component previews with
DOM adapters measured header spacing, indicator movement, and unchanged card and tab bar
sizes on phone and tablet widths. For some mid-tone custom colors the best text contrast is
4.2:1, below the 4.5:1 AA level; the six suggested colors, black and white all pass.
Still to check on devices: hidden bars on every screen, with dialogs open, after closing
the keyboard and after returning from the gallery or another app; plus colors, indicator,
header spacing, dialog order and large system text on phone and tablet.

December 10, 2026 sync cooldown fix: canceling an uploader no longer clears a
received 429 deadline. In-memory deadlines are scoped by account, retained across
background and account switch/return, and removed after expiration on a later
trigger. Expiration alone does not send data. No SQLite persistence, backend rate
limiter, sync trigger change or schema migration is included. Process termination
still clears cooldowns while pending operations remain durable. Targeted regression
tests cover background cancellation and A/B/A account isolation.

December 10, 2026 color picker reference update: dictionary creation/editing now
uses a hue ring, a saturation/value diamond, and three RGB sliders with byte values,
step buttons and accessibility adjustment actions. The existing HEX field and six
suggested colors are unchanged. Colors remain opaque six-digit RGB; no alpha or
storage migration is introduced. Android PanResponder locking is retained, and
each drag keeps its initial control until release/cancellation. Ten color-math
tests, TypeScript, Expo lint and Android export passed. Component previews with
DOM adapters checked phone/tablet widths; native touch and rendering still need
device verification. Blackbox expectations were updated without changing markers
or recorded results.

December 10, 2026 active-session offline access: the user confirmed local access
uses the same stored session until Logout. Startup restoration already opened
the authenticated UUID's local data without an API call. Login now redirects an
active session to Home while disconnected even if online access was previously
blocked; that server block itself remains enforced. Logout still clears active
identity, and new Login still requires online authentication. No offline password
verification, dependency, migration, backend or synchronization trigger change is
included. Four new route/lifecycle tests plus the 16 existing session tests passed,
as did TypeScript and Expo lint. Native startup/persistence remains a device check.

December 10, 2026 saved-word picture preview: CreateWordModal now uses the shared
asset image resolver for saved-word thumbnails and the selected-word preview.
Bundled builtin images, account-local custom files and personalized builtin pictures
can display without requiring an imageUri for a bundled resource. Thumbnails use
contain to preserve the complete picture. Selection still locks the image and
confirmation reuses the original asset ID; editing the label clears that selection.
All 19 focused catalog/preview tests, TypeScript, Expo lint and Android export passed.
Three new component tests cover all 98 builtin references, custom/missing pictures,
selection/switching, confirmation identity and gallery draft retention. Native
Android visual rendering remains a device check; no storage/API/dependency change
was introduced.

December 31, 2026 missing-voice notice: temporarily hidden with
SHOW_MISSING_VOICE_NOTICE=false. This supersedes the guidance/retry display
described below. The speaker shows its normal playback states silently and records
message_completed under the usual rules; playback failures with an available voice still show an error.

December 10, 2026 voice settings visibility: the catalog hides the voice settings
button and panel behind SHOW_SPEECH_SETTINGS=false while preserving their code.
Automatic-only mode uses the first runtime Indonesian entry and ignores existing
manual preferences without deleting them. No available Indonesian voice shows
device setup guidance and a retry action instead of opening the hidden panel.

December 10, 2026 TTS default: the catalog now selects the first available
Indonesian voice automatically when no valid manual preference exists. Opening
voice settings is optional. Missing preferences or preference read failures do
not block playback, and a disappeared voice falls back to another Indonesian
entry without switching languages. A later preference read cannot override a
new manual choice or an active playback request. Offline capability still needs
device verification for the voice actually used.

December 9, 2026 device TTS: the communication catalog now uses expo-speech 58.0.4
with explicit Indonesian voice selection and an account-local preference in the
existing app_metadata table. A controller prevents overlapping requests, stops
audio on clear/blur/background/account changes, and ignores canceled initialization
or stale callbacks. Callback-driven feedback replaces the temporary 2.5-second
banner. Voice setup offers preview/reload without creating communication events.
Accepted Student completions queue independently of pending activity writes;
event/signature transactions and repetition/Teacher rules are retained. No schema
migration, Cold API change, AI model, native project or ADB operation is added.

TypeScript, Expo lint, Android JavaScript export and all 172 desktop tests passed
(the two loopback HTTP fixtures required running outside the network sandbox).
Expo Doctor passed 19/20 checks; its remaining version-alignment check recommends
updates to 12 existing packages. Their versions were not upgraded by this work,
and expo-speech was not listed as mismatched. Native voice quality, startup delay,
offline synthesis and lifecycle behavior on a phone remain manual acceptance checks.
See [TTS setup and verification](TTS.md).

December 10, 2026 builtin PECS integration: all 98 supplied images are bundled with
13 numbered-prefix-free categories and an additional `asset default` dictionary.
The aggregate shares the same builtin IDs, cannot be deleted and offers no custom
word insertion. Category covers use the first supplied image, with existing custom
covers taking precedence. Account-scoped, versioned content initialization preserves
custom data/order/history/outbox, skips same-word category collisions and does not
recreate categories deleted after integration. Builtins retain edit/reset behavior
and deletion protection. Existing metadata stores content/protection markers; no
SQLite schema/version, dependency or BE code change is included. A manual Cold UUID
metadata seed is generated but has not been applied to any database.
Verification: all 155 FE desktop tests, TypeScript, Expo lint and Android export
passed; export contains the 98 pictures. Browser previews using native adapters
verified phone/tablet landscape images, aggregate paging through the final two
cards, no aggregate Delete/Add Word action and ordinary-category deletion controls.
These previews do not verify Android touch, native persistence or standalone offline
startup. See [builtin assets](BuiltinAssets.md).

December 4, 2026 dictionary colors: the shared create/edit color field now opens
an SVG rectangular hue/saturation field with brightness controls, a selected-color preview,
six labeled default suggestions and a Done action. The existing HEX input stays
synchronized with the field. It fills the available container width; horizontal
position selects hue and vertical position selects saturation. Values remain
uppercase #RRGGBB drafts and are only
persisted by the original dictionary Save/Confirm flow; no schema/API change or
new app dependency is included. Brightness has tap, drag, +/- buttons and
accessibility adjustment actions; HEX and presets provide alternatives to gestures.
Precise hue/saturation are retained when the selected brightness reaches black.
TypeScript, Expo lint, seven color-math tests (including rectangular coordinate
mapping), and Android bundle export passed. Interactive component previews verified
field tap/drag, presets and brightness after the rectangular layout change; HEX
changes, restoration from black and disabled states were verified in the earlier
circular revision. Phone/tablet landscape and 200% text previews were inspected;
a 320-wide preview
retained scrolling without horizontal overflow. Previews use native adapters and
do not replace Android touch/keyboard/TalkBack verification. No database was changed.

December 4, 2026 branding: the supplied PNG logo was traced to a real single-path
SVG with transparent negative space. `assets/branding/teman-bicara-logo.svg` is the
source; `node scripts/generate-logo.cjs` regenerates the native SVG component.
The shared AuthForm now displays it on login, registration, email verification,
forgot-password and reset-password screens. Student/Teacher Home replaces the old
crossed-box brand placeholder. Existing react-native-svg renders it offline, with
no new app dependency or native configuration change. Adjacent brand text provides
the accessible name, so repeated decorative logos are hidden from accessibility.
TypeScript, Expo lint and Android bundle export passed. Eight component-based phone/tablet/large-text
previews rendered one logo per screen; representative browser previews were
visually inspected. These use React Native adapters, not an Android device run.

December 4, 2026 recorder/report verification: the integration fixture now creates
and joins a class through the API, records two known sentences via production
ActivityRecorder, persists outbox operations in account-specific SQLite files,
uploads them through the actual endpoint and verifies both the report response and
TeacherHistoryView rendering. Results: two sentences, five card occurrences,
Saya=2, mau=1, minum=2. Offline/reopen, replay, late acknowledgment/account switching,
historical rename/delete, Teacher preview and removal/rejoining checks passed.
The previous bridge's manually inserted activity rows were the verification gap;
no production logic or schema change was required. The class/sync/OpenAPI suite
passed 538 assertions, and all 127 FE desktop tests plus TypeScript/Expo lint passed.
Component rendering uses mocked native primitives; Android device interaction and
native persistence remain unverified. See [verification](SyncFrontendVerification.md).

December 4, 2026 sync implementation: authenticated `POST /sync/batches` replaces
the final 501 scaffold. Existing Cold UUID tables receive sessions, immutable
activity snapshots and owned custom asset metadata/deletions transactionally.
Builtin metadata stays protected. FE pending assets project current Hot existence
and names before each retry. No Cold receipt table/tombstone or new SQLite
migration is added; no configured application DB is written. Empty 204 clears only
sent operation IDs. Out-of-order multi-device asset requests, legacy device/Cold
UUID reconciliation, image/dictionary backup and Cold-to-Hot restore are excluded
or unresolved as documented in [sync rules](SyncronizationRules.md).
Verification passed: TypeScript, Expo lint, 127 FE desktop tests (23 sync), 524
class/sync/OpenAPI assertions (152 sync plus actual FE SQLite/HTTP bridge), and
127 auth regressions. PostgreSQL fixtures were disposable and loopback-only.
Successful sync on Android/physical devices and hosted environments remains
unverified. Historical dated snapshots below retain their original scope.

December 4, 2026 Cold UUID identities: Asset/Session/EventLog IDs and the event's
session FK now use Guid in the BE model. Manual migration `005` converts existing
bigints transactionally, preserves event/session links and metadata, remaps known
version-1 historical asset references, and sets UUID defaults. No application
database was migrated. Tests passed: 44 migration checks, 384 class/API checks and
127 auth regressions on disposable PostgreSQL. The old UUID/int8 type gap is
removed only after applying the script; legacy device-record reconciliation and
batch ingestion/deduplication remain outstanding. Sync still returns 501. See
the sibling API's [migration guide](../../TemanBicaraAPI/docs/ActivityUuidMigration.md).

December 3, 2026 approved Cold schema alignment: the class-code EF entity/table
and proposed `003`/`004` migrations were removed. The model retains the original
nine tables, with the extra unique Teacher-class index removed through a partial
configuration override. A thread-safe, bounded process-local store provides the
same ten-minute reuse/regeneration and join contracts. Codes do not survive API
restart and are not shared across API instances; run one instance. PostgreSQL
stores the existing classes and memberships only. User databases were untouched.
Build passed with zero warnings/errors; 384 isolated class/runtime/API assertions,
127 auth regressions and 22 FE class-contract tests passed. These are not a new
Android UI verification run. Older dated entries below retain historical context
and do not instruct applying the retired schema changes.

December 2, 2026 frontend sync preparation: user-action triggers replace automatic
readiness/foreground/connectivity/timer uploads. SQLite schema 3 tracks existing
and new sessions/events/custom asset metadata in a durable ordered outbox, including
asset deletion records. A single account-scoped uploader checks connectivity on an
action and uses the existing bearer transport. Home reports pending/sending state;
501/failure preserves the queue. The user explicitly left UUID-to-Cold-integer ID
mapping unresolved and requested FE preparation only. The backend is unchanged and
still returns 501; no actual PostgreSQL ingestion or Teacher device-data updates
are claimed. See [synchronization rules](SyncronizationRules.md).

December 2, 2026 local activity recording: Student catalog entry starts a PECS
session; card appends save `asset_selected`; accepted nonempty sentence-output
presses save `message_completed` and an atomic repetition signature. The user
approved this trigger while TTS remains visual-only. Leaving/logout closes the
session; backgrounding keeps it active; re-entry recovers abandoned sessions at
their last stored activity and starts an empty strip. Teacher preview records no
activity. Local history can now populate from normal Student use. Sync and server
activity uploads remain unimplemented, so Teacher reports do not gain device data
from this change. No schema version, package, or backend changes are required.
See [activity rules](ActivityAndPlaybackRules.md) for the current decisions.

December 1, 2026 Activity Diagram alignment: direct registration/confirmation/Home,
logout confirmation, expired reset-grant return, class creation/join success
confirmation, SQLite catalog browsing, persistent dictionary and asset editors,
and local student history for the last 72 hours are implemented. Local schema 2
adds cover/original-image references and one-time catalog initialization metadata.
Mock communication cards and history rows are no longer production data.
Teacher reports show an empty-history state when no valid activity exists.
Text-to-speech remains excluded by the user; no accepted-playback event writer,
PECS session lifecycle or synchronization was introduced. Thus local/server history
readers work with recorded data but communication does not yet generate it.
See [flow alignment](ActivityFlowAlignment.md) for exact verification and limits.

December 1, 2026 Teacher activity reporting: `GET /classes/{classId}/activity-summary`
and the Teacher history action are now connected. Charts/tables count card
occurrences in valid recorded `message_completed` payloads, retain historical
labels, and include only current Student memberships with activity since joining
on their current membership. The user confirmed this boundary; rejoining starts a
new interval. See the sibling backend's `docs/ActivityReports.md`. Missing data,
unsupported payloads, request errors, and loading are identified explicitly.
Prior report data is hidden on refresh/error; longer word tables have a More
action. No activity writer, SQLite change, upload, or report migration was added.
All 76 desktop frontend checks passed with TypeScript/lint. The backend suite
passed 370 class/scaffold/OpenAPI checks and 122 separate auth regressions.
Only synchronization remains a backend `501` scaffold.
Native Expo Go checks used the real API with an isolated PostgreSQL fixture:
graphs/rankings, current-student filtering, empty/zero states, More, outage/retry,
revoked ownership hiding prior data, and navigation passed. Phone portrait and
actual tablet landscape 1920x1200 with 200% text were inspected. See
[report verification](ActivityReportVerification.md) for the test data boundary,
unimplemented activity writer/upload, and remaining device checks.

December 1, 2026 frontend class-code integration: Teacher Add Student now retrieves
the real class code, shows its server-relative countdown, reuses it on reopening,
and supports explicit regeneration and expired-code recovery. Uncertain codes are
hidden after a failed regeneration until the active code is retrieved again.
Closing refreshes the roster and class counts. Student Add Class now submits the
code, handles validation/server errors and rate-limit cooldowns, and refreshes
memberships after success without duplicate rows. These are the seventh and eighth
connected class operations. Requests remain bound to the active account; there
are no SQLite, dependency, or backend source changes in this integration.
The backend requires Cold migration `004` after `003`; the shared Cold DB was not
modified. TypeScript and Expo lint passed, and all 71 desktop regression tests
passed, including API contracts, response validation, timing, cancellation, and
account isolation. Android Expo Go checks used the real API and isolated PostgreSQL:
code reuse/regeneration/expiry, API-outage recovery, invalid and successful joins,
duplicate membership, refreshed rosters/lists, locked pending controls, and actual
rate-limit cooldown passed. Phone portrait and actual tablet landscape 1920x1200
at 200% text were inspected, including the software keyboard. See
[the verification report](ClassCodeIntegrationVerification.md) for evidence and
remaining physical-device, accessibility, and existing Expo Go limitations.

December 1, 2026 backend class-code implementation: the supplied activity diagram
confirms a ten-minute lifetime, reuse while active, and replacement on an explicit
create-new action. `POST /classes/{classId}/join-code` and `POST /me/classes/join`
are now functional backend operations. The first accepts optional `regenerate`;
the second accepts `code` and returns a class summary. Cold migration
`004-class-join-codes.sql` adds class-code storage and has not been applied to the
shared database. The two operations are not connected to the FE; Teacher code
notices and the disabled Student join action remain unchanged. No frontend
application code or SQLite schema changed. Only activity summaries and batch sync
remain backend `501` scaffolds. See [API integration](ApiIntegration.md) and the
sibling backend's `docs/ClassJoinCodes.md` for the implemented contract.
Backend verification passed 348 class/scaffold/OpenAPI assertions and 122
authentication regression assertions in separate local PostgreSQL test databases.

December 1, 2026 frontend deletion integration: the Teacher class table's delete
button now opens a confirmation and sends `DELETE /classes/{classId}` through the
existing account-scoped credential/mutation flow. It locks confirmation/cancel
while pending, removes the row after `204`, and refreshes the server list. A
`404 class_not_found` refreshes stale/inaccessible data with an availability message
instead of a deletion-success claim. Other failures preserve the dialog and row;
network/timeout errors explain that the outcome is uncertain. Six class operations
are now wired to the frontend. TypeScript, Expo lint, and 65 desktop tests passed.
There are no SQLite, dependency, or backend behavior changes in this integration.
Android Expo Go checks used real API requests with an isolated PostgreSQL database:
cancel, API outage feedback, locked pending controls/repeated taps, populated-class
deletion, refreshed teacher/student lists, and stale-class `404` handling passed.
Phone portrait and actual tablet landscape (1920x1200) at 200% text were checked.
The shared Cold DB was not modified; physical-device verification remains separate.

December 1, 2026 backend class deletion: the user confirmed that each class has one
teacher and the teacher deletes the entire class. `DELETE /classes/{classId}` now
checks ownership, removes the class and all its student/teacher memberships in one
transaction, and returns `204` after commit. Accounts, assets, sessions, events,
and unrelated classes/memberships remain intact. Missing/inaccessible classes,
including repeated deletes, return `404`; ambiguous legacy ownership returns `409`.
Backend migration `003-single-class-teacher.sql` enforces one teacher per class with
a unique index and refuses existing conflicts without changing data. It has not
been applied to the shared Cold DB. All 154 class/scaffold/OpenAPI assertions passed
against isolated PostgreSQL, including 35 deletion/migration checks. The frontend
delete action remains unavailable; no FE UI or SQLite changes were made in this step.
Four backend operations remain `501` scaffolds. See [API integration](ApiIntegration.md).

November 30, 2026 backend scaffold preparation: five additional routes now exist
for class deletion, join-code generation, student joining, activity summaries, and
batch sync. They are authenticated controller/MediatR scaffolds returning
`501 contract_pending`, with no business processing or persistence. Class-scoped
actions check Teacher membership; joining requires Student; the sync placeholder
allows known authenticated roles without settling future upload eligibility.
Body schemas and business decisions remain open. The frontend does not call these
scaffolds; its unavailable states remain unchanged. The backend suite passed 127
class/scaffold/OpenAPI assertions and 122 authentication regression assertions in
isolated local PostgreSQL databases. See `docs/PendingEndpoints.md` in the sibling
backend repository for decisions and implementation entry points.

November 30, 2026 frontend integration: Teacher classes and Student class settings
now call all five class/membership endpoints through `src/classes/api.ts`. The
screens load server classes, create classes, list/remove students, and leave classes.
Loading, empty, failure, retry, and pending-confirmation states replace temporary
class mutations. Successful changes reload server lists and teacher counts. Year
remains `-`; class deletion, join codes, and teacher reports show unavailable states
instead of mixing example data into account-backed classes. Class routes require
the appropriate signed-in role. Account-scoped credential requests cancel on
unmount/logout/account transitions, reject late responses, and retain SQLite access
after `401`. No SQLite schema, backend contract, or dependency changes are included.
All 62 desktop tests, TypeScript, and Expo lint passed. Android Expo Go testing
used the actual routed app and backend with an isolated PostgreSQL database:
teacher login/classes/create/duplicate/removal, student login/classes/leave,
account isolation, empty states, unavailable actions, and API outage/retry passed.
The teacher flow was inspected on phone portrait and tablet landscape, including
200% tablet text; student class settings was checked in tablet landscape. These
checks did not use the shared Cold DB. Physical-device and deployment checks remain.
See
[API integration](ApiIntegration.md) for the contract boundary and native checks.

November 30, 2026 addition: the sibling Cold API now implements `GET /me/classes`,
`POST /classes`, `GET /classes/{classId}/students`,
`DELETE /classes/{classId}/students/{studentId}`, and
`DELETE /me/classes/{classId}`. These use existing class/membership tables and
authenticated account/class access checks, with no schema migration. Seventy
HTTP/PostgreSQL class assertions and 122 authentication regression assertions passed
in an isolated local PostgreSQL cluster. The frontend still uses class previews;
these endpoints have not been wired into its screens or verified on Android.
Class deletion semantics, join codes, academic year, reports, and synchronization
contracts remain unresolved. See [API integration](ApiIntegration.md).

November 29, 2026 addition: Pengaturan Katalog now shares the category bar and
responsive card grid with Katalog Gambar. It uses four columns on tablets and two
on phones, full-width card navigation, the same category colors and selection
outline, and the compact landscape sizing. Dictionary creation remains available
beside the horizontally scrollable categories. Word creation keeps the first slot
on every asset page, with eight slots on tablets and four on phones. Arrow buttons
scroll overflowing page content before moving to an adjacent asset page. Dictionary
and word edit buttons retain their existing dialogs; dictionary/asset edits are
still unsaved previews, and saved word creation retains its existing SQLite flow.
TypeScript, Expo lint, and 20 catalog/paging checks passed. An isolated Android
Expo Go preview using the actual screen with fixture catalog data verified tablet
landscape, 200% text, phone portrait, asset pagination, category switching, empty
dictionaries, and opening/closing create and edit dialogs. The preview performs
no account/database writes; authenticated persistence was not reverified here.

November 28, 2026 addition: the existing authentication integration now validates
successful response contracts before using account/challenge data, exposes backend
field-validation messages, handles Retry-After cooldowns, and distinguishes request
timeouts from connection failures. Email verification applies server cooldowns even
when no new challenge is returned. Local API attempts are allowed on a connected
network without public internet reachability. The Android USB script discovers ADB
and selects the forwarded loopback API URL for its Expo process. Backend source and
settings were not changed. Business endpoints for classes, students, history,
assets, and synchronization are absent; their UI previews remain unchanged.
See [API integration](ApiIntegration.md) for endpoint and setup details.
The 49 desktop checks, TypeScript, Expo lint, and the live API smoke check passed.
Android Expo Go login reached the real API, displayed incorrect-credential and
connection-error messages, cleared passwords, and retried after API restart.
Authenticated login/logout, real email delivery/recovery, and native account
persistence were not exercised in this verification.

November 26, 2026 addition: all seven remaining Figma page/dialog designs now have
UI in their existing catalog and teacher-class flows. Dictionary editing includes
gallery/name/color/order drafts, a proposed-order confirmation, and a deletion
preview. Custom and builtin image editors include name/image drafts, deletion or
reset confirmation, and unsaved previews. These editors never write SQLite, alter
memberships, delete files, or change activity history. Builtin reset demonstrates
the original name/image in the draft only; unresolved storage/history semantics
in AssetsAndDictionaries.md are not settled by this UI.

The teacher class eye action opens an example student list with removal confirmation
and an example class-code dialog. A local five-minute timer expires and can be
renewed; `CONTOH` is explicitly a demo code with no cross-device join service.
Student removal updates the mounted class count and history preview. The history
action opens two labeled example charts and word-frequency tables for each student,
including empty states. Horizontal bars retain names/values on phones; charts can
sit side by side on wider landscape layouts. Detail views support return-to-class,
Home, and Android Back navigation. New classes start with empty student/history data.
All teacher preview data resets when the screen unmounts or its account key changes.

The shared AppDialog retains existing dialog styling and supports scrollable forms
with Android's native keyboard resize behavior. Catalog content now scrolls when
the shorter landscape viewport cannot fit its grid. No dependencies, database
schemas, backend endpoints, or route-access rules were changed for these additions.
TypeScript, Expo lint, and the Android bundle export passed. The seven additions
were exercised in an isolated Android Expo Go harness at phone portrait and tablet
landscape (1728x1080), including 200% system text in landscape. Checks included
validation, order/deletion/reset confirmations, gallery selection/cancel, preserving
original catalog data, student removal/count updates, history tables, empty classes,
code expiry/renewal, and return navigation. Countdown expiry was tested with a short
duration on the same dialog; the normal five-minute countdown was inspected visually.
No application JavaScript or Android runtime errors were observed during these
checks. See [the verification report](UICompletionVerification.md) for detailed
results, design reasons, and the limits of isolated-component testing.
Additional keyboard checks passed Tab/Enter activation but exposed an unresolved
Escape issue in Expo Go 58.0.5 and 58.0.6: the native window disappears without
clearing editor state, leaving underlying touches blocked. Back and visible close
controls work. A standalone debug APK build was attempted, but configuration failed
with CXX1101 because the local NDK 27.1.12297006 lacks source.properties. The APK
was not produced. These native verification limits remain open in the checklist;
the full antislop delivery gate is not reported as clean.

November 25, 2026 addition: the Buat Kamus action in `/catalog-settings` now opens
the Membuat Kamus Baru dialog from the supplied Figma design. This is UI-only:
gallery image selection, name, hex color, named color choices, validation, and
cancel lead to an explicitly unsaved dictionary preview. The preview supports
editing and returning to the catalog. No dictionary rows or persistent image files
are created, and existing word creation/storage is unchanged. The dialog unmounts
when closed or when the catalog's account key changes; late picker results are
ignored after unmount. Dictionary image persistence and ordering remain separate
design/integration work.
TypeScript, Expo lint, and the Android bundle export passed. Android Expo Go checks used the actual form in an
isolated UI preview without an authenticated account or database. Checks covered
real gallery selection and cancellation, required fields, invalid and custom hex
colors, named colors, preview/edit, close, Android Back, and reset on reopening.
The form was visually inspected in phone portrait and tablet landscape (1728x1080),
including 200% system text in landscape with scrolling to the action buttons.
Signed-in catalog wiring was inspected in source; that account flow and physical
Android-device behavior were not exercised.

November 25, 2026 addition: `/class-settings` now has the student's class-settings UI
based on the supplied Figma design: a Year/Class/Detail table, a class-code dialog,
and confirmation before removing a class from the preview list. All data is visibly
labeled as examples and stays in component state. The code `CONTOH` adds `Kelas2`;
empty input, other codes, and repeated joins show feedback. No classroom API,
database, or route-access integration is included. Account changes reset the preview.
The current development target is Android, with phone portrait and tablet landscape.
Expo orientation is now `default` to allow rotation; existing generated Android
projects need configuration regeneration and a rebuild to pick up that native setting.
TypeScript, Expo lint, and the Android bundle export passed. Android Expo Go emulator
checks covered empty/incorrect/demo codes, duplicate joins, cancel and Android Back,
form reset, cancel/confirm leaving, the empty list, and Home navigation. The UI and
join dialog were visually checked in phone portrait and tablet landscape (1728x1080),
including 200% system text in landscape. Expo Doctor passed 19/20 checks; the remaining
finding is the existing dependency-version mismatch. Physical-device verification
and backend classroom behavior remain outside this UI preview.

November 25, 2026 addition: `/usage-history` now has a responsive UI preview based
on the supplied Figma design. It displays four labeled example sentences, placeholder
timestamps, wrapping picture cards, and a Home button. The view includes an empty-list
state. It does not read or write activity events: PECS logging, the event payload
contract, and history image retention remain separate work. No account-storage,
playback, synchronization, or route-access behavior changes are included.
TypeScript, Expo lint, and Android/iOS bundle exports passed. Android Expo Go
emulator checks covered the example-data label, ordered sentence labels, scrolling
to the long sentence, and Home navigation. Screenshots were inspected at logical
widths 320 and 720 and at system font scale 200%. The empty-list state was inspected
in source. Physical Android devices and iOS interaction remain unverified.

November 25, 2026 addition: `/teacher-classes` now renders the teacher's class table
and an Add Class dialog based on the supplied Figma wireframe. This is a UI preview:
example rows are visibly labeled, and adding or deleting a class changes only the
mounted screen's state. State resets when the account changes. No classroom API,
SQLite tables, or route authorization changes are included. History and student-list
actions explain that those features are not available yet. `/class-settings` and
`/usage-history` have the UI previews described above. TypeScript, Expo lint, and Android/iOS bundle
exports passed. Android Expo Go emulator checks covered adding a preview class,
empty-name validation, closing/canceling dialogs, cancel/confirm deletion, both
unavailable-feature dialogs, the empty table, and Home navigation. The table was
visually checked at logical widths 320 and 720, and at system font scale 200%.
Large text moves the detail actions below the class information to keep column
labels readable. Physical Android devices and iOS interaction still need verification.

November 10, 2026 addition: [password recovery](PasswordRecovery.md) now has frontend
screens and separate API challenge storage. It requires the backend's additive
`002-password-recovery.sql` migration; device and real-mail verification are separate
from automated checks. The older feature snapshot below is unchanged.

November 11, 2026 addition: `/catalog-settings` (Pengaturan Katalog), for signed-in
Student accounts, reads dictionaries and saved words from the account's SQLite database.
The five PECS mock categories are seeded as interim starter dictionaries; their mock
cards are display-only dummy data. The word `+` opens a form that picks a library
image, copies it into the account's `custom-images` folder, and saves the asset first
in the selected dictionary. Choosing an already saved word, unchanged, links that same
asset instead; editing its name returns the form to a new word (November 16 rules in
[assets and dictionaries](AssetsAndDictionaries.md)). Dictionary creation, editing,
deletion, label reset, builtin image files (`assets/pecs`), and synchronization are not
implemented. The PECS communication screen still uses only mock data. Native picker,
file persistence, and restart behavior need Android/iOS verification.

Authentication and entry inspected October 29, 2026; schema alignment dates from
October 27, 2026. This is a dated snapshot supporting [AGENTS.md](../AGENTS.md).
Reinspect relevant files before relying on it. These gaps are context, not an
instruction to implement the backlog. Diagrams and type checking alone do not
establish feature completion.

## Frontend snapshot

| Area | Observed implementation |
| --- | --- |
| Application entry | `index.ts` loads Expo Router; routes are under `src/app/`. |
| Navigation and authentication | Registration, email verification, login, secure credential persistence, and a blank authenticated route are implemented. See [authentication](Authentication.md) for configuration and verification limits. |
| Account storage | Authentication restoration opens the UUID-scoped database; logout closes it and preserves account files. Native persistence remains unverified. |
| Local schema | The initial schema matches the latest Hot ERD. Version 1 is unchanged; no migration is included, so existing databases retain their earlier structure. |
| Student and teacher features | Builtin catalog seeding, PECS screens, synchronization, and teacher dashboard functionality are not implemented. |
| Native verification | Filesystem persistence and live account switching have not been verified on Android/iOS. |

The initializer validates/normalizes UUID shape, creates per-account directories,
opens a dedicated connection, enables WAL/foreign keys, initializes transactionally,
rejects newer schema versions, and closes the connection on initialization failure.
UUID shape validation does not authenticate the caller.

`scripts/database-schema.test.cjs` covers schema constraints, dictionary membership,
receipt timestamps, and the Hot ERD table/column set. Desktop tests do not establish
native correctness or migration readiness.

## Intended behavior and remaining design

- [SQLite and account storage](sqlite.md): lifecycle/migration requirements and
  implemented-versus-target schema differences.
- [Assets and dictionaries](AssetsAndDictionaries.md): confirmed target behavior
  and unresolved label, reset, category, and history semantics.
- [Activity and playback](ActivityAndPlaybackRules.md): event/repetition rules
  and unresolved PECS session lifecycle.
- [Synchronization](SyncronizationRules.md): agreed triggers and retries;
  durable bookkeeping, batch contracts, and upload-version handling remain open.

Credential handling and offline restoration follow [the approved authentication flow](Authentication.md).
The Cold API issues persistent credentials and checks `users.auth_version`; no token table
is used. SMTP/database secrets and native testing are required before claiming live readiness.
Feature authorization policies and classroom membership enforcement remain deferred.
