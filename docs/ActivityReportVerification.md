# Teacher activity-report verification

December 1, 2026. The user approved word usage from `message_completed` and
confirmed two access boundaries: only students still active in the class, and
only activity since the current membership's join time. Leaving removes the row;
rejoining starts a new interval. The backend contract is documented in the sibling
repository's `docs/ActivityReports.md`.

## Implemented flow

Teacher Home -> Pengaturan Kelas dan Siswa -> the class's history/document action
opens Riwayat Kelas dan Siswa. The screen calls
`GET /classes/{classId}/activity-summary` through the existing account-scoped
credential transport. Home, the visible return-to-classes control, and Android
Back retain the established navigation pattern.

The first graph shows each student's most-used historical label and its frequency;
the second shows total card occurrences. The per-student tables use the same
ranked frequency arrays. Repeated cards count repeatedly, and multiword card labels
remain one occurrence. The mockup's inconsistent Jumlah Kalimat axis is represented
as word-usage frequency. Historical labels are not replaced with current asset names.

The backend returns zero counts for a current student without usable events and an
empty student list for an empty class. Unsupported or invalid eligible completed
events increment an explicit ignored-message count. The UI identifies incomplete
statistics, server data freshness, and the fact that device activity may not have
arrived. It does not substitute example values after failures.

The FE validates class identity, metric/scope, UTC timestamps, UUID uniqueness,
nonnegative safe counts, descending word frequencies, deterministic ties, unique
labels, and totals matching the complete word list. Loading and errors hide prior
statistics, including a later ownership denial. Twenty words per student are
initially shown; More reveals another twenty. No new package or native module was
added. Existing transport timeout, cancellation, account isolation, and 401 local
access behavior remain in force.

## Design and accessibility

The supplied Figma monochrome direction is retained: bold class/student headings,
two graphs, and alternating table rows. Horizontal bars preserve student names,
labels, and values on phones. Wide landscape layouts place the graphs side by
side; text scaling returns them to one column. Text wraps, and the existing page
ScrollView makes longer tables reachable. ENERGY 1, RHYTHM 2, MOTION 1 follow the
existing UI, with no new animation or decorative imagery.

Graph rows expose a combined student/label/count accessibility description. Retry,
More, Home, and return controls have accessible labels and existing focus/pressed
feedback. Errors and incomplete-report warnings use text, not color alone.
Warning `#8A3413` on `#FAFAFA` passed the repository contrast checker at 7.79:1;
the existing text, table, and button colors were retained.

## Automated verification

Passed `npx tsc --noEmit`, `npx expo lint`, and all 76 desktop checks:

```powershell
node --test scripts/classes-api.test.cjs scripts/auth-api.test.cjs scripts/auth-session.test.cjs scripts/database-schema.test.cjs scripts/catalog-store.test.cjs scripts/catalog-paging.test.cjs
```

The class transport fixture covers all nine methods, including the authenticated
GET report route, response identity, invalid nested counts/rankings, empty/zero
states, access and pending errors, cancellation, and timeout. Existing session
tests cover account-bound work, logout/switch cancellation, rejection of late
responses, and preserved local access after 401.

Backend checks passed 370 class/scaffold/OpenAPI assertions, including 29 report
parser/privacy/concurrency assertions and 39 deletion/ownership checks. The
separate authentication suite passed 122 assertions. The .NET solution built
with zero warnings and errors. The report checks cover occurrences, historical
labels, multiword labels, version/payload validation, no partial-event counts,
time boundaries, current/removed/rejoined students, ownership changes during a
request, cancellation, no stored-data mutations, and OpenAPI success metadata.

## Native Android verification

The actual Expo Router app ran in Expo Go against the real ASP.NET Core host and
the dedicated local PostgreSQL database `temanbicara_fe_report_tests`. Synthetic
verified accounts used normal login and UUID-scoped local initialization. Activity
records were inserted as test fixtures, not uploaded by a production writer.

Verified:

- Teacher class-history navigation and Android Back to the class list.
- Only the two current fixture students appear; the former member and its private
  activity do not appear.
- Most-used-word and total-word graphs, historical labels, multiword labels, and
  the ranked table agree with the API response.
- The More control reveals the remaining words beyond the initial twenty rows.
- Empty class, current student with no events, and unsupported payload warnings.
- API outage hides prior report content; retry restores the report after restart.
- Removing the Teacher's class ownership makes refresh return 404 and hides the
  previously displayed activity.
- Phone portrait at 1080x2424 and actual tablet landscape at 1920x1200.
- Tablet graphs side by side at normal text size and stacked/readable at 200% text;
  the complete word table remains reachable by scrolling.

Changing the emulator's size/font settings caused Expo Go to recreate its activity
and return to Home; checks reopened the report after configuration stabilized.
The completed report flows produced no observed new application JavaScript errors.
Display settings were restored, and test services were stopped after verification.

## Limits

The endpoint reads existing Cold tables and requires no new report migration.
It writes no activity, memberships, or account data. No shared Cold DB, production
credentials, SQLite schema, dependency, or native configuration was changed.

Production completed-sentence recording and synchronization are still absent.
Real reports may therefore remain empty until activity reaches the server through
that separate pipeline. `POST /sync/batches` is the only remaining backend 501
scaffold. The report groups current students' account activity; events contain no
class ID and cannot prove in which class an activity happened.

Physical Android devices, TalkBack, and hardware-keyboard traversal were not
verified here. Previously recorded Expo Go hardware-Escape/standalone-build issues
remain separate; this report does not claim a clean full antislop delivery gate.
