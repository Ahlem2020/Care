const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

// Access token lives in memory only (never localStorage, never a cookie);
// the refresh token is an httpOnly SameSite=Strict cookie set by the backend.
let accessToken = null;

export function getAccess()  { return accessToken; }
export function setAccess(a)  { accessToken = a || null; }
export function clearTokens() { accessToken = null; }

let refreshing = null;

export async function tryRefresh() {
  if (refreshing) return refreshing;
  refreshing = fetch(`${BASE}/api/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  })
    .then(async (r) => {
      if (!r.ok) throw new Error('refresh_failed');
      const j = await r.json();
      setAccess(j.access_token);
      return j.access_token;
    })
    .catch(() => null)
    .finally(() => { refreshing = null; });
  return refreshing;
}

async function fetchWithAuth(path, init = {}, retry = true) {
  const headers = new Headers(init.headers || {});
  const token = getAccess();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  if (res.status !== 401 || !retry) return res;
  const newToken = await tryRefresh();
  if (!newToken) {
    clearTokens();
    if (location.pathname !== '/login') location.href = '/login';
    return res;
  }
  headers.set('Authorization', `Bearer ${newToken}`);
  return fetch(`${BASE}${path}`, { ...init, headers });
}

async function request(path, { method = 'GET', body, isForm = false } = {}) {
  const init = { method };
  const headers = {};
  let payload = body;
  if (body && !isForm) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  if (payload !== undefined) init.body = payload;
  init.headers = headers;

  const res = await fetchWithAuth(`/api${path}`, init);
  if (!res.ok) {
    let detail = res.statusText;
    try { detail = (await res.json()).detail || detail; } catch (_e) { /* ignore */ }
    throw new Error(detail);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  agenda: () => request('/appointments'),
  available: id => request('/appointments/available/' + id),
  publish: starts => request('/appointments', {method: 'POST', body: {starts}}),
  book: (id, replace_id, doctor_id, start) => request('/appointments/' + id + '/book', {method:'POST', body:{replace_id, doctor_id, start}}),
  cancelAppointment: (id, expected) => request('/appointments/' + id + (expected ? '?expected=' + expected : ''), {method:'DELETE'}),
  directory: () => request('/contacts/directory'),
  contacts: () => request('/contacts'),
  contactHistory: (id, before) => request('/contacts/' + id + (before ? '?before=' + before : '')),
  contactRead: (id, through) => request('/contacts/' + id + '/read/' + through, { method: 'POST' }),
  contactSend: (id, kind, body = '') => request('/contacts/' + id, { method: 'POST', body: { kind, body } }),
  register: data => request('/auth/register', { method: 'POST', body: data }),
  modelStatus: () => request('/medgemma/status'),
  draftNotes: notes => request('/medgemma/draft', { method: 'POST', body: { notes } }),
  // auth
  login: (email, password) => {
    const form = new URLSearchParams();
    form.append('username', email);
    form.append('password', password);
    return fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    }).then(async (r) => {
      if (!r.ok) {
        let detail = 'Échec de connexion';
        try { detail = (await r.json()).detail || detail; } catch (_e) { /* ignore */ }
        throw new Error(detail);
      }
      return r.json();
    });
  },
  logout: () => request('/auth/logout', { method: 'POST' }),
  updateAvatar: portrait => request('/auth/me/avatar', { method: 'PATCH', body: portrait }),
  me: () => request('/auth/me'),

  // patients
  patients: () => request('/patients'),
  patient: (id) => request(`/patients/${id}`),
  createPatient: (data) => request('/patients', { method: 'POST', body: data }),
  clinical: (id) => request(`/patients/${id}/clinical`),
  addClinical: (id, data) => request(`/patients/${id}/clinical`, { method: 'POST', body: data }),
  history: (id) => request(`/patients/${id}/history`),
  addHistory: (id, data) => request(`/patients/${id}/history`, { method: 'POST', body: data }),
  finalizeDraft: (id, hid) => request(`/patients/${id}/history/${hid}/finalize`, { method: 'POST' }),
  documents: (id) => request(`/patients/${id}/documents`),
  uploadDocument: (id, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request(`/patients/${id}/documents`, { method: 'POST', body: fd, isForm: true });
  },
  documentDownloadUrl: (id) => `${BASE}/api/files/documents/${id}`,
  prescriptions: (id) => request(`/patients/${id}/prescriptions`),
  addPrescription: (id, data) => request(`/patients/${id}/prescriptions`, { method: 'POST', body: data }),

  // exams + AI
  examTypes: () => request('/exams/types'),
  examsForPatient: (id) => request(`/exams/patient/${id}`),
  createExam: (data) => request('/exams', { method: 'POST', body: data }),
  suggest: (examId) => request(`/exams/${examId}/suggest`),
  assign: (examId, doctorId) => request(`/exams/${examId}/assign`, { method: 'POST', body: { doctor_id: doctorId } }),
  myAssigned: () => request('/exams/assigned/me'),

  // doctors + templates
  doctors: () => request('/doctors'),
  templates: () => request('/doctors/me/templates'),
  createTemplate: (data) => request('/doctors/me/templates', { method: 'POST', body: data }),

  // admin
  stats: () => request('/admin/stats'),
  users: () => request('/admin/users'),
  createUser: (data) => request('/admin/users', { method: 'POST', body: data }),
  verifyUser: (id, data) => request(`/admin/users/${id}/verification`, { method: 'POST', body: data }),
  // medical documents
  medicalDocs: () => request('/medical-docs'),
  createMedicalDoc: (data) => request('/medical-docs', { method: 'POST', body: data }),
  updateMedicalDoc: (id, data) => request(`/medical-docs/${id}`, { method: 'PUT', body: data }),
  deleteMedicalDoc: (id) => request(`/medical-docs/${id}`, { method: 'DELETE' }),

  // drugs / medicine verification
  drugMeta: () => request('/drugs/meta'),
  drugSearch: ({ q, country = 'dz', limit = 12, offset = 0 }) => {
    const params = new URLSearchParams({ q, country, limit: String(limit), offset: String(offset) });
    return request(`/drugs/search?${params}`);
  },
  drugVerify: data => request('/drugs/verify', { method: 'POST', body: data }),
  drugReport: formData => request('/drugs/reports', { method: 'POST', body: formData, isForm: true }),

  // messages
  conversation: (otherId) => request(`/messages/with/${otherId}`),
  sendMessage: (data) => request('/messages', { method: 'POST', body: data }),
};

export function wsUrl() {
  const token = getAccess();
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const host = BASE ? BASE.replace(/^https?:\/\//, '') : location.host;
  return `${proto}://${host}/api/messages/ws?token=${token}`;
}
