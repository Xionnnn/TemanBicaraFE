# Activity Events and Playback

## Temporary testing behavior, December 31, 2026

While `SHOW_MISSING_VOICE_NOTICE = false`, a sentence submitted without an available
Indonesian voice is accepted, shown as being read silently, and recorded as
`message_completed`. The user approved this for testing. Repetition rules are
unchanged, and these events synchronize like any other. Setting the flag to `true`
restores the rule that a request without a voice creates no completion.

## Expo Speech implementation, December 9, 2026

The catalog now uses Expo Speech with an explicitly selected Indonesian device
voice. A playback controller owns duplicate-press suppression while preparing or
speaking. Accepted completions can queue behind earlier SQLite work; pending or
failed activity writes do not prevent audio. Event/signature transactions and
the repetition rules below remain unchanged.

An accepted request snapshots the ordered effective labels after voice/input and
account checks. It records `message_completed` independently of audio callbacks.
Requests rejected before acceptance create no completion. Later synthesis failure
or cancellation does not remove an already recorded event. Voice setup and voice
previews create no Student events or sessions beyond the normal catalog lifecycle.

Clear-all, catalog blur/unmount, backgrounding, logout and account changes cancel
pending playback and stop audio; foregrounding never resumes it automatically.
Backgrounding still does not end the PECS session. Individual card edits affect
the next request, while audio uses the snapshot already submitted. See
[TTS implementation and manual checks](TTS.md) for setup, tests and device limits.

## Decisions confirmed December 2, 2026

Student activity is now recorded locally from the communication catalog. Appending
a card records `asset_selected` with `{ version: 1, assetId, label, image }`.
Pressing the sentence-output button with a nonempty strip records
`message_completed` using the version-1 ordered `items` contract below. The user
explicitly approved this recording trigger while actual TTS remains deferred;
the event does not assert that audio played. Teacher preview records neither
events nor PECS sessions. Removing a card does not erase its selection event.

The repetition rules below apply. A completion's event and last signature are
saved in one transaction; a failed write does not advance the signature. The
signature includes ordered IDs/labels and a clear boundary. Even if clearing the
persisted signature fails, the next completion carries a new boundary and can be
recorded. Extra output presses during processing and empty requests are ignored.
Recording errors show a nonblocking notice; card selection and composition remain
usable. No network requests or synchronization are added.

A Student PECS session begins when the catalog route gains focus and ends on
leaving it or logout/account closure. Backgrounding alone keeps it open. The next
catalog entry closes abandoned sessions at their last persisted `updated_at`
(the start time if no later activity was saved), then creates a new session.
The sentence strip starts empty on each entry; no strip/signature restoration is
attempted after process death. Logout waits for accepted local work and attempts
session closure before closing SQLite. If that final write fails, local logout
continues and the next entry uses the same abandoned-session recovery rule.

The dated December 1 text below records the earlier implementation boundary.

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

PECS session start/end and crash recovery follow the December 2 decision above.
Do not equate backgrounding the app with ending a session.
An active session permits `ended_at = NULL`; its `user_id` records ownership.
Read [storage rules](sqlite.md) for persistence and synchronization rules for
the agreed session-end upload trigger.
