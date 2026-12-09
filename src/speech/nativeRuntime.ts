import { NativeModule, requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import type { SpeechRuntime } from './SpeechController';

type Status = { id: string; phase: 'synthesizing' | 'playing' };
type Result = { id: string; failed: boolean };
declare class TtsModule extends NativeModule<{ onStatus: (event: Status) => void; onResult: (event: Result) => void }> {
  speak(id: string, text: string): boolean;
  stop(id: string): void;
}

const native = Platform.OS === 'android' ? requireOptionalNativeModule<TtsModule>('TemanBicaraTts') : null;

export const nativeSpeechRuntime: SpeechRuntime = {
  async speak(id, text, onPhase) {
    if (!native) throw new Error(Platform.OS === 'android'
      ? 'Suara memerlukan build Android TemanBicara terbaru. Fitur ini belum tersedia di Expo Go.'
      : 'Suara offline saat ini tersedia di aplikasi Android TemanBicara.');
    const subscription = native.addListener('onStatus', event => { if (event.id === id) onPhase(event.phase); });
    let resultSubscription: { remove(): void } | undefined;
    try {
      await new Promise<void>((resolve, reject) => {
        resultSubscription = native.addListener('onResult', event => {
          if (event.id === id) {
            if (event.failed) reject(new Error('Native TTS failed.'));
            else resolve();
          }
        });
        if (!native.speak(id, text)) reject(new Error('Native TTS unavailable.'));
      });
    }
    catch {
      throw new Error('Suara belum dapat diputar. Periksa volume media, lalu tekan tombol speaker untuk mencoba lagi.');
    } finally { subscription.remove(); resultSubscription?.remove(); }
  },
  stop(id) { native?.stop(id); },
};
