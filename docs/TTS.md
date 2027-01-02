# Device Text to Speech

## Scope and setup

The communication catalog uses `expo-speech` 58.0.4 with Expo SDK 58. It reads the
ordered effective labels of the selected cards through the device's TTS engine.
Selecting a card is silent. The speaker starts a sentence. Voice settings and
preview code are retained but hidden by `SHOW_SPEECH_SETTINGS = false` in
`src/speech/config.ts`.

With settings hidden, the app always uses the first available Indonesian voice
and ignores stored manual choices without deleting them. Users compose a sentence
and press the speaker directly. If no Indonesian voice is listed, open Android
Settings, search for **Text-to-speech**
or **Teks ke ucapan**, select an engine, and install Indonesian voice data if
required. Downloading that data may need internet once. Return to the application
and press the speaker again. No personal recording is needed.

When settings are enabled, manual voice choices are saved in the active account's
`app_metadata` as `speech.voice.v1`. This preference is preserved but not read in
automatic-only mode.
The application checks it against the runtime voice list when preparing playback.
An unavailable choice falls back to the first remaining Indonesian voice; there
is no intentional fallback to another language. The app does not store an
automatic offline-verification flag.

Expo exposes voice identifiers and languages, but does not expose Android's
`isNetworkConnectionRequired` metadata. A listed Indonesian voice can still need
network access or downloaded data. Verify the selected voice in airplane mode;
names, quality labels and successful online playback do not prove offline support.

## Implementation

- `src/speech/expoSpeechEngine.ts` wraps the Expo API and serializes native stop
  operations across catalog owners. Speech uses the selected voice identifier,
  `language: 'id'`, `rate: 0.5`, and `pitch: 1`.
- `src/speech/PlaybackController.ts` owns readiness, one active request, input
  limits, callbacks, cancellation generations and bounded initialization/start
  waits. Voice initialization never queues an utterance. Completed initialization
  or callbacks from a canceled request cannot start speech or change newer state.
- `src/speech/useSentenceSpeech.ts` binds the controller to catalog focus,
  foreground state and authenticated account changes. Background, blur, clear-all,
  logout and account switching stop playback. Returning never resumes audio.
- `src/speech/voicePreference.ts` reads/writes the existing account database through
  its owner and work queue. Preference loading/saving is independent of audio;
  selection remains usable during slow or failed storage.
- `SpeechSettings` retains selection, explicit preview, reload, stop and close,
  behind the disabled visibility flag. Missing-voice guidance, retry and setup
  errors are temporarily hidden by `SHOW_MISSING_VOICE_NOTICE = false`. Without an
  Indonesian voice, pressing the speaker checks for a voice again. If there is still
  none, the usual preparation/reading states run for an estimated duration with no
  audio, and the sentence is recorded as `message_completed` under the usual rules.
  The catalog displays preparation/playback/error states using native callbacks.
  The speaker ignores taps during preparation/playback; card composition remains
  available. Single-card edits do not alter audio already submitted.

Activity recording is submitted for an accepted sentence request without awaiting
SQLite. `message_completed` means the request was accepted, not that speech finished
or was heard. The event and repetition signature still commit atomically. Replays,
clear boundaries and Teacher exclusions follow [activity rules](ActivityAndPlaybackRules.md).
No backend, sync contract or database migration is added.

The SDK 58 Android source reviewed uses `Locale.Builder.setLanguage`, so the
adapter uses the language subtag `id` and an explicit Indonesian voice identifier.
This avoids relying on a region-tag string alone. Recheck that implementation when
upgrading Expo Speech.

## Automated verification

Run TypeScript and lint:

```sh
npx tsc --noEmit
npx expo lint
```

Run targeted tests:

```sh
node --test scripts/speech.test.cjs scripts/speech-ui.test.cjs scripts/activity-events.test.cjs scripts/database-schema.test.cjs
```

These exercise the adapter contract, input limits, voice selection, delayed
initialization and cancellation, stale callbacks, stop/start failure, duplicate
taps, storage failures, ordered recording during slow writes, account isolation,
database reopening, and component handlers with native adapters. They do not
synthesize audio or establish native persistence, pronunciation, latency or
offline capability on Android/iOS.

Android JavaScript bundling can be checked without generating a native project:

```sh
npx expo export --platform android --output-dir .expo/tts-verification
```

## Manual acceptance checks

1. Start the existing Expo Go flow (`scripts/android-usb.bat` or `npx expo start --go`).
   Expo Speech is included in Expo Go; a custom AI native module is not required.
2. Enter the catalog and confirm the speaker works with the first available
   Indonesian voice, with no voice-settings button or panel. Existing manual
   preferences must not change the automatic voice. If no voice is available,
   verify that no notice appears and the speaker shows the normal playback states silently.
3. Compose **Saya mau makan**, repeat cards, and try custom labels including
   **Ahihi**, names, abbreviations, numbers and several-word labels. Confirm order,
   intelligibility and absence of crashes. Unusual words may have imperfect pronunciation.
4. After setup, enable airplane mode in the already-loaded application and repeat
   the sentence tests. Confirm the selected voice works without
   Wi-Fi/mobile data. If it fails, install/select an offline-capable Indonesian voice.
5. Tap speaker rapidly; only one request should play. Clear all during preparation
   and during speech. Leave the catalog, background the app, or logout while speaking.
   Audio must stop and must not reappear after returning.
6. Replay the same sentence and inspect history for the existing deduplication rules.
   Try Teacher preview; it should not create Student events. If voice settings are
   re-enabled later, voice preview must also remain excluded from activity recording.
7. Record first-play and subsequent-play delays separately, and judge actual audible
   onset. Callback timing alone is not proof of what the listener heard.

Expo Go/Metro may need a development-server connection to load or reload JavaScript.
Test an already-loaded app first. A fully offline cold launch must also be checked
later using an installed build with embedded JavaScript; inability to reach Metro
does not itself diagnose a TTS voice problem. No native build or ADB test was run
as part of this implementation. On physical iOS devices, also check silent mode.

## Sources

- [Expo Speech SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/speech/).
- [Expo SDK 58 Android source](https://github.com/expo/expo/blob/sdk-58/packages/expo-speech/android/src/main/java/expo/modules/speech/SpeechModule.kt).
- [Android Voice metadata](https://developer.android.com/reference/android/speech/tts/Voice).
- [Android TTS setup](https://support.google.com/accessibility/android/answer/6006983?hl=en).
