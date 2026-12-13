const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const ACCESS_KEY = 'cl_token';
const REFRESH_KEY = 'cl_refresh';

export function getAccess()  { return localStorage.getItem(ACCESS_KEY); }
export function getRefresh() { return localStorage.getItem(REFRESH_KEY); }
export function setTokens(a, r) {
  if (a) localStorage.setItem(ACCESS_KEY, a); else localStorage.removeItem(ACCESS_KEY);
  if (r) localStorage.setItem(REFRESH_KEY, r); else localStorage.removeItem(REFRESH_KEY);
}
export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

let refreshing = null;

async function tryRefresh() {
  if (refreshing) return refreshing;
  const rt = getRefresh();
  if (!rt) return null;
  refreshing = fetch(`${BASE}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: rt }),
  })
    .then(async (r) => {
      if (!r.ok) throw new Error('refresh_failed');
      const j = await r.json();
      setTokens(j.access_token, j.refresh_token);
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
  subscriptions: () => request('/admin/subscriptions'),
  insurance: () => request('/admin/insurance'),
  insuranceDocs: (cid) => request(`/admin/insurance/${cid}/documents`),
  wallet: () => request('/admin/wallet'),

  // subscriptions (doctor)
  plans: () => request('/subscriptions/plans'),
  mySubscription: () => request('/subscriptions/me'),
  myPayments: () => request('/subscriptions/payments/me'),
  initiatePayment: (data) => request('/subscriptions/initiate-payment', { method: 'POST', body: data }),
  cancelSubscription: () => request('/subscriptions/cancel', { method: 'POST' }),

  // medical documents
  medicalDocs: () => request('/medical-docs'),
  createMedicalDoc: (data) => request('/medical-docs', { method: 'POST', body: data }),
  updateMedicalDoc: (id, data) => request(`/medical-docs/${id}`, { method: 'PUT', body: data }),
  deleteMedicalDoc: (id) => request(`/medical-docs/${id}`, { method: 'DELETE' }),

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
