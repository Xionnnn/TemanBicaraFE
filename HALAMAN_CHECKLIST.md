# TemanBicara Page Checklist

Last inspected: December 2, 2026. Dated verification entries below retain their original scope.

December 2, 2026 sync frontend preparation: schema 3 adds a durable outbox and
asset deletion tracking. Relevant user actions request transport; Home shows
pending/sending feedback. The user left ID mapping as a gap and requested FE only.
The unchanged backend returns 501, so activity is not yet ingested into PostgreSQL.
See [synchronization rules](docs/SyncronizationRules.md).

For repeatable manual test steps, expected results and run-result tracking, use
[the application testing checklist](docs/TestingChecklist.md).

December 2, 2026: Student catalog actions now record local selections and completed
sentence requests, allowing Usage History to populate from app use. Sessions,
repetition, clear behavior, account closure and crash recovery follow the confirmed
[activity rules](docs/ActivityAndPlaybackRules.md). TTS audio and synchronization
remain unimplemented; Teacher reports still read server data only.

December 1, 2026 Activity Diagram alignment: catalogue communication and usage
history now read account SQLite; dictionary and image editors persist their
confirmed actions. Registration, logout, reset expiry and class success dialogs
follow the revised activities. Earlier preview-only notes below are historical.
TTS, activity creation and sync remain unfinished/excluded. See
[flow alignment](docs/ActivityFlowAlignment.md) for details and current verification.

December 1, 2026 report integration: the Teacher history action now opens
[Riwayat Kelas dan Siswa](src/components/classes/TeacherHistoryView.tsx), reading
server activity for current class members. It includes most-used words, total
word usage, per-student rankings, refresh/error/empty states, and longer-table
expansion. Data availability depends on server activity; local recording and
synchronization are separate unfinished work. Historical preview-only report
notes below describe the earlier UI snapshot.
The user confirmed active memberships only, starting at the current join time.
See [report verification](docs/ActivityReportVerification.md) for automated and
real-API Android checks and the remaining activity-recording/upload work.

December 1, 2026 class-code integration: Teacher Add Student now opens
[the API-backed code dialog](src/components/classes/ClassCodeDialog.tsx) with a
ten-minute server lifetime, active-code reuse, expiry, and explicit regeneration.
Student Add Class opens [the join form](src/components/classes/JoinClassDialog.tsx)
and refreshes memberships after a successful API response. Earlier `CONTOH` and
five-minute preview notes below describe historical UI coverage. Teacher reports
remain unavailable; the shared Cold DB still requires backend migration `004`.
The integrated flows passed Android emulator checks on phone portrait and tablet
landscape at 200% text; see [verification](docs/ClassCodeIntegrationVerification.md).

December 1, 2026 update: Teacher class deletion is now connected to the Cold API.
The existing delete action opens a confirmation, locks controls while pending,
and refreshes the class list after deletion or an inaccessible/missing-class result.
Failures preserve the class and show feedback. Older preview-only deletion notes
below describe the earlier UI snapshot. Join codes and Teacher history remain
unavailable in account-backed flows.

November 30, 2026 update: the Teacher class page now loads server classes, creates
classes, lists students, and removes class memberships through the Cold API.
Student class settings loads joined classes and supports leaving them through the
API. These actions no longer use preview data. Class deletion, code generation/join,
and Teacher history show unavailable states in account-backed flows; the older
preview UI coverage below does not establish that those features are usable.
See [API integration](docs/ApiIntegration.md) for the current integration boundary.

This checklist records the UI found in the current source code. It is a dated
snapshot, not a claim that every feature is connected to real data or ready for release.

## Scope and status

- The current target is Android, with phone portrait and tablet landscape layouts.
- The current phase focuses on UI. New backend/database integration and route-access
  work are deferred. Existing authentication and catalog storage are recorded as they exist.
- `[x]` means the page or dialog UI exists in its current flow. Read its implementation note.
- `[ ]` means the intended page or dialog UI has not been built. An unavailable-feature
  notice does not count as that page.
- In the Android verification section, checkboxes record checks performed rather than page implementation.
- `UI preview` means example data or temporary component state is used.
- Phone and Tablet exports are responsive variants of the same UI, not separate pages.

## Route pages already created

December 1 verification: direct registration, logout/class success dialogs,
authenticated catalog persistence and process restart/account isolation passed
in Android Expo Go. Dictionary/image dialogs and communication were checked on
tablet landscape 1920x1200, including 200% text. See
[flow verification](docs/ActivityFlowAlignment.md); physical devices and the wider
verification items below remain separate.

All 11 route pages have UI. Their current data sources and remaining limits are listed below.
The root layout is navigation infrastructure and is not counted as a page.

- [x] [Masuk](src/app/index.tsx) (`/`): username/password form, validation, and existing login API flow.
- [x] [Daftar](src/app/register.tsx) (`/register`): Guru/Siswa selection, validation, direct registration API, success confirmation, and account opening/Home.
- [x] [Verifikasi Email](src/app/verify-email.tsx) (`/verify-email`): legacy verification screen; no longer required by registration/login.
- [x] [Lupa Password](src/app/forgot-password.tsx) (`/forgot-password`): email form and OTP dialog for the existing recovery flow.
- [x] [Ganti Password](src/app/reset-password.tsx) (`/reset-password`): password/confirmation form and existing reset API flow.
- [x] [Beranda Guru dan Siswa](src/app/home.tsx) (`/home`): both role-specific menus exist under one route; rendered by [HomeView](src/components/home/HomeView.tsx).
- [x] [Katalog Gambar / PECS](src/app/pecs.tsx) (`/pecs`): account SQLite dictionaries/cards/images, browsing, sentence composition, individual removal, clear, and real empty/loading/error states. Speaker remains visual-only; activity writing is unfinished.
- [x] [Pengaturan Katalog](src/app/catalog-settings.tsx) (`/catalog-settings`): account SQLite/image persistence for word creation, dictionary creation/editing/order/deletion, image edits, custom deletion, and builtin reset.
- [x] [Kelas dan Siswa, Guru](src/app/teacher-classes.tsx) (`/teacher-classes`): API-backed classes, student rosters, creation/deletion/removal, join codes, and server activity reports.
- [x] [Riwayat Penggunaan, Siswa](src/app/usage-history.tsx) (`/usage-history`): account SQLite message history during the last 72 hours, timestamps, ordered/repeated picture cards, pagination and empty/error states. Communication does not yet generate message events.
- [x] [Pengaturan Kelas, Siswa](src/app/class-settings.tsx) (`/class-settings`): API-backed memberships, joining with valid class codes, success confirmation, leaving and empty/error states.

The authentication entries confirm existing UI and API wiring. They do not certify
live email delivery or end-to-end backend operation.

## Supporting forms and dialogs already created

These are part of existing pages, not additional route pages.

- [x] [Pendaftaran Berhasil](src/app/register.tsx): confirmation establishes the local account and opens Home.
- [x] [Konfirmasi Logout](src/components/home/HomeView.tsx): cancel or confirm before closing the account.
- [x] [Masukkan OTP Email](src/app/forgot-password.tsx): recovery code, resend countdown, cancel, and confirm.
- [x] [Password Berhasil Diganti](src/app/reset-password.tsx): confirmation and return to login.
- [x] [Membuat Kata Baru](src/components/catalog/CreateWordModal.tsx): gallery image, word label, saved-word selection, validation, cancel, and local save.
- [x] [Kata Tersimpan](src/components/catalog/CreateWordModal.tsx): confirmation within the word-creation modal.
- [x] [Membuat Kamus Baru](src/components/catalog/CreateDictionaryModal.tsx): gallery image, name, hex color, named color choices, validation, and cancel. The Buat Kamus action opens this dialog.
- [x] [Kamus Berhasil Dibuat](src/components/catalog/CreateDictionaryModal.tsx): confirmation after the cover, dictionary and first position are persisted.
- [x] [Tambah Kelas, Guru](src/components/classes/TeacherClassesScreen.tsx): API creation followed by a success confirmation dialog.
- [x] [Hapus Kelas, Guru](src/components/classes/TeacherClassesScreen.tsx): confirmed deletion through the API.
- [x] [Tambah Kelas / Masuk ke Kelas, Siswa](src/components/classes/JoinClassDialog.tsx): code validation/API joining followed by success confirmation.
- [x] [Keluar dari Kelas, Siswa](src/components/classes/StudentClassSettingsScreen.tsx): confirmed API membership removal.

## Figma-derived supporting views

The seven supporting views first added November 26 now use the data sources below.
Completed-activity generation and synchronization remain separate work.

- [x] [Modifikasi Kamus](src/components/catalog/EditDictionaryModal.tsx): persistent cover/name/color/order and confirmed deletion; cancelling ends the action without writes.
- [x] [Konfirmasi Perubahan Urutan Kamus](src/components/catalog/EditDictionaryModal.tsx): proposed order matching the Phone/Tab confirmation designs, persisted only after confirmation.
- [x] [Modifikasi Gambar Kustom](src/components/catalog/EditAssetModal.tsx): persistent image/label changes and confirmed global asset deletion, preserving recorded history.
- [x] [Modifikasi Gambar Bawaan](src/components/catalog/EditAssetModal.tsx): persistent edits and confirmed restoration of original name/path. Bundled builtin picture files are still unavailable.
- [x] [Daftar Siswa dalam Kelas](src/components/classes/TeacherStudentsView.tsx): API roster, code action, confirmed removal, empty/error states and return navigation.
- [x] [Kode Kelas untuk Menambah Siswa](src/components/classes/ClassCodeDialog.tsx): API code reuse, ten-minute expiry/countdown, regeneration and cross-device joining.
- [x] [Riwayat Kelas dan Siswa](src/components/classes/TeacherHistoryView.tsx): API charts/rankings for active members since joining, with refresh, errors and empty-history states.

## Figma naming differences

- `[Guru] Menu Details` and `[Siswa] Menu Details` map to the two views of `/home`.
- `[Siswa] Menu Kustomisasi` maps to `/catalog-settings`, titled Pengaturan Katalog.
- `[Siswa] Modifikasi Gambar-1.png` contains the Membuat Kata Baru design, which is
  already implemented. It is different from the pending image-editing dialogs.
- `[Siswa] Masuk ke Kelas.png` is implemented as the Tambah Kelas modal in `/class-settings`.

## Android UI verification

These checks record verification documented in
[ImplementationStatus.md](docs/ImplementationStatus.md). Missing verification does
not mean the UI is absent.

- [x] Phone portrait emulator checks for Kelas dan Siswa, Riwayat Penggunaan, and Pengaturan Kelas Siswa.
- [x] Tablet landscape emulator checks for Pengaturan Kelas Siswa and its join-code dialog.
- [x] System text at 200% checked for Pengaturan Kelas Siswa in tablet landscape.
- [x] Membuat Kamus Baru checked in Android Expo Go using the actual form in an isolated UI preview: real gallery selection/cancel, validation, named/custom colors, preview/edit, close/Back, and reset on reopening. Phone portrait, tablet landscape, and 200% system text in landscape were checked. The signed-in catalog flow was inspected in source, not exercised end to end.
- [x] All seven November 26 additions checked in an isolated Android Expo Go preview: phone portrait, tablet landscape (1728x1080), and 200% system text in landscape. Validation, confirmation/cancel, original-data preservation, student-count updates, history/empty views, code expiry/renewal, and return navigation were checked. See [the verification report](docs/UICompletionVerification.md) for scope and evidence.
- [ ] Tablet landscape verification for the remaining pages, including Beranda, PECS, Pengaturan Katalog, Riwayat Penggunaan, Kelas dan Siswa Guru, and authentication forms.
- [ ] Physical Android-device verification of the page previews and new catalog dialogs.
- [ ] Hardware-keyboard Escape closure: Expo Go hides the native dialog without clearing editor state. Android Back and visible close/cancel controls pass. A standalone APK check is blocked by the incomplete local NDK installation; see the verification report.

Expo orientation is `default`, allowing rotation. Previously generated Android
projects need configuration regeneration and a rebuild to apply this native setting.
iOS is outside the current development scope.

## Maintenance notes

Update this file when a page or dialog is added, connected to real data, or verified
on a new Android layout. Reinspect its source before changing the status.

The unused [MenuModal](src/components/pecs/MenuModal.tsx) and
[PlaceholderPage](src/components/home/PlaceholderPage.tsx) components are not counted
as additional pages. No current route renders `PlaceholderPage`.
