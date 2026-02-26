// FILE: frontend/js/api.js

// ── API base dinámica (funciona en localhost Y en producción) ──
const API_BASE = window.location.origin + '/api';

// ─────────────────────────────────────────
//  TOKEN FINAL (JWT completo → localStorage)
// ─────────────────────────────────────────
function getToken()      { return localStorage.getItem('ifis_token'); }
function setToken(t)     { localStorage.setItem('ifis_token', t); }
function removeToken()   {
  localStorage.removeItem('ifis_token');
  localStorage.removeItem('ifis_user');
}
function setUser(u)      { localStorage.setItem('ifis_user', JSON.stringify(u)); }
function getUser()       {
  try { return JSON.parse(localStorage.getItem('ifis_user')); } catch { return null; }
}

// ─────────────────────────────────────────
//  TEMP TOKEN (solo durante flujo OTP → sessionStorage)
//  sessionStorage se borra al cerrar la pestaña
// ─────────────────────────────────────────
function getTempToken()    { return sessionStorage.getItem('ifis_temp_token'); }
function setTempToken(t)   { sessionStorage.setItem('ifis_temp_token', t); }
function removeTempToken() { sessionStorage.removeItem('ifis_temp_token'); }

// ─────────────────────────────────────────
//  FETCH HELPER GENÉRICO
// ─────────────────────────────────────────
async function apiFetch(endpoint, options = {}) {
  const token   = getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  // Permite pasar headers extra (ej: tempToken en verify)
  Object.assign(headers, options.headers || {});

  const res  = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err    = new Error(data.message || 'Request failed');
    err.details  = data.details;
    err.status   = res.status;
    throw err;
  }
  return data;
}

// ─────────────────────────────────────────
//  AUTH
// ─────────────────────────────────────────
const auth = {
  register: (body) =>
    apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  // Paso 1: email + password → devuelve { tempToken, twoFARequired, email }
  login: (body) =>
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  // Paso 2: OTP → pasa tempToken manualmente en el header
  verifyOTP: (otp, tempToken) =>
    apiFetch('/auth/verify-otp', {
      method:  'POST',
      body:    JSON.stringify({ otp }),
      headers: { Authorization: `Bearer ${tempToken}` },
    }),

  // Reenviar OTP → también pasa tempToken manualmente
  resendOTP: (tempToken) =>
    apiFetch('/auth/resend-otp', {
      method:  'POST',
      body:    JSON.stringify({}),
      headers: { Authorization: `Bearer ${tempToken}` },
    }),
};

// ─────────────────────────────────────────
//  EQUIPMENT
// ─────────────────────────────────────────
const equipment = {
  list:   ()      => apiFetch('/equipment'),
  get:    (id)    => apiFetch(`/equipment/${id}`),
  create: (body)  => apiFetch('/equipment',     { method: 'POST',   body: JSON.stringify(body) }),
  update: (id, b) => apiFetch(`/equipment/${id}`,{ method: 'PUT',   body: JSON.stringify(b) }),
  remove: (id)    => apiFetch(`/equipment/${id}`,{ method: 'DELETE' }),
};

// ─────────────────────────────────────────
//  MAINTENANCE
// ─────────────────────────────────────────
const maintenance = {
  list:   (eqId)  => apiFetch('/maintenance' + (eqId ? `?equipment_id=${eqId}` : '')),
  get:    (id)    => apiFetch(`/maintenance/${id}`),
  create: (body)  => apiFetch('/maintenance',     { method: 'POST',   body: JSON.stringify(body) }),
  update: (id, b) => apiFetch(`/maintenance/${id}`,{ method: 'PUT',   body: JSON.stringify(b) }),
  remove: (id)    => apiFetch(`/maintenance/${id}`,{ method: 'DELETE' }),
};
