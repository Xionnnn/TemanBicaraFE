import { ApiError, apiRequest } from '../auth/api';

export type ClassSummary = { id: number; className: string; studentCount: number };
export type ClassStudent = { id: string; username: string; joinedAt: string };

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function isText(value: unknown): value is string { return typeof value === 'string' && value.trim().length > 0; }
function isId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}
function isClass(value: unknown): value is ClassSummary {
  return isObject(value) && isId(value.id) && isText(value.className)
    && typeof value.studentCount === 'number' && Number.isSafeInteger(value.studentCount) && value.studentCount >= 0;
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
};
