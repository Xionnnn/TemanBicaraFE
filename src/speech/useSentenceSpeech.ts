import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { useAuth } from '../auth/AuthProvider';
import { SpeechController } from './SpeechController';
import { nativeSpeechRuntime } from './nativeRuntime';

export function useSentenceSpeech(accountId: string) {
  const { controller: auth } = useAuth();
  const speech = useMemo(() => new SpeechController(nativeSpeechRuntime, randomUUID), []);
  const state = useSyncExternalStore(speech.subscribe, speech.getSnapshot, speech.getSnapshot);
  useFocusEffect(useCallback(() => {
    const refresh = () => {
      const session = auth.getSnapshot();
      speech.setEnabled(AppState.currentState === 'active' && session.phase === 'signedIn' && session.account?.id === accountId);
    };
    const accountSubscription = auth.subscribe(refresh);
    const appSubscription = AppState.addEventListener('change', refresh);
    refresh();
    return () => {
      accountSubscription(); appSubscription.remove(); speech.setEnabled(false);
    };
  }, [accountId, auth, speech]));
  return { speech, state, busy: state.phase === 'preparing' || state.phase === 'synthesizing' || state.phase === 'playing' };
}
