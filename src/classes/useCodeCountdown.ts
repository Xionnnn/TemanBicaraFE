import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { remainingCodeSeconds } from './codeTiming';

export function useCodeCountdown(deadline: number) {
  const [seconds, setSeconds] = useState(() => remainingCodeSeconds(deadline, performance.now()));
  useEffect(() => {
    const tick = () => setSeconds(remainingCodeSeconds(deadline, performance.now()));
    tick();
    if (deadline <= 0) return;
    const timer = setInterval(tick, 1000);
    const listener = AppState.addEventListener('change', tick);
    return () => { clearInterval(timer); listener.remove(); };
  }, [deadline]);
  return seconds;
}
