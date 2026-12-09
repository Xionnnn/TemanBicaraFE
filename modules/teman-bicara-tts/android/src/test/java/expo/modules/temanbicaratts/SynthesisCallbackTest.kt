package expo.modules.temanbicaratts

import org.junit.Assert.assertEquals
import org.junit.Test
import java.lang.reflect.Modifier
import java.util.concurrent.atomic.AtomicBoolean

class SynthesisCallbackTest {
  @Test
  fun exposesTheBoxedMethodRequiredBySherpaJni() {
    val callback = SynthesisCallback { true }
    val method = callback.javaClass.getDeclaredMethod("invoke", FloatArray::class.java)

    assertEquals(Integer::class.java, method.returnType)
    assertEquals(true, Modifier.isPublic(method.modifiers))
    assertEquals(1, method.invoke(callback, floatArrayOf(0.1f, 0.2f)))
  }

  @Test
  fun stopsGenerationWhenTheRequestIsCancelled() {
    val active = AtomicBoolean(true)
    val callback = SynthesisCallback { active.get() }

    assertEquals(1, callback(floatArrayOf()))
    active.set(false)
    assertEquals(0, callback(floatArrayOf(0.1f)))
  }
}
