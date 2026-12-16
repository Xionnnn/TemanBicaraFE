-- Manual ColdDB checks for BlackboxTestingChecklist.md, BB-SYNC-01..10.
-- Open this file in pgAdmin Query Tool and execute one numbered block at a time.
-- These statements only read data. They do not create fixtures, reset accounts,
-- change passwords, insert events, or run migrations.
--
-- Run Q00 before testing. Replace the REPLACE_* literals in the block you use:
--   REPLACE_S1_UUID / REPLACE_S2_UUID: users.id from Q00.
--   REPLACE_FROM_UTC / REPLACE_UNTIL_UTC: e.g. 2026-12-10 09:00:00.000000.
--   REPLACE_EVENT_UUID: event_logs.id from Q01 or the matching HotDB record.
--   REPLACE_ASSET_UUID: the exact asset UUID from Q06a or an event payload.
--   REPLACE_CLASS_ID: class_rooms.id from Q08a.
-- Invalid placeholders deliberately fail rather than produce misleading empty results.
--
-- Time windows include FROM and exclude UNTIL. All timestamp literals are UTC.
-- received_at is the FIRST server insertion time and stays unchanged on replay.
-- created_at is the device's activity time; offline events can have old created_at.
-- updated_at on assets is device metadata time, not a server upload receipt.
-- Use a fresh time window and distinguishable activity for each case. Save the
-- initial results, then rerun at each checkpoint with the same FROM and a new UNTIL.
-- Counts include all matching activity in that window, so avoid unrelated actions.
-- These queries cannot inspect HotDB, prove audio played, or prove that a network
-- interruption actually occurred. No durable batch receipt/tombstone exists in ColdDB.


-- Q00a: database target and UTC clock. Record this time before/after each case.
SELECT current_database() AS database_name,
       clock_timestamp() AT TIME ZONE 'UTC' AS server_now_utc;

-- Q00b: find the S1/S2 account UUIDs. No password or OTP fields are selected.
SELECT u.id AS user_id,
       u.user_name,
       r.role_name,
       u.created_at AS account_created_at_utc
FROM public.users AS u
LEFT JOIN public.roles AS r ON r.id = u.rolesid
ORDER BY r.role_name, u.user_name, u.id;


-- Q01: received activity timeline. BB-SYNC-01/03/04/05/08.
-- In SYNC-03, inspect before reconnect, after reconnect without action, and after
-- the next Student action. A Teacher refresh does not send the Student's queue.
WITH params AS (
    SELECT 'REPLACE_S1_UUID'::uuid AS student_id,
           TIMESTAMP 'REPLACE_FROM_UTC' AS from_utc,
           TIMESTAMP 'REPLACE_UNTIL_UTC' AS until_utc
)
SELECT e.id AS event_id,
       s.id AS session_id,
       u.id AS user_id,
       u.user_name,
       e.event_type,
       e.created_at AS activity_created_at_utc,
       e.received_at AS first_received_at_utc,
       e.updated_at AS activity_updated_at_utc,
       CASE
           WHEN e.event_type = 'asset_selected' THEN e.payload ->> 'label'
           WHEN e.event_type = 'message_completed' THEN (
               SELECT string_agg(word.item ->> 'label', ' ' ORDER BY word.position)
               FROM jsonb_array_elements(
                   CASE WHEN jsonb_typeof(e.payload::jsonb -> 'items') = 'array'
                        THEN e.payload::jsonb -> 'items' ELSE '[]'::jsonb END
               ) WITH ORDINALITY AS word(item, position)
           )
       END AS historical_sentence_or_label,
       e.payload
FROM public.event_logs AS e
JOIN public.sessions AS s ON s.id = e.sessionsid
JOIN public.users AS u ON u.id = s.usersid
CROSS JOIN params AS p
WHERE s.usersid = p.student_id
  AND e.received_at >= p.from_utc
  AND e.received_at < p.until_utc
ORDER BY e.received_at, e.created_at, e.id;


-- Q02: count received events separately from completed sentences.
-- BB-SYNC-01/03/04/05/08. Compare with the accepted sentences actually recorded,
-- not the number of speaker taps: unchanged replay need not create another event.
-- New uploads through the current API have validated version-1 payloads.
-- These are ingestion counts, not the membership-filtered Teacher report totals.
WITH params AS (
    SELECT 'REPLACE_S1_UUID'::uuid AS student_id,
           TIMESTAMP 'REPLACE_FROM_UTC' AS from_utc,
           TIMESTAMP 'REPLACE_UNTIL_UTC' AS until_utc
), received AS (
    SELECT e.*
    FROM public.event_logs AS e
    JOIN public.sessions AS s ON s.id = e.sessionsid
    CROSS JOIN params AS p
    WHERE s.usersid = p.student_id
      AND e.received_at >= p.from_utc
      AND e.received_at < p.until_utc
)
SELECT count(*) AS total_events_received,
       count(*) FILTER (WHERE event_type = 'asset_selected') AS selections_received,
       count(*) FILTER (WHERE event_type = 'message_completed') AS sentences_received,
       COALESCE(sum(
           CASE WHEN event_type = 'message_completed'
                     AND jsonb_typeof(payload::jsonb -> 'items') = 'array'
                THEN jsonb_array_length(payload::jsonb -> 'items') ELSE 0 END
       ), 0) AS card_occurrences_in_sentences,
       count(DISTINCT sessionsid) AS sessions_with_received_events,
       min(received_at) AS first_received_at_utc,
       max(received_at) AS last_received_at_utc
FROM received;


-- Q03: session lifecycle and stored activity. BB-SYNC-01/05/08.
-- Match session_id with Q01. An active catalog session may have ended_at = NULL.
-- After force stop, abandoned-session closure is queued on the next catalog entry;
-- Cold only reflects that closure after a successful upload.
WITH params AS (
    SELECT 'REPLACE_S1_UUID'::uuid AS student_id
)
SELECT s.id AS session_id,
       u.user_name,
       s.started_at AS started_at_utc,
       s.ended_at AS ended_at_utc,
       s.created_at AS created_at_utc,
       s.updated_at AS updated_at_utc,
       count(e.id) AS stored_events,
       count(e.id) FILTER (WHERE e.event_type = 'message_completed') AS stored_sentences
FROM public.sessions AS s
JOIN public.users AS u ON u.id = s.usersid
LEFT JOIN public.event_logs AS e ON e.sessionsid = s.id
CROSS JOIN params AS p
WHERE s.usersid = p.student_id
GROUP BY s.id, u.user_name, s.started_at, s.ended_at, s.created_at, s.updated_at
ORDER BY s.created_at DESC, s.id;


-- Q04: actual owner of each received sentence. BB-SYNC-06.
-- Use a distinguishable sentence for S1. While S2 is active it must not appear
-- under S2; after S1 returns and uploads, it must appear under S1.
WITH params AS (
    SELECT 'REPLACE_S1_UUID'::uuid AS s1_id,
           'REPLACE_S2_UUID'::uuid AS s2_id,
           TIMESTAMP 'REPLACE_FROM_UTC' AS from_utc,
           TIMESTAMP 'REPLACE_UNTIL_UTC' AS until_utc
)
SELECT CASE WHEN s.usersid = p.s1_id THEN 'S1' ELSE 'S2' END AS actual_owner,
       u.id AS user_id,
       u.user_name,
       s.id AS session_id,
       e.id AS event_id,
       words.sentence AS historical_sentence,
       e.created_at AS activity_created_at_utc,
       e.received_at AS first_received_at_utc
FROM public.event_logs AS e
JOIN public.sessions AS s ON s.id = e.sessionsid
JOIN public.users AS u ON u.id = s.usersid
CROSS JOIN params AS p
CROSS JOIN LATERAL (
    SELECT string_agg(word.item ->> 'label', ' ' ORDER BY word.position) AS sentence
    FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(e.payload::jsonb -> 'items') = 'array'
             THEN e.payload::jsonb -> 'items' ELSE '[]'::jsonb END
    ) WITH ORDINALITY AS word(item, position)
) AS words
WHERE s.usersid IN (p.s1_id, p.s2_id)
  AND e.event_type = 'message_completed'
  AND e.received_at >= p.from_utc
  AND e.received_at < p.until_utc
ORDER BY e.received_at, e.id;


-- Q05: persistence/ownership of known event UUIDs. BB-SYNC-05/06/08.
-- Add VALUES rows for other expected events. Reuse their actual UUIDs; do not
-- generate new UUIDs for this check. Replays retain first_received_at_utc.
-- A primary key already prevents duplicate UUID rows. Also use Q02 to detect
-- unexpected extra message events with DIFFERENT UUIDs in the controlled window.
-- Equal payloads alone do not prove duplicates: clear-all can validly record them again.
WITH expected(event_id, student_id) AS (
    VALUES ('REPLACE_EVENT_UUID'::uuid, 'REPLACE_S1_UUID'::uuid)
)
SELECT x.event_id AS expected_event_id,
       x.student_id AS expected_user_id,
       e.id IS NOT NULL AS event_is_stored,
       s.usersid AS actual_user_id,
       COALESCE(s.usersid = x.student_id, false) AS owner_matches,
       e.sessionsid AS session_id,
       e.event_type,
       e.created_at AS activity_created_at_utc,
       e.received_at AS first_received_at_utc,
       e.payload
FROM expected AS x
LEFT JOIN public.event_logs AS e ON e.id = x.event_id
LEFT JOIN public.sessions AS s ON s.id = e.sessionsid
ORDER BY x.event_id;


-- Q06a: custom asset metadata currently stored for S1. Extra asset-sync coverage.
-- This does not list uploaded image files: image bytes/dictionaries are not synced.
WITH params AS (
    SELECT 'REPLACE_S1_UUID'::uuid AS student_id
)
SELECT a.id AS asset_id,
       a.asset_name,
       a.default_name,
       a.source_type,
       a.usersid AS owner_id,
       a.created_at AS device_created_at_utc,
       a.updated_at AS device_updated_at_utc
FROM public.assets AS a
CROSS JOIN params AS p
WHERE a.usersid = p.student_id
  AND a.source_type = 'custom'
ORDER BY a.updated_at DESC, a.id;


-- Q06b: exact asset state after creation/edit/deletion. BB-SYNC-10 / extra metadata checks.
-- After an acknowledged deletion, asset_is_stored should be false. If the asset
-- was created AND deleted offline, it may never have existed in ColdDB at all.
-- Absence alone cannot prove a delete was acknowledged: there is no receipt/tombstone.
-- Compare asset_name with the LAST saved HotDB label, not the largest updated_at.
WITH params AS (
    SELECT 'REPLACE_S1_UUID'::uuid AS student_id,
           'REPLACE_ASSET_UUID'::uuid AS asset_id
)
SELECT p.asset_id AS expected_asset_id,
       a.id IS NOT NULL AS asset_is_stored,
       a.usersid AS actual_owner_id,
       CASE WHEN a.id IS NULL THEN NULL ELSE a.usersid = p.student_id END AS owner_matches,
       a.asset_name,
       a.default_name,
       a.source_type,
       a.created_at AS device_created_at_utc,
       a.updated_at AS device_updated_at_utc
FROM params AS p
LEFT JOIN public.assets AS a ON a.id = p.asset_id;


-- Q07: historical labels survive asset edit/delete. BB-SYNC-10.
-- This reads snapshot labels from the event, independently of the current asset.
-- The expected old label must remain even when current_asset_name changes or is NULL.
WITH params AS (
    SELECT 'REPLACE_S1_UUID'::uuid AS student_id,
           'REPLACE_ASSET_UUID'::uuid AS asset_id
)
SELECT e.id AS event_id,
       e.sessionsid AS session_id,
       e.created_at AS activity_created_at_utc,
       e.received_at AS first_received_at_utc,
       word.position AS card_position,
       word.item ->> 'assetId' AS historical_asset_id,
       word.item ->> 'label' AS historical_label,
       a.asset_name AS current_asset_name,
       a.id IS NULL AS asset_metadata_absent,
       a.usersid AS current_asset_owner_id
FROM public.event_logs AS e
JOIN public.sessions AS s ON s.id = e.sessionsid
CROSS JOIN params AS p
CROSS JOIN LATERAL jsonb_array_elements(
    CASE WHEN jsonb_typeof(e.payload::jsonb -> 'items') = 'array'
         THEN e.payload::jsonb -> 'items' ELSE '[]'::jsonb END
) WITH ORDINALITY AS word(item, position)
LEFT JOIN public.assets AS a ON a.id::text = word.item ->> 'assetId'
WHERE s.usersid = p.student_id
  AND e.event_type = 'message_completed'
  AND word.item ->> 'assetId' = p.asset_id::text
ORDER BY e.created_at, e.id, word.position;


-- Q08a: class IDs, Teacher associations and CURRENT Student memberships.
-- Use this if uploaded activity is absent from a Teacher report, or to confirm
-- that both S1 and S2 can be observed in SYNC-06. Empty classes still appear.
SELECT c.id AS class_id,
       c.class_name,
       c.created_at AS class_created_at_utc,
       teacher.id AS teacher_id,
       teacher.user_name AS teacher_name,
       student.id AS student_id,
       student.user_name AS student_name,
       r.role_name AS student_account_role,
       m.joined_at AS current_joined_at_utc
FROM public.class_rooms AS c
LEFT JOIN public.class_rooms_teachers AS t ON t.class_roomsid = c.id
LEFT JOIN public.users AS teacher ON teacher.id = t.teachersid
LEFT JOIN public.class_rooms_students AS m ON m.class_roomsid = c.id
LEFT JOIN public.users AS student ON student.id = m.studentid
LEFT JOIN public.roles AS r ON r.id = student.rolesid
ORDER BY c.id, teacher.id, student.id;


-- Q08b: report eligibility by membership/time for received test sentences.
-- BB-SYNC-01/03/04/05/06/08/10, when the Cold rows and Teacher report differ.
-- The report also validates payloads and Teacher access. This is a membership/time
-- diagnostic, not an exact replacement for the backend report calculation.
-- The report uses created_at >= CURRENT joined_at, not received_at >= joined_at.
WITH params AS (
    SELECT 'REPLACE_S1_UUID'::uuid AS student_id,
           'REPLACE_CLASS_ID'::bigint AS class_id,
           TIMESTAMP 'REPLACE_FROM_UTC' AS from_utc,
           TIMESTAMP 'REPLACE_UNTIL_UTC' AS until_utc
)
SELECT e.id AS event_id,
       u.user_name,
       r.role_name,
       p.class_id,
       m.joined_at AS current_joined_at_utc,
       e.created_at AS activity_created_at_utc,
       e.received_at AS first_received_at_utc,
       CASE
           WHEN r.role_name IS DISTINCT FROM 'Student' THEN 'not_student'
           WHEN m.studentid IS NULL THEN 'not_current_member'
           WHEN e.created_at < m.joined_at THEN 'before_current_membership'
           WHEN e.created_at > (clock_timestamp() AT TIME ZONE 'UTC') THEN 'future_activity_time'
           ELSE 'membership_and_time_eligible; payload_and_teacher_access_still_required'
       END AS eligibility_reason,
       e.payload
FROM public.event_logs AS e
JOIN public.sessions AS s ON s.id = e.sessionsid
JOIN public.users AS u ON u.id = s.usersid
LEFT JOIN public.roles AS r ON r.id = u.rolesid
CROSS JOIN params AS p
LEFT JOIN public.class_rooms_students AS m
    ON m.studentid = s.usersid AND m.class_roomsid = p.class_id
WHERE s.usersid = p.student_id
  AND e.event_type = 'message_completed'
  AND e.received_at >= p.from_utc
  AND e.received_at < p.until_utc
ORDER BY e.created_at, e.id;
