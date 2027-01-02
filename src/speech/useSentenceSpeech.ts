import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Speech from 'expo-speech';
import { useAuth } from '../auth/AuthProvider';
import { withDatabase } from '../database/workQueue';
import { createExpoSpeechEngine } from './expoSpeechEngine';
import { PlaybackController } from './PlaybackController';
import { readVoicePreference, saveVoicePreference } from './voicePreference';
import { SHOW_MISSING_VOICE_NOTICE, SHOW_SPEECH_SETTINGS } from './config';

const engine = createExpoSpeechEngine(Speech);

export function useSentenceSpeech(accountId: string) {
  const { controller } = useAuth();
  const focused = useRef(false);
  const playback = useMemo(() => new PlaybackController({ engine, automaticVoice: !SHOW_SPEECH_SETTINGS,
    silentWithoutVoice: !SHOW_MISSING_VOICE_NOTICE && !SHOW_SPEECH_SETTINGS,
    eligible: () => AppState.currentState === 'active'
      && controller.getSnapshot().phase === 'signedIn' && controller.getSnapshot().account?.id === accountId,
    readVoice: () => controller.withAccount(accountId, storage => withDatabase(storage.database,
      () => readVoicePreference(storage.database))),
    saveVoice: identifier => controller.withAccount(accountId, storage => withDatabase(storage.database,
      () => saveVoicePreference(storage.database, identifier))),
  }), [accountId, controller]);
  const updateActive = useCallback(() => playback.setActive(focused.current && AppState.currentState === 'active'
    && controller.getSnapshot().phase === 'signedIn' && controller.getSnapshot().account?.id === accountId),
  [playback, accountId, controller]);
  useFocusEffect(useCallback(() => {
    focused.current = true; updateActive();
    return () => { focused.current = false; updateActive(); };
  }, [updateActive]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', updateActive);
    const unsubscribe = controller.subscribe(updateActive);
    return () => { subscription.remove(); unsubscribe(); playback.setActive(false); };
  }, [controller, playback, updateActive]);
  const state = useSyncExternalStore(playback.subscribe, playback.getSnapshot, playback.getSnapshot);
  return { state, busy: playback.isBusy(), play: playback.play, stop: playback.cancel,
    refresh: playback.refresh, chooseVoice: playback.chooseVoice };
}
