# Builtin PECS assets

Integrated December 10, 2026 from the supplied Asset PECS folders. The source
folder is unchanged. The repository copies omit category numbering and retain
the original image bytes and filename labels.

| Category | Pictures |
| --- | ---: |
| Penyusun Pesan | 12 |
| Permintaan | 9 |
| Pertanyaan | 6 |
| Sapaan | 4 |
| Perasaan | 8 |
| Kebutuhan | 7 |
| Orang | 4 |
| Tempat | 5 |
| Kegiatan | 8 |
| Benda | 8 |
| Arah | 8 |
| Perhitungan | 9 |
| Angka | 10 |
| **Total** | **98** |

`asset default` is a fourteenth dictionary containing all 98 shared asset rows.
It cannot be deleted or receive custom words; name, cover, color and order remain
editable. Ordinary categories can be deleted; their pictures remain in the aggregate
and in saved-word choices. Builtin cards can be personalized locally and reset to
their supplied label/image, but cannot be deleted. Historical labels remain snapshots.

## Content and identity

- `assets/pecs/catalog.json` stores category/asset UUIDs, labels, memberships, image
  paths and SHA-256 hashes. The version is a content hash, not the SQLite version.
- `src/catalog/builtinImages.ts` lists static image references for Metro. All image
  bytes ship with an Android export; no image server or image-byte sync is introduced.
- New IDs are deterministic namespaced hashes of category names or relative image
  paths. Keep them stable when revising published content. Moving/renaming a file
  currently creates a different asset ID; review the manifest before publishing.
- The five former starter IDs are reused. Existing accounts retain their dictionary
  order, colors and custom covers; missing new tabs append. Only a literal unchanged
  `Aktivitas` name is converted to `Kegiatan`.
- If a category has an existing same-word card, that card takes precedence in that
  category. The builtin remains accessible in `asset default`. No custom record is
  silently renamed, deleted or replaced.

To reproduce the current import from the original numbered folders:

```powershell
node scripts/import-pecs-assets.cjs 'E:/BINUS/Skripsi/Asset PECS'
```

The importer copies images and generates the manifest, static registry and SQL
seed. It rejects repeated category/word labels, does not rename/delete source
folders and does not connect to a database. Keep old published image paths available
when revising a package because historical activity can reference them.

## SQLite and Cold DB

The next catalog load applies the package once in the active account's SQLite
transaction. Content markers use the existing `app_metadata` table; no new table,
schema migration or database reset is required. Failed seeding rolls back its
dictionaries/assets/memberships/markers together. Later pack versions preserve
personalization and do not resurrect previously seeded categories that were deleted.

`scripts/cold-db-builtin-assets.sql` is an optional, manual PostgreSQL metadata seed
for the existing UUID schema. It inserts the same 98 builtin UUIDs with original
names, `source_type = 'builtin'` and `usersid = NULL`. It stores no image bytes or
dictionaries, preserves existing rows and aborts if an ID belongs to a non-builtin
or account-owned asset. Run it against the intended Cold DB after inspecting it;
the importer and application do not execute it.

This task did not change the configured Cold DB or backend code. Current sync accepts
historical activity snapshots referencing missing/deleted assets, so recording and
teacher reports do not depend on applying this optional metadata seed. Builtin
personalization remains excluded from asset uploads; event label snapshots still upload.

## Verification

All 155 FE desktop tests passed, including nine new fixture tests for package
integrity/UUIDs, account upgrades, idempotence, deletion/insertion protection,
category removal, activity snapshots/reset, account isolation and rollback/retry.
TypeScript, Expo lint and Android export also passed; the export includes all 98
supplied image files. No configured application database was used by these fixtures.

Scoped UI checks against real components with native browser adapters:

- R-03 PASS: 390-wide phone and 1280-by-800 tablet landscape previews had no
  horizontal page overflow; loaded picture elements reported no missing resources.
- R-23 PASS: pictures and labels come from the user's 98 supplied files; category
  icons use those same images, with no fabricated content.
- R-26 PASS: the aggregate has no Delete/Add Word action; ordinary category Delete
  remains available. Service tests reject aggregate deletion and direct insertion.
- R-35 PASS: Android export succeeded; previews exercised category editing,
  aggregate selection and paging to the final `tiga`/`tujuh` cards.

Still verify on Android: first-run/upgrade initialization, persisted personalization
after app restart and account switching, TalkBack, touch pagination, and offline
startup in a standalone/development build. Browser adapters and desktop SQLite
tests do not prove these device behaviors. Testing checklist results remain unmarked.
