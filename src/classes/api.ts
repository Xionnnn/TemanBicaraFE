import { ApiError, apiRequest } from '../auth/api';

export type ClassSummary = { id: number; className: string; studentCount: number; createdAt: string };
export type ClassStudent = { id: string; username: string; joinedAt: string };
export type ClassJoinCode = { classId: number; code: string; expiresAt: string; serverTime: string };
export type WordFrequency = { word: string; frequency: number };
export type StudentActivity = { id: string; username: string; joinedAt: string; messageCount: number;
  totalWords: number; ignoredMessageCount: number; words: WordFrequency[] };
export type ClassActivitySummary = { classId: number; className: string; metric: 'message_completed_card_occurrences';
  scope: 'current_membership'; asOf: string; students: StudentActivity[] };

export function normalizeClassCode(code: string) { return code.trim().toUpperCase(); }
export function isClassCode(code: string) { return /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/.test(code); }

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function isText(value: unknown): value is string { return typeof value === 'string' && value.trim().length > 0; }
function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
function isClass(value: unknown): value is ClassSummary {
  return isObject(value) && isId(value.id) && isText(value.className)
    && typeof value.studentCount === 'number' && Number.isSafeInteger(value.studentCount) && value.studentCount >= 0
    && isUtcTimestamp(value.createdAt);
}
function isStudent(value: unknown): value is ClassStudent {
  return isObject(value) && isText(value.id)
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.id)
    && value.id !== '00000000-0000-0000-0000-000000000000' && isText(value.username)
    && isText(value.joinedAt) && /Z$/.test(value.joinedAt) && Number.isFinite(Date.parse(value.joinedAt));
}
function isClasses(value: unknown): value is ClassSummary[] {
  return Array.isArray(value) && value.every(isClass) && new Set(value.map((item) => item.id)).size === value.length;
}
function isStudents(value: unknown): value is ClassStudent[] {
  return Array.isArray(value) && value.every(isStudent)
    && new Set(value.map((item) => item.id.toLowerCase())).size === value.length;
}
function isUtcTimestamp(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,7})?(?:Z|\+00:00)$/.test(value)
    && Number.isFinite(Date.parse(value));
}
function isJoinCode(value: unknown): value is ClassJoinCode {
  if (!isObject(value) || !isId(value.classId) || typeof value.code !== 'string' || !isClassCode(value.code)
    || !isUtcTimestamp(value.expiresAt) || !isUtcTimestamp(value.serverTime)) return false;
  const lifetime = Date.parse(value.expiresAt) - Date.parse(value.serverTime);
  return lifetime > 0 && lifetime <= 600000;
}
function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
function isActivityStudent(value: unknown): value is StudentActivity {
  if (!isObject(value) || typeof value.id !== 'string'
    || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.id)
    || value.id === '00000000-0000-0000-0000-000000000000' || !isText(value.username)
    || !isUtcTimestamp(value.joinedAt) || !isCount(value.messageCount) || !isCount(value.totalWords)
    || !isCount(value.ignoredMessageCount) || !Array.isArray(value.words)) return false;
  let total = 0;
  const names = new Set<string>();
  let previous: WordFrequency | undefined;
  for (const entry of value.words) {
    if (!isObject(entry) || !isText(entry.word) || !isCount(entry.frequency) || entry.frequency === 0
      || names.has(entry.word) || (previous && (previous.frequency < entry.frequency
        || (previous.frequency === entry.frequency && previous.word > entry.word)))) return false;
    total += entry.frequency;
    names.add(entry.word);
    previous = { word: entry.word, frequency: entry.frequency };
  }
  return Number.isSafeInteger(total) && total === value.totalWords && value.totalWords >= value.messageCount
    && (value.messageCount === 0) === (value.totalWords === 0);
}
function isActivitySummary(value: unknown): value is ClassActivitySummary {
  return isObject(value) && isId(value.classId) && isText(value.className)
    && value.metric === 'message_completed_card_occurrences' && value.scope === 'current_membership'
    && isUtcTimestamp(value.asOf) && Array.isArray(value.students) && value.students.every(isActivityStudent)
    && new Set(value.students.map(student => student.id.toLowerCase())).size === value.students.length;
}
function classPath(id: number) {
  if (!isId(id)) throw new ApiError(400, { code: 'invalid_input', message: 'Kelas tidak valid. Perbarui daftar kelas.' });
  return `/classes/${id}`;
}
function isEmpty(value: unknown): value is void { return value === undefined; }

export const classesApi = {
  list: (credential: string, signal?: AbortSignal) =>
    apiRequest('/me/classes', isClasses, undefined, credential, 'GET', signal),
  create: (credential: string, className: string, signal?: AbortSignal) =>
    apiRequest('/classes', isClass, { className: className.trim() }, credential, 'POST', signal),
  deleteClass: (credential: string, classId: number, signal?: AbortSignal) =>
    apiRequest(classPath(classId), isEmpty, undefined, credential, 'DELETE', signal),
  students: (credential: string, classId: number, signal?: AbortSignal) =>
    apiRequest(`${classPath(classId)}/students`, isStudents, undefined, credential, 'GET', signal),
  removeStudent: (credential: string, classId: number, studentId: string, signal?: AbortSignal) => {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(studentId)
      || studentId === '00000000-0000-0000-0000-000000000000')
      throw new ApiError(400, { code: 'invalid_input', message: 'Siswa tidak valid. Perbarui daftar siswa.' });
    return apiRequest(`${classPath(classId)}/students/${studentId}`, isEmpty, undefined, credential, 'DELETE', signal);
  },
  leave: (credential: string, classId: number, signal?: AbortSignal) =>
    apiRequest(`/me${classPath(classId)}`, isEmpty, undefined, credential, 'DELETE', signal),
  joinCode: (credential: string, classId: number, regenerate = false, signal?: AbortSignal) =>
    apiRequest(`${classPath(classId)}/join-code`, (value): value is ClassJoinCode =>
      isJoinCode(value) && value.classId === classId, { regenerate }, credential, 'POST', signal),
  join: (credential: string, code: string, signal?: AbortSignal) => {
    const normalized = normalizeClassCode(code);
    if (code.length > 64 || !isClassCode(normalized))
      throw new ApiError(400, { code: 'invalid_input', message: 'Masukkan kode kelas 8 karakter yang diberikan guru.' });
    return apiRequest('/me/classes/join', isClass, { code: normalized }, credential, 'POST', signal);
  },
  activitySummary: (credential: string, classId: number, signal?: AbortSignal) =>
    apiRequest(`${classPath(classId)}/activity-summary`, (value): value is ClassActivitySummary =>
      isActivitySummary(value) && value.classId === classId, undefined, credential, 'GET', signal),
};
