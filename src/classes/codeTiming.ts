import type { ClassJoinCode } from './api';

export function classCodeDeadline(code: ClassJoinCode, startedAt: number, receivedAt: number) {
  const serverRemaining = Date.parse(code.expiresAt) - Date.parse(code.serverTime);
  // Subtract the whole round trip so network delay cannot extend the displayed lifetime.
  return receivedAt + Math.max(0, serverRemaining - Math.max(0, receivedAt - startedAt));
}

export function remainingCodeSeconds(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function formatCodeTime(seconds: number) {
  return `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
}
