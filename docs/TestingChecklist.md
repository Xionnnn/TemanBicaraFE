# TemanBicara Application Testing Checklist

Prepared December 2, 2026 for the current Android frontend and TemanBicaraAPI.
Use this checklist to record a new test run. All active-case Result fields start as **Not run**;
they do not inherit passes from earlier verification reports.

The action-driven UUID sync endpoint and FE integration are implemented as of
December 4. Existing Cold UUID columns (migration `005` for old databases) are
required. Disposable SQLite/HTTP/PostgreSQL verification passed; run the checks
below for the chosen application environment and Android device. TTS audio
remains unavailable. Bundled builtin pictures and categories are integrated
as of December 10. No results are pre-checked here.

## Test run record

| Field | Value to record |
| --- | --- |
| Tester and date | |
| FE commit or working-tree version | |
| BE commit or working-tree version | |
| Device model and Android version | |
| Runtime | Expo Go or development/standalone build, with version |
| Screen orientation and system text size | |
| API environment and test database name | No credentials |
| Test account aliases | No passwords, credentials, or OTPs |
| Evidence location | Screenshots, sanitized logs, issue references |

Each test case has a Markdown checkbox. After running a case, replace `[ ]`
with `[x]` and record **Pass** or **Fail** in its Result field. A checked case
means the test was executed; it does not automatically mean the test passed.
Leave unexecuted cases unchecked with **Not run**. For unavailable fixtures,
SMTP or other dependencies, leave the case unchecked and record **Blocked**
with the reason. Attach evidence for failures. A known missing feature is not
a passing test.

Priorities: **P0** covers communication, data retention, account isolation and core
access; **P1** covers the remaining functional flows and error handling; **P2**
covers extended usability checks. Priorities describe execution order, not results.

## Automation categories

Added December 3, 2026. Each case shows its category beside its priority, for
example `(P0, A)`. Deferred cases show only the category. Category describes how
the full case can be checked; it does not mean an automation script already
exists, the case has passed, or a deferred feature is implemented.

| Category | Meaning | Cases |
| --- | --- | --- |
| A | Can be automated by the agent using code/API/SQLite checks or Android emulator interaction. | 78 |
| B | Can be automated with user assistance for physical devices, access or listening to actual audio. | 4 |
| C | The user must perform the manual test; automation can only provide supporting checks. | 2 |

A assumes an isolated, configured test environment. The agent can prepare
synthetic accounts, gallery images, disposable PostgreSQL fixtures and a local
SMTP capture service where the available tooling permits. Recovery cases can use
captured test emails; validating delivery to a real external inbox additionally
requires the user's mail setup/access. Report fixtures exercise backend queries;
they do not prove that device activity reaches PostgreSQL.

B notes identify the required user action. Device connection/unlocking and USB
authorization may be shared setup for several cases. UI-01 through UI-03 include
the physical phone/tablet matrix; emulator automation alone is insufficient for
that part. A results also do not replace the physical-device pass in Preparation.

Missing infrastructure or unimplemented features remain **Blocked**, regardless
of category. LATER cases retain their current blocked status. No case was run or
marked complete when these categories were added.

## Preparation

- [ ] Use a dedicated test API/database. Registration and class operations write
  to the database configured in the API; deletion changes real memberships/classes.
- [ ] Run matching FE and BE versions. Registration currently returns HTTP 201
  with a credential/account and requires no signup email verification.
- [ ] Verify the approved nine-table Cold schema, including the existing password
  recovery storage from `002`. Confirm manual UUID migration `005` is applied before
  using the UUID BE model. Class-code endpoints no longer require `003`/`004`;
  those proposed migrations were retired. Run one API instance: codes are kept in
  its memory and expire on restart. Do not rerun the empty-database-only
  authentication migration `001` on existing data.
- [ ] Follow [Android connection setup](ApiIntegration.md#android-development-connection).
  The USB script starts Metro and forwards ports; start the API separately.
- [ ] Reserve aliases for two Student accounts, **S1/S2**, and two Teacher accounts,
  **T1/T2**. Create S1/T1 through the registration cases and prepare S2/T2 as needed.
  Use fresh accounts for empty-state checks and unique test usernames/emails.
  Password recovery needs a controlled inbox or
  local SMTP capture; ordinary `.test` addresses do not receive public email.
- [ ] Prepare clearly different gallery pictures **Image A** and **Image B**.
  New accounts receive 98 builtin picture cards, 13 category dictionaries and the
  protected `asset default` dictionary on first catalog load. Use a newly created
  empty dictionary for empty-card checks; a fresh account is not an empty catalog.
- [ ] Use **Class A** for T1 and **Class B** for T2. Create Class A in CLASS-01
  after checking the empty state; prepare Class B before isolation/deletion tests.
- [ ] For saved-word tests, prepare at least eight eligible saved assets outside
  an empty target dictionary. For equal-name cases, create distinct assets in
  separate dictionaries through manual image selection rather than reusing one ID.
- [ ] Record the starting dictionaries, word labels and history counts before
  tests that depend on changes in counts or ordering.

Run core cases on an Android phone in portrait and an Android tablet in landscape.
Repeat form/navigation checks with large system text, including 200% where the
device supports it. iOS is outside the current project scope.

## First pass

Start with AUTH-01, AUTH-02, AUTH-04, DICT-01, WORD-01, PECS-01, HIST-01, HIST-02,
STORE-01, STORE-03, CLASS-01, CODE-01 and CODE-04. Then run the remaining cases.
Create history before testing image replacement/deletion so retention is observable.

## Authentication and recovery

- [ ] **AUTH-01** (P0, A)

  Steps: Register a new Student with valid username, email and matching passwords; confirm the success modal.

  Expected result: Success appears before Home; confirmation opens the Student account. No signup OTP is required.

  Result: Not run

- [ ] **AUTH-02** (P1, A)

  Steps: Repeat registration as Teacher.

  Expected result: Confirmation opens Teacher Home with Teacher menus.

  Result: Not run

- [ ] **AUTH-03** (P1, A)

  Steps: Submit missing role, invalid username/email, a short/all-space password, mismatched confirmation, and an already-used username/email.

  Expected result: Appropriate errors appear; invalid requests do not create additional accounts or enter Home. Corrected input can be submitted.

  Result: Not run

- [ ] **AUTH-04** (P0, A)

  Steps: Log out and log in with valid credentials; repeat with a wrong password.

  Expected result: Valid login opens the correct account. Wrong credentials show an error and do not open another account.

  Result: Not run

- [ ] **AUTH-05** (P1, A)

  Steps: Open logout confirmation and cancel, then reopen and confirm.

  Expected result: Cancel keeps the account active. Confirm returns to Login; later login retains local data.

  Result: Not run

- [ ] **AUTH-06** (P1, A)

  Steps: Start registration/login with the API unavailable.

  Expected result: A connection error appears; no false success. Controls recover so the user can retry after service returns.

  Result: Not run

- [ ] **AUTH-07** (P1, A)

  Steps: Request recovery for an unknown email, then a registered controlled email.

  Expected result: Unknown email shows an error. The registered address receives a six-digit OTP through the configured test mail service.

  Result: Not run

- [ ] **AUTH-08** (P1, A)

  Steps: Submit an incorrect OTP; request a resend before and after 60 seconds.

  Expected result: Wrong OTP is rejected. Resend respects cooldown; a replacement invalidates the previous challenge/code.

  Result: Not run

- [ ] **AUTH-09** (P1, A)

  Steps: Use an OTP after its ten-minute lifetime; repeat with a fresh correct OTP.

  Expected result: Expired OTP is rejected. A correct fresh OTP opens password reset.

  Result: Not run

- [ ] **AUTH-10** (P1, A)

  Steps: On reset, try mismatched passwords, then wait past the reset grant's ten-minute lifetime and submit.

  Expected result: Validation errors are shown. An expired grant returns to Forgot Password with an expiry message.

  Result: Not run

- [ ] **AUTH-11** (P0, A)

  Steps: Complete recovery; confirm success; try old and new passwords.

  Expected result: Returns to Login. Old password fails; new password works. Previously issued credentials are rejected by online API access. Local data is preserved.

  Result: Not run

- [ ] **AUTH-12** (P1, A)

  Steps: Cancel the OTP modal; reopen it or return to Login. Test SMTP delivery failure in a controlled environment.

  Expected result: Cancel/navigation works. Delivery failure is shown rather than reported as successful delivery; retry follows the cooldown.

  Result: Not run


Do not change the device clock to accelerate expiry tests. Use actual elapsed time
for manual tests or controlled clocks/fixtures in the backend test suite.

## Classes and memberships

- [ ] **CLASS-01** (P0, A)

  Steps: As T1, open Kelas dan Siswa with no classes; create Class A and confirm the result.

  Expected result: Empty state is shown first. A valid class is saved to the API and appears after success confirmation.

  Result: Not run

- [ ] **CLASS-02** (P1, A)

  Steps: Cancel class creation; submit a blank name; try a conflicting name where server uniqueness applies.

  Expected result: Cancel adds nothing. Invalid/conflicting input shows an error without claiming success.

  Result: Not run

- [ ] **CLASS-03** (P1, A)

  Steps: Open class/student lists as T1 and joined-class settings as S1.

  Expected result: Correct classes, memberships and student counts appear; empty lists have clear empty states. Academic year may display `-` because it is unavailable.

  Result: Not run

- [ ] **CLASS-04** (P0, A)

  Steps: Put S1/S2 in Class A. As T1, cancel removal of S1, then confirm removal. Refresh both accounts' lists.

  Expected result: Cancel changes nothing. Confirm removes only S1's membership. S1's account, local catalog and history remain.

  Result: Not run

- [ ] **CLASS-05** (P1, A)

  Steps: As S1, join Class A, cancel leaving, then confirm leaving. Refresh T1's roster.

  Expected result: Cancel preserves membership. Confirm removes it from both lists without deleting S1's account/history.

  Result: Not run

- [ ] **CLASS-06** (P0, A)

  Steps: As T1, cancel deletion of populated Class A, then confirm it. Refresh joined students' lists.

  Expected result: Cancel preserves the class. Confirm deletes the whole class and its memberships; student accounts/history remain and Class B is unaffected.

  Result: Not run

- [ ] **CLASS-07** (P1, A)

  Steps: Interrupt a class mutation or make the API unavailable. Restore service and refresh the list.

  Expected result: Failure/uncertain outcome is reported. No automatic mutation retry or fabricated success; refreshed server data establishes the actual result.

  Result: Not run

- [ ] **CLASS-08** (P1, A)

  Steps: Rapidly press confirm while creating/deleting a class or changing membership.

  Expected result: Pending controls prevent repeated submissions; the resulting list has no duplicate class/membership caused by repeated taps.

  Result: Not run


## Class join codes

- [ ] **CODE-01** (P0, A)

  Steps: As T1, open Class A's student list and press Tambah Siswa. Press Salin Kode, then paste into a text field.

  Expected result: A real eight-character class code appears with the remaining lifetime of a ten-minute code. Copy success is announced only after clipboard acceptance; pasted text exactly matches the displayed code. Expired codes cannot be copied; retrieval failures retain the Ambil Kode Aktif retry action.

  Result: Not run

- [ ] **CODE-02** (P1, A)

  Steps: Close and reopen the code dialog before expiry.

  Expected result: The same active code is returned with reduced remaining time; reopening does not restart its lifetime.

  Result: Not run

- [ ] **CODE-03** (P1, A)

  Steps: Create a new code, copy it and check the pasted text. Try the previous code as S1.

  Expected result: A different code replaces the old one; Salin Kode copies the new value, old copy feedback is cleared, and the old code is rejected.

  Result: Not run

- [ ] **CODE-04** (P0, A)

  Steps: As S1, enter the active code and confirm the successful join; refresh T1's roster.

  Expected result: S1 sees Class A after confirmation; T1 sees S1 and the updated count after refresh.

  Result: Not run

- [ ] **CODE-05** (P1, A)

  Steps: Submit malformed, unknown and expired codes; then submit a valid code for a class S1 already joined.

  Expected result: Invalid codes show errors and do not join. Rejoining with a valid code does not duplicate membership or reset the existing join time.

  Result: Not run

- [ ] **CODE-06** (P1, A)

  Steps: Leave the code dialog open until expiry; background/foreground it; then retrieve or regenerate a code. Restart BE, retry the previous code as Student, then reopen the Teacher code dialog.

  Expected result: Expired code is hidden/identified as expired. Foreground refresh uses server state; a usable code can be obtained. After BE restart, the previous code is rejected and Teacher retrieval supplies a new active code; class memberships remain intact.

  Result: Not run

- [ ] **CODE-07** (P1, A)

  Steps: Fail a regeneration request or hit rate limits using controlled tests.

  Expected result: Uncertain old codes are hidden; retrieving the active code recovers state. Rate-limit feedback respects server cooldown.

  Result: Not run


## Dictionaries

- [ ] **DICT-01** (P0, A)

  Steps: As S1, create a dictionary with a gallery cover and name. Choose a custom color using the full-width rectangular color field and brightness controls, verify the HEX/preview, then confirm success. Repeat with a labeled default suggestion. Check the field width on phone and tablet landscape.

  Expected result: Cover and metadata are saved locally. The new dictionary occupies the first position and is available in communication.

  Result: Not run

- [ ] **DICT-02** (P1, A)

  Steps: Cancel creation; cancel the gallery picker; try missing name/image or invalid color.

  Expected result: Cancellation makes no persistent change. Required fields/format prevent invalid saves; picker cancellation preserves the draft.

  Result: Not run

- [ ] **DICT-03** (P1, A)

  Steps: Change a dictionary's name, cover and color using the rectangular color field, brightness +/- controls, a preset and manual HEX input. Check black-to-color brightness restoration and disabled controls while saving. Reopen it and the communication catalog.

  Expected result: Saved values persist and both views show the same dictionary metadata.

  Result: Not run

- [ ] **DICT-04** (P1, A)

  Steps: Change dictionary position, review proposed order, cancel. Repeat and confirm.

  Expected result: Cancel ends the edit without saving. Confirm saves the proposed order without losing dictionaries/cards.

  Result: Not run

- [ ] **DICT-05** (P0, A)

  Steps: Cancel dictionary deletion, then confirm deletion. Re-add one of its former assets to another dictionary.

  Expected result: Cancel preserves it. Confirm removes the dictionary and its memberships while keeping saved assets available.

  Result: Not run

- [ ] **DICT-06** (P1, A)

  Steps: With expendable test data, delete every deletable dictionary; attempt deletion of asset default; reopen/restart the app; create a new dictionary.

  Expected result: Deleted categories do not reappear. The asset default dictionary cannot be deleted, retains all 98 builtin assets and permits browsing. Creating another dictionary remains available.

  Result: Not run


## Custom words and saved-word choices

- [ ] **WORD-01** (P0, A)

  Steps: Add a new word with Image A to the selected dictionary; confirm success.

  Expected result: One custom asset is saved at that dictionary's first card position and appears in communication.

  Result: Not run

- [ ] **WORD-02** (P1, A)

  Steps: Cancel creation/picker; try a blank label or missing image; attempt a case/whitespace variant of an existing word in that dictionary.

  Expected result: No invalid or duplicate word is saved. The same label may exist in other dictionaries.

  Result: Not run

- [ ] **WORD-03** (P0, A)

  Steps: In an empty target dictionary, open the saved-word list containing at least eight eligible assets, including builtin and custom pictures. Check their thumbnails, scroll and select a result beyond the fifth. Select a builtin word, then a custom word, checking the large preview for each.

  Expected result: All eligible choices are reachable; the list is not limited to five. Builtin and custom thumbnails and selected-word previews display the complete pictures. The selected word/picture fills the form; the existing picture stays locked until the name is edited.

  Result: Not run

- [ ] **WORD-04** (P1, A)

  Steps: Search saved words by partial/exact text and inspect distinct assets with equal names.

  Expected result: Matching choices remain distinct by asset, with pictures/dictionary context; words already in the target dictionary are excluded.

  Result: Not run

- [ ] **WORD-05** (P1, A)

  Steps: Select a saved asset and confirm without editing its name.

  Expected result: Only its membership is added, at position zero. The original asset ID/file is reused; no copied asset/file is created.

  Result: Not run

- [ ] **WORD-06** (P1, A)

  Steps: Select a saved asset, then edit/clear its name; type its old name again.

  Expected result: Selection and its preview are cleared on the first edit; image selection unlocks. Retyping the name does not silently restore the selection.

  Result: Not run

- [ ] **WORD-07** (P1, A)

  Steps: Pick a new image manually and then edit its label; cancel before saving.

  Expected result: Manual image remains in the draft while editing; cancellation creates no saved asset.

  Result: Not run

- [ ] **WORD-08** (P0, A)

  Steps: Use one asset in two dictionaries, then rename it and replace Image A with Image B.

  Expected result: Both memberships show the new label/image. Previously recorded history retains its original label/Image A.

  Result: Not run

- [ ] **WORD-09** (P1, A)

  Steps: Rename a shared asset to a label already used by another asset in an affected dictionary.

  Expected result: Save is rejected; label, image and memberships remain unchanged.

  Result: Not run

- [ ] **WORD-10** (P0, A)

  Steps: Cancel custom-image deletion; repeat and confirm. Reopen history and other dictionaries.

  Expected result: Cancel preserves it. Confirm removes the asset from all dictionaries, while existing history keeps its snapshot and picture.

  Result: Not run


WORD-05's exact asset/file counts require developer inspection or the SQLite tests;
the visible form alone cannot prove that a duplicate file was not created.

## Communication and local history

Here, **output** means pressing the current sentence speaker button. It produces
visual feedback and the approved completion event; actual audio is still deferred.
Use **A** and **B** for different nonempty ordered card sequences.

- [ ] **PECS-01** (P0, A)

  Steps: Open communication; select dictionaries; browse cards with scrolling and all four navigation arrows; return Home.

  Expected result: Correct saved data appears. Dictionary/card navigation works and boundary controls are disabled appropriately.

  Result: Not run

- [ ] **PECS-02** (P0, A)

  Steps: Select cards X, Y, X in that order; remove one item; then use the clear-all control.

  Expected result: Repeated cards are allowed and sequence order is preserved. Individual removal affects one occurrence; clear-all empties the strip.

  Result: Not run

- [ ] **PECS-03** (P1, A)

  Steps: Open an empty dictionary and a catalog without dictionaries.

  Expected result: Appropriate empty states appear; there are no mock picture cards or fabricated words.

  Result: Not run

- [ ] **HIST-01** (P0, A)

  Steps: Output sequence A as S1; return Home and open Riwayat Penggunaan.

  Expected result: A new row shows the ordered pictures/labels and occurrence time. Selecting cards without output does not add a completed-sentence row.

  Result: Not run

- [ ] **HIST-02** (P0, A)

  Steps: During one catalog visit, output A, output unchanged A again, and try rapid repeated output presses. Inspect history after leaving.

  Expected result: Only the first accepted A adds a completion row; unchanged replay and presses during processing add none.

  Result: Not run

- [ ] **HIST-03** (P0, A)

  Steps: During one catalog visit, record A, edit it to B and back to A without outputting B, then output A. Next output B and A. Inspect history after leaving.

  Expected result: Returning to A without outputting B adds no duplicate A. Outputting B then A adds two completion rows.

  Result: Not run

- [ ] **HIST-04** (P0, A)

  Steps: Record A, clear all cards, reconstruct A and output it.

  Expected result: A new completion is allowed after the explicit clear boundary. Earlier history is retained.

  Result: Not run

- [ ] **HIST-05** (P0, A)

  Steps: Leave and reopen communication; record A. Background/foreground the app during the same visit and replay unchanged A.

  Expected result: Re-entry starts an empty strip/new session and can record A anew. Backgrounding alone retains the strip/session and does not reset repetition.

  Result: Not run

- [ ] **HIST-06** (P0, A)

  Steps: After recording a sentence, force-stop the app; reopen and inspect history, then enter communication.

  Expected result: Recorded history survives. The strip starts empty and a new session is used; abandoned-session end time follows the last persisted activity. Exact session timestamps require developer checks.

  Result: Not run

- [ ] **HIST-07** (P1, A)

  Steps: Rename, replace or delete a previously recorded custom asset; restart and inspect its older history row.

  Expected result: Historical labels/order/Image A remain available rather than being replaced with current metadata.

  Result: Not run

- [ ] **HIST-08** (P1, A)

  Steps: Test an account with no recent history, then enough history to require scrolling.

  Expected result: Empty state is accurate; every row remains reachable. Do not count only currently visible rows.

  Result: Not run


## SQLite persistence, account isolation and offline use

For offline cases, first sign in and create local data. In Expo Go, keep Metro
reachable over USB while stopping the API or disabling external connectivity.
Stopping Metro can prevent the development bundle from loading and is a separate
condition from the app's ability to use SQLite offline.

- [ ] **STORE-01** (P0, A)

  Steps: Create dictionaries/images/history, force-stop and reopen the app, then inspect them.

  Expected result: Account identity and saved local content are retained. No database recreation or lost custom pictures.

  Result: Not run

- [ ] **STORE-02** (P0, A)

  Steps: With S1 signed in and the bundle loaded, stop the API. Browse/edit local dictionaries/cards, compose/output a sentence and open history.

  Expected result: Local functions remain usable and history is recorded without API availability. Online class operations show connection errors.

  Result: Not run

- [ ] **STORE-03** (P0, A)

  Steps: Give S1/S2 different pictures, labels and history. Switch S1 → S2 → S1, including restart.

  Expected result: Neither account sees the other's local content; returning restores that account's own data.

  Result: Not run

- [ ] **STORE-04** (P0, A)

  Steps: Log out while the API is unavailable; restart the API and sign in again.

  Expected result: Local logout completes and preserves files. Pending credential revocation is handled before the next login; data is retained.

  Result: Not run

- [ ] **STORE-05** (P1, A)

  Steps: Attempt a new login/registration while offline. Restore connectivity and retry.

  Expected result: New authentication requires the API; there is no fake/shared offline account. Retry works after service returns.

  Result: Not run

- [ ] **STORE-06** (P1, A)

  Steps: During a slow controlled save, navigate away or initiate account transition.

  Expected result: Accepted work finishes safely or reports failure; no writes target the next account and SQLite is not closed while accepted work is using it.

  Result: Not run


Force-stop/reopen is distinct from uninstalling or clearing app storage. This plan
does not promise recovery after app data is deleted or onto another device.

## Teacher reports

- [ ] **REPORT-01** (P1, A)

  Steps: Open a class report with no server activity, including a class with no students.

  Expected result: Accurate empty-history/no-student states appear; no fabricated chart values.

  Result: Not run

- [ ] **REPORT-02** (P1, A)

  Steps: With a dedicated server fixture containing known completed sentences, open the report.

  Expected result: Top words, total card occurrences and ranked per-student frequencies match the fixture; repeated cards count separately.

  Result: Not run

- [ ] **REPORT-03** (P0, A)

  Steps: Using that fixture, include events before/after joining, remove a student, then rejoin.

  Expected result: Only active Student memberships appear, with activity since the current membership's join time. Earlier membership activity stays excluded.

  Result: Not run

- [ ] **REPORT-04** (P1, A)

  Steps: After viewing a populated report, fail its refresh or revoke Teacher ownership in a controlled test.

  Expected result: Previous statistics are hidden during loading/error/access loss; errors do not become zero-activity reports.

  Result: Not run

- [ ] **REPORT-05** (P1, A)

  Steps: Use a fixture with more than twenty word rankings and malformed eligible events.

  Expected result: More exposes remaining words; unusable events are identified and excluded from counts.

  Result: Not run


REPORT-02 through REPORT-05 need server fixtures or backend integration tests.
Ordinary Student usage currently writes only to SQLite and cannot populate those
fixtures through the app. Do not inject data into the shared Cold DB to satisfy
these checks; mark a fixture-dependent case Blocked if the fixture is unavailable.

## Android layout and accessibility

Compare screens and modal hierarchy against `docs/Desain UI` and the applicable
flows in `docs/Diagram/Activity`. Test populated, empty, loading, error and success
states where available.

- [ ] **UI-01** (P1, B)

  Automation note: The user provides a physical Android phone/tablet, unlocks it and authorizes USB debugging. Once connected, navigation and screenshots can be automated; emulator-only results do not complete the physical-device matrix.

  Steps: Use phone portrait and tablet landscape; open every applicable Home destination and return.

  Expected result: Menus match the account role; navigation has no dead ends. No role-switch toggle is present.

  Result: Not run

- [ ] **UI-02** (P1, B)

  Automation note: The user supplies and authorizes the physical devices and any device-specific keyboard/settings access. Form interaction and screenshot inspection can then be automated; repeat against the actual device keyboard and text settings.

  Steps: Open all forms/modals with the Android keyboard visible, at normal and large text sizes.

  Expected result: Input, errors, cancel and confirm actions stay reachable through scrolling; text is not obscured by the keyboard.

  Result: Not run

- [ ] **UI-03** (P1, B)

  Automation note: The user supplies and authorizes the physical devices for the 200% text run. List interaction and screenshot inspection can then be automated; an emulated viewport alone does not establish physical-device usability.

  Steps: Browse long dictionary/card/saved-word lists at 200% text, including a saved choice beyond position five.

  Expected result: Essential labels/actions remain reachable, images do not hide labels, and arrows work at boundaries.

  Result: Not run

- [ ] **UI-04** (P1, A)

  Steps: Use Android Back in forms, confirmation dialogs, detail pages and communication.

  Expected result: Draft cancellation and confirmation behavior are consistent; Back does not silently perform an unconfirmed destructive mutation.

  Result: Not run

- [ ] **UI-05** (P2, C)

  Automation note: The user must navigate with TalkBack and assess actual spoken labels, state announcements and sentence order. Automated accessibility-label checks only supplement this manual case.

  Steps: Use TalkBack to navigate picture cards, dictionary tabs, confirmations and history.

  Expected result: Controls have meaningful labels, selected/disabled states are announced, and sentence order is understandable.

  Result: Not run

- [ ] **UI-06** (P2, C)

  Automation note: The user must conduct the session with the intended tester and observe touch, selection and color comprehension. Automated interaction cannot establish usability for the target users.

  Steps: Check selection feedback, color identification and touch interaction with an intended tester.

  Expected result: Dictionary names/selection feedback supplement color; essential actions remain usable without dragging or long presses. Record observed usability issues rather than assuming clinical suitability.

  Result: Not run


## Developer and fixture checks

Run these in isolated environments. Desktop SQLite tests verify transactions and
constraints; they do not replace Android filesystem/lifecycle testing.

- [ ] **DEV-01** (P0, A)

  Check: Run the FE commands below.

  Expected result: TypeScript/lint succeed and automated checks report no failures. Record actual counts and output for this run.

  Result: Not run

- [ ] **DEV-02** (P0, A)

  Check: Exercise supported v1 → v2 migration and forced migration failure.

  Expected result: Data/links/timestamps are preserved; failure rolls back. Unsupported old label schemas and newer versions are not reset.

  Result: Not run

- [ ] **DEV-03** (P0, A)

  Check: Inject event/signature/copy/transaction failures using the existing SQLite tests.

  Expected result: Writes roll back consistently, signatures do not advance on failed completion, failed clear/exit remains recoverable, and communication is not blocked by logging failure.

  Result: Not run

- [ ] **DEV-04** (P0, A)

  Check: Check `asset_selected`, Teacher preview and account transitions through activity tests.

  Expected result: Each append records a selection; removing it does not erase it. Teacher preview creates no sessions/events. Work remains scoped to its account.

  Result: Not run

- [ ] **DEV-05** (P1, A)

  Check: Exercise the exact 72-hour history boundary, future timestamps, equal-time pagination, malformed payloads and more than fifty entries.

  Expected result: Eligible rows are correctly filtered, invalid formats identified, and pagination has no lost/duplicate rows.

  Result: Not run

- [ ] **DEV-06** (P0, A)

  Check: Run BE auth/class and UUID migration suites with their dedicated disposable PostgreSQL fixtures. Include T2 attempts to read/delete/manage T1's class and populated/empty migration, FK/payload preservation, rerun and rollback cases.

  Expected result: Ownership/role checks hold; class changes and report requests cannot access another Teacher's class.

  Result: Not run

- [ ] **DEV-07** (P1, A)

  Check: Test duplicate event IDs, wrong session owner and stable event snapshots with SQLite fixtures.

  Expected result: Conflicts are rejected without damaging history; retries do not duplicate accepted local events.

  Result: Not run

- [ ] **DEV-08** (P0, A)

  Check: Run `scripts/sync.test.cjs`; migrate a supported v2 fixture; inspect enqueue/rollback/deletion and cancellation behavior.

  Expected result: Existing data is preserved, pending operations survive restart, wrong owners never upload, and canceled/failed attempts preserve pending data.

  Result: Not run

- [ ] **DEV-09** (P1, A)

  Check: In Android, perform a relevant action while offline, reconnect without acting, then act again against the implemented sync endpoint on the selected testing DB.

  Expected result: Reconnection alone sends nothing. The next action uploads pending records; empty 204 clears only sent queue IDs. PostgreSQL contains owned records once; API/network failure keeps data pending and Home shows a pending notice.

  Result: Not run


From the FE root:

```powershell
npx tsc --noEmit
npx expo lint
node --test scripts/*.test.cjs
```

Focused suites are `scripts/activity-events.test.cjs`,
`scripts/database-schema.test.cjs`, `scripts/local-flows.test.cjs`,
`scripts/catalog-store.test.cjs`, `scripts/catalog-paging.test.cjs`,
`scripts/auth-api.test.cjs`, `scripts/auth-session.test.cjs`, and
`scripts/classes-api.test.cjs`, plus `scripts/sync.test.cjs`.

For BE build/test commands and guarded disposable-database requirements, follow
the sibling API [README](../../TemanBicaraAPI/README.md) and
[class endpoint tests](../../TemanBicaraAPI/docs/ClassEndpoints.md).
Do not repoint destructive test suites at a shared or production database.

## Deferred checks

- [ ] **LATER-01** (B)

  Automation note: After TTS exists, playback controls and event/error checks can be automated. The user must listen on physical Android devices and confirm Indonesian intelligibility and the installed offline voice; audio quality is not established by a successful playback call.

  Dependency: Actual TTS implementation

  Check to run when available: Indonesian speech, empty/repeated requests, stop/overlap behavior, output failures, and audio remaining usable when logging fails. Confirm the audio contract first.

  Current status: Blocked: audio is deferred

- [ ] **LATER-02** (A)

  Prerequisite: December 10 builtin package. This case retains its original ID but is now executable.

  Steps: Verify 98 builtin pictures in asset default and the 13 unnumbered categories. Edit a builtin picture/label, cancel reset, then confirm reset and inspect its original picture/name and preserved history. Try deleting the builtin asset and asset default dictionary; delete an ordinary category and reopen the catalog. Repeat after restarting Android and switching accounts.

  Expected result: Builtin asset and aggregate deletion are unavailable/rejected. All builtin pictures remain in asset default after category deletion; deleted categories stay deleted. Reset restores the supplied name/image without changing history, and account personalization remains isolated.

  Result: Not run

## Synchronization integration checks

- [ ] **LATER-03** (A)

  Prerequisite: Cold UUID columns and current FE/BE. This case retains its original ID for tracking but is now executable.

  Check: Student activity uploaded from HotDB appears in the Teacher report for an active membership, only since its current joined-at timestamp. The guarded BE suite can invoke the actual FE SQLite bridge using `TEMANBICARA_FE_ROOT`.

  Expected result: Accepted activity appears once; offline/unaccepted activity is absent until a later relevant action successfully syncs. Removed students and pre-join activity stay excluded.

  Result: Not run

- [ ] **LATER-04** (A)

  Prerequisite: Dedicated PostgreSQL fixture or explicitly selected testing DB with UUID columns. This case is now executable.

  Check: Verify UUID persistence, first Cold receipt time, stable-ID event deduplication after a lost response, custom asset deletion based on current Hot state, builtin/ownership protection, cancellation and all-or-nothing rollback. Frontend queue tests are DEV-08/09; follow the API [sync test guide](../../TemanBicaraAPI/docs/Synchronization.md).

  Expected result: Successful 204 accepts the whole batch; failures retain the queue. Cold gets one event per UUID and retains its first received-at; Hot receipt times stay unchanged. Delete preserves activity snapshots. No technical Cold table is added. Out-of-order multi-device asset replay has no tombstone guarantee.

  Result: Not run


## Failure record

For each failure, record the test ID, account role, device/orientation, prerequisites,
exact steps, expected/actual result, reproducibility and sanitized evidence. For
API-backed mutations, refresh the relevant list before retrying an uncertain
operation. Never include bearer credentials, passwords or OTPs in shared evidence.

Earlier verification evidence is recorded in [Activity flow alignment](ActivityFlowAlignment.md),
[class code verification](ClassCodeIntegrationVerification.md), and
[activity report verification](ActivityReportVerification.md). Those results apply
to their dated runs, not automatically to this checklist.

The December 2 [frontend sync verification](SyncFrontendVerification.md) records
passing automated DEV-08 coverage and the Android DEV-09 offline/501 scenario,
including restart and account isolation. Its December 4 addition records real
SQLite/HTTP/PostgreSQL verification. Reusable checklist items remain unchecked for
a new tester's run; successful ingestion in the Android app remains to be tested.
