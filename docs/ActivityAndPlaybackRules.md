# Activity Events and Playback

December 1, 2026: the local history reader now uses valid `message_completed`
payloads for this account during the last 72 hours. Items may also carry an optional
local image snapshot `{ "image": { "path": "custom-images/<uuid>.jpg", "sourceType": "custom" } }`.
Before asset changes, missing snapshots on existing valid message items are filled
with the previous picture reference in the same transaction, preserving historical
labels, IDs and occurrence times. These local image references do not upload bytes
or define a sync contract. See [flow alignment](ActivityFlowAlignment.md).
Sentence playback and activity writing remain excluded from that change.

These rules supplement [AGENTS.md](../AGENTS.md). They describe agreed behavior,
not implemented functionality; inspect current code and [implementation status](ImplementationStatus.md).

## Event model

There are no `messages` or `message_items` tables in the agreed event model.
Teacher preview must not create student activity events.

| Event | Meaning |
| --- | --- |
| `asset_selected` | Record when a card is appended to the sentence strip. Removing it later does not undo the selection. |
| `message_completed` | Record a nonempty sentence for an accepted playback request that satisfies the repetition rule below. It does not prove that audio finished playing or was heard. |

Sentence payloads preserve ordered asset IDs and effective labels as historical
snapshots. Repeated occurrences of the same asset are allowed. Do not replace
historical labels with an asset's `default_name` or rewrite them after a rename.
Validate event-specific payload semantics in application code; valid JSON alone
is insufficient.

December 1 reporting read contract: the Cold report recognizes `message_completed`
payloads shaped as `{ "version": 1, "items": [{ "assetId": "...", "label": "..." }] }`.
The ordered array must be nonempty and every item must have nonblank string
references/labels. Duplicate cards are retained. Reporting groups exact historical
label text and counts one occurrence per card; multiword labels stay one card.
Invalid or unsupported eligible events produce an explicit ignored-event count.
See the sibling backend's `docs/ActivityReports.md`. This establishes the reporting
read shape; local event creation, the playback lifecycle, and synchronization
ingestion are not implemented by the report and retain their separate decisions.

## Playback repetition rule

Compare ordered asset IDs and effective labels with the last recorded sentence
signature. Ignore empty strips and additional presses while playback or press
processing is active.

| Sequence or action | Required behavior |
| --- | --- |
| First playback of A | Record an event. |
| Replay unchanged A | Play without recording another event. |
| Edit A to B and back to A without playing B | Do not record another A. |
| Play A, then B, then A | Record three events. |
| Clear the strip | Reset the signature. Reconstructing and playing A may create a new event. |
| Restore the strip after restart | Restore its signature consistently. |

Save the event and signature consistently. A failed write must not falsely mark
the sentence as recorded. Logging failure must not prevent communication audio.

These rules determine event creation. Network retry deduplication is separate;
follow [synchronization rules](SyncronizationRules.md) for uploads. Saving activity
locally does not itself trigger an upload.

## Session lifecycle

PECS session start/end behavior and crash recovery remain unresolved. Do not
silently choose them or equate backgrounding the app with reliably ending a session.
An active session permits `ended_at = NULL`; its `user_id` records ownership.
Read [storage rules](sqlite.md) for persistence and synchronization rules for
the agreed session-end upload trigger.
