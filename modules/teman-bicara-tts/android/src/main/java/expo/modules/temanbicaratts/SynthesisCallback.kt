package expo.modules.temanbicaratts

// sherpa-onnx looks up invoke(float[]): Integer directly through JNI.
internal class SynthesisCallback(private val shouldContinue: () -> Boolean) : (FloatArray) -> Int {
  override fun invoke(samples: FloatArray): Int = if (shouldContinue()) 1 else 0
}
