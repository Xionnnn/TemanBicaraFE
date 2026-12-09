package expo.modules.temanbicaratts

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioTrack
import android.os.Handler
import android.os.Build
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import com.k2fsa.sherpa.onnx.GenerationConfig
import com.k2fsa.sherpa.onnx.OfflineTts
import com.k2fsa.sherpa.onnx.OfflineTtsConfig
import com.k2fsa.sherpa.onnx.OfflineTtsModelConfig
import com.k2fsa.sherpa.onnx.OfflineTtsSupertonicModelConfig
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicReference

class TemanBicaraTtsModule : Module() {
  private class Request(val id: String) {
    @Volatile var cancelled = false
    var track: AudioTrack? = null
    var focus: AudioFocusRequest? = null
    var legacyFocus: AudioManager.OnAudioFocusChangeListener? = null
  }

  private val worker = Executors.newSingleThreadExecutor()
  private val active = AtomicReference<Request?>(null)
  @Volatile private var foreground = true
  @Volatile private var destroyed = false
  private var engine: OfflineTts? = null
  private val attributes = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_MEDIA)
    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
    .build()

  override fun definition() = ModuleDefinition {
    Name("TemanBicaraTts")
    Events("onStatus", "onResult")

    // Reserve synchronously so a following stop cannot overtake a queued bridge call.
    Function("speak") { id: String, text: String ->
      val request = Request(id)
      if (destroyed || !foreground || text.isBlank() || !active.compareAndSet(null, request)) {
        false
      } else {
        try { worker.execute { speak(request, text) }; true }
        catch (error: Exception) {
          active.compareAndSet(request, null)
          false
        }
      }
    }
    Function("stop") { id: String ->
      active.get()?.takeIf { it.id == id }?.let { cancel(it) }
    }
    OnActivityEntersBackground {
      foreground = false
      active.get()?.let { cancel(it) }
      if (!destroyed) worker.execute { releaseEngine() }
    }
    OnActivityEntersForeground { foreground = true }
    OnDestroy {
      destroyed = true
      active.get()?.let { cancel(it) }
      worker.execute { releaseEngine() }
      worker.shutdown()
    }
  }

  private fun cancel(request: Request) {
    synchronized(request) {
      request.cancelled = true
      request.track?.let { track ->
        runCatching { track.pause(); track.flush() }
      }
    }
    active.compareAndSet(request, null)
  }

  private fun current(request: Request) = !request.cancelled && !destroyed && foreground && active.get() === request

  private fun loadEngine(context: Context): OfflineTts {
    engine?.let { return it }
    val root = "teman-bicara-tts"
    for (name in listOf("duration_predictor.int8.onnx", "text_encoder.int8.onnx", "vector_estimator.int8.onnx",
      "vocoder.int8.onnx", "tts.json", "unicode_indexer.bin", "voice.bin")) {
      context.assets.open("$root/$name").use { require(it.read() >= 0) { "Missing bundled model: $name" } }
    }
    return OfflineTts(assetManager = context.assets, config = OfflineTtsConfig(
      model = OfflineTtsModelConfig(
        supertonic = OfflineTtsSupertonicModelConfig(
          durationPredictor = "$root/duration_predictor.int8.onnx",
          textEncoder = "$root/text_encoder.int8.onnx",
          vectorEstimator = "$root/vector_estimator.int8.onnx",
          vocoder = "$root/vocoder.int8.onnx",
          ttsJson = "$root/tts.json",
          unicodeIndexer = "$root/unicode_indexer.bin",
          voiceStyle = "$root/voice.bin",
        ), numThreads = 2, provider = "cpu", debug = false,
      ),
    )).also { engine = it }
  }

  private fun speak(request: Request, text: String) {
    var manager: AudioManager? = null
    var failed = false
    try {
      if (!current(request)) return
      val context = requireNotNull(appContext.reactContext) { "Android context unavailable." }
      val tts = loadEngine(context)
      if (!current(request)) return
      sendEvent("onStatus", mapOf("id" to request.id, "phase" to "synthesizing"))
      val audio = tts.generateWithConfigAndCallback(text,
        GenerationConfig(sid = 0, speed = 1.0f, numSteps = 8, extra = mapOf("lang" to "id")),
        callback = SynthesisCallback { current(request) },
      )
      if (!current(request)) return
      require(audio.samples.isNotEmpty() && audio.sampleRate > 0) { "The model generated no audio." }
      val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      manager = audioManager
      val focusListener = AudioManager.OnAudioFocusChangeListener { change -> if (change < 0) cancel(request) }
      synchronized(request) {
        if (!current(request)) return
        val granted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          val focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(attributes)
            .setOnAudioFocusChangeListener(focusListener, Handler(Looper.getMainLooper()))
            .build()
          request.focus = focus
          audioManager.requestAudioFocus(focus)
        } else {
          request.legacyFocus = focusListener
          @Suppress("DEPRECATION")
          audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
        }
        check(granted == AudioManager.AUDIOFOCUS_REQUEST_GRANTED) { "Audio focus unavailable." }
      }
      val bufferBytes = AudioTrack.getMinBufferSize(audio.sampleRate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_FLOAT)
      check(bufferBytes > 0) { "Unsupported audio format." }
      val track = AudioTrack.Builder()
        .setAudioAttributes(attributes)
        .setAudioFormat(AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_FLOAT)
          .setSampleRate(audio.sampleRate).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
        .setBufferSizeInBytes(maxOf(bufferBytes, 4096))
        .setTransferMode(AudioTrack.MODE_STREAM)
        .build()
      synchronized(request) {
        request.track = track
        if (!current(request)) return
        check(track.state == AudioTrack.STATE_INITIALIZED) { "Audio output unavailable." }
        track.play()
      }
      sendEvent("onStatus", mapOf("id" to request.id, "phase" to "playing"))
      var offset = 0
      val deadline = SystemClock.elapsedRealtime() + audio.samples.size * 1000L / audio.sampleRate + 15000L
      while (offset < audio.samples.size && current(request)) {
        check(SystemClock.elapsedRealtime() < deadline) { "Audio output stalled." }
        val written = track.write(audio.samples, offset, minOf(2048, audio.samples.size - offset), AudioTrack.WRITE_NON_BLOCKING)
        check(written >= 0) { "Audio output failed: $written" }
        offset += written
        if (written == 0) Thread.sleep(10)
      }
      // A successful write only queues samples; wait until the device consumes them.
      while (current(request) && (track.playbackHeadPosition.toLong() and 0xffffffffL) < offset.toLong()) {
        check(SystemClock.elapsedRealtime() < deadline) { "Audio output stalled." }
        Thread.sleep(10)
      }
    } catch (error: Throwable) {
      if (current(request)) {
        failed = true
        Log.e("TemanBicaraTts", "Bundled speech failed.", error)
      }
    } finally {
      synchronized(request) {
        request.track?.let { track -> runCatching { track.pause(); track.flush(); track.release() } }
        request.track = null
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          request.focus?.let { runCatching { manager?.abandonAudioFocusRequest(it) } }
        } else {
          request.legacyFocus?.let { listener ->
            @Suppress("DEPRECATION")
            runCatching { manager?.abandonAudioFocus(listener) }
          }
        }
      }
      active.compareAndSet(request, null)
      if (!destroyed) sendEvent("onResult", mapOf("id" to request.id, "failed" to failed))
    }
  }

  private fun releaseEngine() {
    engine?.release()
    engine = null
  }
}
