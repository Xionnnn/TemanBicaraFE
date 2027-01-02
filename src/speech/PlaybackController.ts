import { isIndonesian } from './expoSpeechEngine';
import type { SpeechEngine, SpeechVoice } from './expoSpeechEngine';

export type PlaybackState = {
  status: 'loading' | 'ready' | 'starting' | 'speaking' | 'stopping' | 'error';
  voices: SpeechVoice[];
  selectedId: string | null;
  text: string;
  error: string;
};
type Dependencies = {
  engine: SpeechEngine;
  eligible(): boolean;
  readVoice(): Promise<string | null>;
  saveVoice(identifier: string): Promise<void>;
  automaticVoice?: boolean;
  silentWithoutVoice?: boolean;
  timeoutMs?: number;
};

export class PlaybackController {
  private state: PlaybackState = { status: 'loading', voices: [], selectedId: null, text: '', error: '' };
  private listeners = new Set<() => void>();
  private active = false;
  private refreshAfterStop = false;
  private generation = 0;
  private selectionRevision = 0;
  private startTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private deps: Dependencies) {}

  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  private publish(change: Partial<PlaybackState>) {
    this.state = { ...this.state, ...change };
    this.listeners.forEach(listener => listener());
  }
  private current(generation: number) {
    return this.active && this.deps.eligible() && this.generation === generation;
  }
  private clearTimer() { clearTimeout(this.startTimer); this.startTimer = undefined; }
  private within<T>(work: Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Speech engine timed out.')), this.deps.timeoutMs ?? 10000);
      work.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
    });
  }
  isBusy = () => ['loading', 'starting', 'speaking', 'stopping'].includes(this.state.status);

  setActive(active: boolean) {
    if (this.active === active) return;
    this.active = active;
    if (active && this.state.status === 'stopping') this.refreshAfterStop = true;
    else if (active) void this.refresh();
    else void this.cancel();
  }

  refresh = async () => {
    if (!this.active || !this.deps.eligible() || ['starting', 'speaking', 'stopping'].includes(this.state.status)) return;
    const generation = ++this.generation;
    this.publish({ status: 'loading', text: '', error: '' });
    try {
      const preference = this.deps.automaticVoice ? Promise.resolve(null) : this.within(this.deps.readVoice()).catch(() => null);
      const available = await this.within(this.deps.engine.voices());
      if (!this.current(generation)) return;
      const voices = available.filter(isIndonesian);
      const retainedId = this.deps.automaticVoice ? undefined : voices.find(voice => voice.identifier === this.state.selectedId)?.identifier;
      const selectedId = retainedId ?? voices[0]?.identifier ?? null;
      const selectionRevision = this.selectionRevision;
      this.publish({ status: 'ready', voices, selectedId, error: '' });
      void preference.then(saved => {
        if (!this.current(generation) || retainedId || this.selectionRevision !== selectionRevision) return;
        const preferredId = voices.find(voice => voice.identifier === saved)?.identifier;
        if (preferredId) this.publish({ selectedId: preferredId });
      });
    } catch {
      if (!this.current(generation)) return;
      if (this.deps.silentWithoutVoice) this.publish({ status: 'ready', voices: [], selectedId: null, error: '' });
      else this.publish({ status: 'error', voices: [], selectedId: null,
        error: 'Suara belum dapat disiapkan. Periksa pengaturan teks ke ucapan, lalu coba lagi.' });
    }
  };

  chooseVoice = (identifier: string) => {
    if (this.deps.automaticVoice || !this.active || !this.deps.eligible() || this.isBusy()
      || !this.state.voices.some(voice => voice.identifier === identifier)) return;
    ++this.selectionRevision;
    this.publish({ selectedId: identifier, error: '' });
    const generation = this.generation;
    void this.deps.saveVoice(identifier).catch(() => {
      if (this.current(generation) && this.state.selectedId === identifier)
        this.publish({ error: 'Pilihan suara belum tersimpan. Suara tetap dapat digunakan selama sesi ini.' });
    });
  };

  play = (text: string, accepted?: () => void): boolean => {
    if (!this.active || !this.deps.eligible() || this.isBusy() || !text.trim()) return false;
    if (!this.state.selectedId && !this.deps.silentWithoutVoice) return false;
    if (text.length > this.deps.engine.maxLength) {
      this.publish({ error: 'Kalimat terlalu panjang untuk dibacakan. Kurangi jumlah kartu, lalu coba lagi.' });
      return false;
    }
    const generation = ++this.generation;
    const voice = this.state.selectedId;
    this.publish({ status: 'starting', text, error: '' });
    void this.begin(generation, voice, text, accepted);
    return true;
  };

  private async begin(generation: number, voice: string | null, text: string, accepted?: () => void) {
    try {
      const voices = await this.within(this.deps.engine.voices()).catch((error): SpeechVoice[] => {
        if (this.deps.silentWithoutVoice && !voice) return [];
        throw error;
      });
      if (!this.current(generation)) return;
      const available = voices.filter(isIndonesian);
      const selected = this.deps.automaticVoice ? available[0]
        : available.find(candidate => candidate.identifier === voice) ?? available[0];
      const accept = () => {
        try { accepted?.(); }
        catch { this.publish({ error: 'Aktivitas belum tersimpan. Suara tetap dapat digunakan.' }); }
      };
      if (!selected && this.deps.silentWithoutVoice) {
        accept();
        if (!this.current(generation)) return;
        this.publish({ status: 'speaking', voices: [], selectedId: null });
        // Roughly how long the device voice takes at rate 0.5.
        this.startTimer = setTimeout(() => {
          if (!this.current(generation)) return;
          this.clearTimer();
          ++this.generation;
          this.publish({ status: 'ready', text: '', error: '' });
        }, Math.max(1500, text.length * 140));
        return;
      }
      if (!selected) {
        this.publish({ status: 'error', voices: [], selectedId: null, text: '',
          error: 'Suara Indonesia tidak tersedia. Periksa pengaturan teks ke ucapan, lalu muat ulang suara.' });
        return;
      }
      if (selected.identifier !== voice) this.publish({ voices: available, selectedId: selected.identifier });
      await this.within(this.deps.engine.stop());
      if (!this.current(generation)) return;
      const finish = (error = '') => {
        if (!this.current(generation)) return;
        this.clearTimer();
        ++this.generation;
        this.publish({ status: error ? 'error' : 'ready', text: '', error });
      };
      accept();
      if (!this.current(generation)) return;
      this.startTimer = setTimeout(() => {
        if (this.current(generation)) void this.cancel('Suara belum mulai. Periksa voice dan volume perangkat, lalu coba lagi.');
      }, this.deps.timeoutMs ?? 10000);
      this.deps.engine.speak(text, selected.identifier, {
        onStart: () => { if (this.current(generation)) { this.clearTimer(); this.publish({ status: 'speaking' }); } },
        onDone: () => finish(), onStopped: () => finish(),
        onError: () => { if (this.current(generation)) void this.cancel('Suara gagal diputar. Periksa voice Indonesia dan coba lagi.'); },
      });
    } catch {
      if (this.current(generation)) void this.cancel('Suara belum dapat diputar. Periksa pengaturan teks ke ucapan, lalu coba lagi.');
    }
  }

  cancel = async (error = '') => {
    const generation = ++this.generation;
    this.clearTimer();
    this.publish({ status: 'stopping', text: '' });
    try {
      await this.within(this.deps.engine.stop());
      if (this.generation === generation) this.publish({ status: error ? 'error' : 'ready', text: '', error });
    } catch {
      if (this.generation === generation) this.publish({ status: 'error', text: '',
        error: 'Suara belum dapat dihentikan. Coba lagi sebelum memutar kalimat berikutnya.' });
    }
    if (this.generation === generation && this.refreshAfterStop && this.active && this.deps.eligible()) {
      this.refreshAfterStop = false;
      void this.refresh();
    }
  };
}
