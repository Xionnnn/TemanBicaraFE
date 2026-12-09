# Offline Android speech

## Current development scope

The sentence speaker uses a local Expo module, sherpa-onnx 2.0.3 and the
Supertonic 3 INT8 model. Only Indonesian (`id`), speaker 0, speed 1.0 and eight
generation steps are exposed. The first tap initializes the bundled model on a
worker thread. The app generates float PCM and plays it with Android AudioTrack;
it does not call a cloud service or the device's installed TTS engine. No audio
recordings are saved. Backgrounding releases the model after cancelled work exits.

The model and runtime are build inputs. A fresh clone needs an internet
connection to prepare them; the installed APK contains the required voice files
and needs neither a voice download nor Android TTS settings. Expo Go cannot load
this module. iOS and web show an unavailable message and retain the sentence.

The original model supports multiple languages; bundling it does not expose
additional language or voice settings. RAM, pronunciation, startup latency and
final APK size require device testing. The user deferred minimum-spec and ADB
checks while development proceeds.

## Preparing a build

Use the existing npm dependencies, Node and `tar` with bzip2 support (available
on modern Windows, macOS and Linux):

```sh
npm ci
npm run tts:prepare
npm run tts:check
npx expo run:android
```

The last command builds and runs Android; run it manually when ready for device
testing. Native code changes require a new build. JavaScript-only changes can
use the existing development workflow afterwards.

`scripts/tts-artifacts.json` pins source URLs and SHA-256 hashes. Preparation
downloads about 181 MB, verifies each artifact, extracts only the seven required
model files, and copies all component licenses into Android assets. Large
generated inputs live under ignored `.cache/tts/` and
`modules/teman-bicara-tts/vendor/`; packaged model copies are ignored as well.
Do not commit these copies. Repeat preparation on another developer's machine or
in CI before Gradle runs. The module's Gradle pre-build check fails with a setup
instruction if assets are missing, changed or outdated. It never downloads them.

The runtime AAR is exposed through a local Maven repository so Gradle resolves
and packages the dependency's JNI libraries. The `withBundledTts` Expo config
plugin registers that repository for all Android projects, including the app
that consumes the module. JNI-facing class names
are preserved for release builds. Model files are stored uncompressed in APK
assets. The application's license stays separate from Apache-2.0, MIT and the
model's OpenRAIL-M license. Preserve the bundled license files and their use
restrictions in redistributed builds. Sources and attribution are in
`modules/teman-bicara-tts/licenses/NOTICE.md`.

## Interaction and activity rules

- Speak only when the sentence speaker is pressed with a nonempty strip.
- Snapshot the ordered card IDs, effective labels and local image references at
  acceptance. Strip edits affect the next request.
- Ignore additional taps during preparation, synthesis and playback. No queue,
  automatic replay or automatic resume is created.
- Stop on clearing the strip, leaving the catalog, backgrounding, logout or an
  account change. Losing Android audio focus also stops playback.
- Keep cards editable and Home/Clear usable while speech is busy. Show actual
  preparation/playback state. On failure, retain the sentence and allow another
  speaker press; do not simulate audio with a timer.
- Submit existing `message_completed` activity independently of audio. It means
  an accepted output request, including one whose audio later fails. Existing
  repetition signatures suppress duplicate events, while unchanged replay still
  speaks. Teacher preview creates no student events or sessions. Logging errors
  do not prevent audio. See [activity rules](ActivityAndPlaybackRules.md).

The TypeScript controller guards cancellation and stale native events. The
Android module reserves requests synchronously, checks foreground state, performs
model work on one executor, and cancels synthesis at the runtime's next callback.
Cancellation immediately pauses and flushes any AudioTrack; work already inside
model initialization or a generation step may take time to return, but its output
is discarded. Audio and model data never cross the JavaScript bridge.

## Verification

```sh
npx tsc --noEmit
npx expo lint
node --test scripts/speech-playback.test.cjs scripts/activity-events.test.cjs
npm run tts:check
```

Controller tests use a fake native runtime and the real SQLite activity recorder
for repetition/Teacher cases. They do not verify Android audio output.

Development checks on December 7: TypeScript, Expo lint, Android JavaScript
bundle export and bundled-artifact verification passed. The full desktop suite
passed 160 tests before the slow-write regression was added; all 15 speech tests
and 13 activity tests pass. Expo Doctor passed 19 of 20 checks, reporting existing
dependency version mismatches; no dependency upgrade was applied.

The initial December 7 native compilation attempt stalled during NDK setup.
By December 9, a development build was installed on a physical Android device.
Its first reported speech failure was a native SIGABRT: sherpa-onnx JNI looked
up `invoke(float[]): Integer`, while the generated Kotlin lambda exposed a
different method signature. `SynthesisCallback` now implements the typed method
explicitly, and a consumer keep rule preserves it for release builds.

Module compilation and two JVM regression tests passed on December 9. Run the
native tests from `android/` with:

```powershell
.\gradlew.bat :teman-bicara-tts:testDebugUnitTest --configure-on-demand
```

These tests reflect the compiled callback method and check cancellation. They
do not run the ONNX model or play audio. Rebuild/install the Android app to test
this fix; Metro reload alone cannot update Kotlin code. Playback on the rebuilt
APK remains a manual verification step.

Manual checks after building Android:

1. With account/catalog data ready, disable connectivity and speak a sentence
   containing Indonesian words and repeated cards. Check the spoken order and
   pronunciation. Test a fresh installation without a device Indonesian voice.
2. Tap Speaker repeatedly during preparation and audio; hear one utterance.
   After completion, replay unchanged text and inspect history for one event.
3. Edit the strip while speaking; hear the accepted snapshot, then the new text
   on the next press. Clear and reconstruct it; a new completion may be logged.
4. Clear, navigate Home/back, background, log out and switch accounts during
   preparation and audio. Confirm immediate silence and no delayed/resumed audio.
5. Test Teacher preview, missing native module/voice, volume zero, audio focus
   loss, native initialization failure and a logging failure. Retain the strip
   after errors; retry explicitly with Speaker.

Device audio, real synthesis cancellation latency, release APK installation,
TalkBack and performance remain manual checks until recorded as tested.
