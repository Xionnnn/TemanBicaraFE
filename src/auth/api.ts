import type { Account, StoredSession } from './session';

export type Verification = { verificationTicket: string; email: string; resendAfter: number; notice?: string };
export type PasswordRecovery = { recoveryTicket: string; email: string; resendAfter: number };
export type PasswordResetGrant = { resetToken: string; expiresAt: number };
type ResetResponse = { resetToken: string; expiresIn: number };
type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function isText(value: unknown): value is string { return typeof value === 'string' && value.trim().length > 0; }
function isSeconds(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
function isAccount(value: unknown): value is Account {
  return isObject(value) && isText(value.id) &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.id) &&
    isText(value.username) && (value.role === 'Teacher' || value.role === 'Student');
}
function isSession(value: unknown): value is StoredSession {
  return isObject(value) && isText(value.credential) && isAccount(value.account);
}
function isVerification(value: unknown): value is Verification {
  return isObject(value) && isText(value.verificationTicket) && isText(value.email) && isSeconds(value.resendAfter);
}
function isRecovery(value: unknown): value is PasswordRecovery {
  return isObject(value) && isText(value.recoveryTicket) && isText(value.email) && isSeconds(value.resendAfter);
}
function isReset(value: unknown): value is ResetResponse {
  return isObject(value) && isText(value.resetToken) && isSeconds(value.expiresIn) && value.expiresIn > 0;
}
function isEmpty(value: unknown): value is void { return value === undefined; }

export class ApiError extends Error {
  status: number;
  code: string;
  verification?: Verification;
  recovery?: PasswordRecovery;
  resendAfter?: number;
  errors: Record<string, string[]>;

  constructor(status: number, value: unknown = {}, retryAfter?: number) {
    const body = isObject(value) ? value : {};
    const errors: Record<string, string[]> = {};
    if (isObject(body.errors)) {
      for (const [field, messages] of Object.entries(body.errors)) {
        if (Array.isArray(messages)) {
          const valid = messages.filter(isText);
          if (valid.length) errors[field] = valid;
        }
      }
    }
    const fallback = status === 401 ? 'Sesi online tidak berlaku. Silakan masuk kembali.' :
      status === 403 ? 'Akun ini tidak memiliki akses untuk tindakan tersebut.' :
      status === 429 ? 'Terlalu banyak percobaan. Tunggu sebelum mencoba kembali.' :
        'Layanan belum tersedia. Coba lagi nanti.';
    const message = isText(body.message) ? body.message : fallback;
    super([message, ...new Set(Object.values(errors).flat())].join('\n'));
    this.name = 'ApiError';
    this.status = status;
    this.code = isText(body.code) ? body.code : status === 401 ? 'unauthorized' :
      status === 429 ? 'rate_limited' : 'service_unavailable';
    this.errors = errors;
    this.resendAfter = isSeconds(body.resendAfter) ? body.resendAfter : retryAfter;
    const challenge = { ...body, resendAfter: this.resendAfter ?? 0 };
    if (isVerification(challenge)) this.verification = {
      verificationTicket: challenge.verificationTicket, email: challenge.email, resendAfter: challenge.resendAfter,
    };
    if (isRecovery(challenge)) this.recovery = {
      recoveryTicket: challenge.recoveryTicket, email: challenge.email, resendAfter: challenge.resendAfter,
    };
  }
}

function retrySeconds(value: string | null): number | undefined {
  if (!value) return undefined;
  if (/^\d+$/.test(value.trim())) {
    const seconds = Number(value);
    return isSeconds(seconds) ? seconds : undefined;
  }
  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

function apiBaseUrl() {
  const raw = process.env.EXPO_PUBLIC_API_URL?.trim();
  try {
    if (!raw) throw new Error();
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
      throw new Error();
    return url.toString().replace(/\/+$/, '');
  } catch {
    throw new ApiError(503, { code: 'invalid_configuration', message: 'Layanan belum dikonfigurasi. Hubungi pengelola aplikasi.' });
  }
}

export async function apiRequest<T>(path: string, validate: (value: unknown) => value is T,
  body?: unknown, credential?: string, method = 'POST', signal?: AbortSignal): Promise<T> {
  const url = `${apiBaseUrl()}${path}`;
  const abort = new AbortController();
  const cancel = () => abort.abort();
  signal?.addEventListener('abort', cancel);
  if (signal?.aborted) cancel();
  const timeout = setTimeout(() => abort.abort(), 15000);
  try {
    if (signal?.aborted) throw new Error('Request canceled.');
    const response = await fetch(url, {
      method, signal: abort.signal,
      headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(credential ? { Authorization: `Bearer ${credential}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    let result: unknown;
    let parsed = true;
    try { if (text) result = JSON.parse(text); }
    catch { parsed = false; }
    if (!response.ok) throw new ApiError(response.status, result, retrySeconds(response.headers.get('Retry-After')));
    if (!parsed || (response.status !== 204 && !text) || !validate(result))
      throw new ApiError(503, { code: 'invalid_response', message: 'Respons layanan tidak sesuai. Coba lagi nanti.' });
    return result;
  } catch (error) {
    if (signal?.aborted) throw new ApiError(499, { code: 'request_cancelled', message: 'Permintaan dibatalkan.' });
    if (error instanceof ApiError) throw error;
    throw new ApiError(503, { code: abort.signal.aborted ? 'request_timeout' : 'network_error',
      message: abort.signal.aborted ? 'Layanan terlalu lama merespons. Coba lagi.' :
        'Tidak dapat terhubung ke layanan. Periksa koneksi dan coba lagi.' });
  } finally { clearTimeout(timeout); signal?.removeEventListener('abort', cancel); }
}

function request<T>(path: string, validate: (value: unknown) => value is T,
  body?: unknown, credential?: string, method = 'POST') {
  return apiRequest(`/auth/${path}`, validate, body, credential, method);
}

export const authApi = {
  register: (data: { username: string; password: string; confirmPassword: string; email: string; role: Account['role'] }) =>
    request('register', isVerification, data),
  verify: (verificationTicket: string, code: string) => request('verify-email', isEmpty, { verificationTicket, code }),
  resend: (verificationTicket: string) => request('resend-verification', isVerification, { verificationTicket }),
  login: (username: string, password: string) => request('login', isSession, { username, password }),
  me: (credential: string) => request('me', isAccount, undefined, credential, 'GET'),
  revoke: (credential: string) => request('logout', isEmpty, undefined, credential),
  forgotPassword: (email: string) => request('forgot-password', isRecovery, { email }),
  verifyPasswordReset: (recoveryTicket: string, code: string) =>
    request('verify-password-reset', isReset, { recoveryTicket, code }),
  resetPassword: (resetToken: string, password: string, confirmPassword: string) =>
    request('reset-password', isEmpty, { resetToken, password, confirmPassword }),
};
