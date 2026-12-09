import type * as Speech from 'expo-speech';

export type SpeechVoice = Pick<Speech.Voice, 'identifier' | 'name' | 'language'>;
export type SpeechCallbacks = {
  onStart(): void;
  onDone(): void;
  onStopped(): void;
  onError(error: Error): void;
};
export type SpeechEngine = {
  maxLength: number;
  voices(): Promise<SpeechVoice[]>;
  speak(text: string, voice: string, callbacks: SpeechCallbacks): void;
  stop(): Promise<void>;
};

export function isIndonesian(voice: SpeechVoice) {
  return /^(id|in|ind)(?:[-_]|$)/i.test(voice.language);
}

export function createExpoSpeechEngine(api: Pick<typeof Speech,
  'maxSpeechInputLength' | 'getAvailableVoicesAsync' | 'speak' | 'stop'>): SpeechEngine {
  let stopping = Promise.resolve();
  return {
    maxLength: api.maxSpeechInputLength,
    voices: async () => { await stopping; return api.getAvailableVoicesAsync(); },
    speak: (text, voice, callbacks) => api.speak(text, {
      language: 'id', voice, rate: 0.5, pitch: 1, ...callbacks,
    }),
    stop: () => {
      const result = stopping.catch(() => undefined).then(() => api.stop());
      stopping = result;
      return result;
    },
  };
}
