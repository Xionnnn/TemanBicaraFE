import type { HistoryItem } from '../activity/historyStore';

export type SpeechPhase = 'idle' | 'preparing' | 'synthesizing' | 'playing' | 'error';
export type SpeechState = { phase: SpeechPhase; text: string; error: string };
export type SpeechRuntime = {
  speak(id: string, text: string, onPhase: (phase: 'synthesizing' | 'playing') => void): Promise<void>;
  stop(id: string): void;
};

export class SpeechController {
  private state: SpeechState = { phase: 'idle', text: '', error: '' };
  private listeners = new Set<() => void>();
  private request: string | null = null;
  private enabled = false;

  constructor(private runtime: SpeechRuntime, private uuid: () => string) {}

  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  private publish(state: SpeechState) {
    this.state = state;
    this.listeners.forEach(listener => listener());
  }
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }
  speak(items: readonly HistoryItem[], onAccepted: (snapshot: readonly HistoryItem[]) => unknown): boolean {
    if (!this.enabled || this.request || !items.length || items.some(item => !item.label.trim())) return false;
    const snapshot = items.map(item => ({ ...item, image: item.image ? { ...item.image } : undefined }));
    const text = snapshot.map(item => item.label).join(' ');
    const id = this.uuid();
    this.request = id;
    this.publish({ phase: 'preparing', text, error: '' });
    // Activity persistence must not delay or prevent communication audio.
    try { void Promise.resolve(onAccepted(snapshot)).catch(() => undefined); } catch { /* The recorder reports its own errors. */ }
    void this.play(id, text);
    return true;
  }
  private async play(id: string, text: string) {
    try {
      if (this.request !== id) return;
      await this.runtime.speak(id, text, phase => {
        if (this.request === id) this.publish({ phase, text, error: '' });
      });
      if (this.request === id) {
        this.request = null;
        this.publish({ phase: 'idle', text: '', error: '' });
      }
    } catch (error) {
      if (this.request !== id) return;
      this.request = null;
      this.publish({ phase: 'error', text: '', error: error instanceof Error ? error.message : 'Suara belum dapat diputar. Tekan tombol speaker untuk mencoba lagi.' });
    }
  }
  stop = () => {
    const id = this.request;
    this.request = null;
    try { if (id) this.runtime.stop(id); } catch { /* A destroyed native bridge must not block clearing or navigation. */ }
    this.publish({ phase: 'idle', text: '', error: '' });
  };
}
