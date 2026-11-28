const SESSION_TOKEN_STORAGE_KEY = 'aster_vault_session_token_enc';
const REMEMBER_ME_PREF_KEY = 'global_remember_me_pref';

export function getRememberMePref() {
  try {
    const raw = localStorage.getItem(REMEMBER_ME_PREF_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function setRememberMePref(enabled) {
  try {
    localStorage.setItem(REMEMBER_ME_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export function getStoredSessionToken() {
  try {
    return (
      localStorage.getItem(SESSION_TOKEN_STORAGE_KEY) ||
      sessionStorage.getItem(SESSION_TOKEN_STORAGE_KEY) ||
      ''
    );
  } catch {
    return '';
  }
}

export function setStoredSessionToken(token, rememberMe = true) {
  try {
    if (!token) {
      sessionStorage.removeItem(SESSION_TOKEN_STORAGE_KEY);
      localStorage.removeItem(SESSION_TOKEN_STORAGE_KEY);
      return;
    }
    sessionStorage.setItem(SESSION_TOKEN_STORAGE_KEY, token);
    // Always persist active session token in localStorage so page refresh keeps user signed in
    if (rememberMe !== false) {
      localStorage.setItem(SESSION_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.setItem(SESSION_TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function apiRequest(url, options = {}) {
  const token = getStoredSessionToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  return {
    ok: response.ok,
    status: response.status,
    data
  };
}

export function fetchAuthStatus() {
  return apiRequest('/api/auth/status', { method: 'GET' });
}

export function fetchNetworkDevices() {
  return apiRequest('/api/network/devices', { method: 'GET' });
}

export function fetchCaptchaChallenge() {
  return apiRequest('/api/auth/captcha', { method: 'GET' });
}

export function signUpAdmin({
  name,
  email,
  password,
  specialCode,
  captchaId,
  captchaAnswer,
  ownerApprovalPassword
}) {
  return apiRequest('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      name,
      email,
      password,
      specialCode,
      captchaId,
      captchaAnswer,
      ownerApprovalPassword
    })
  });
}

export function activateTeacherAccount({
  name,
  email,
  regNo,
  password,
  captchaId,
  captchaAnswer
}) {
  return apiRequest('/api/auth/activate-teacher', {
    method: 'POST',
    body: JSON.stringify({ name, email, regNo, password, captchaId, captchaAnswer })
  });
}

export function activateStudentAccount({
  name,
  email,
  regNo,
  password,
  assignedClass,
  captchaId,
  captchaAnswer
}) {
  return apiRequest('/api/auth/activate-student', {
    method: 'POST',
    body: JSON.stringify({ name, email, regNo, password, assignedClass, captchaId, captchaAnswer })
  });
}

export function signInUser({
  email,
  regNo,
  identifier,
  department,
  specialCode,
  password,
  role,
  rememberMe = false
}) {
  return apiRequest('/api/auth/signin', {
    method: 'POST',
    body: JSON.stringify({ email, regNo, identifier, department, specialCode, password, role, rememberMe })
  });
}

export function resetPasswordLocal({
  email,
  regNo,
  identifier,
  presentPassword,
  captchaId,
  captchaAnswer,
  newPassword,
  adminApprovalPassword = ''
}) {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({
      email,
      regNo,
      identifier,
      presentPassword,
      captchaId,
      captchaAnswer,
      newPassword,
      adminApprovalPassword
    })
  });
}

export function changeUserPassword({ currentPassword, newPassword }) {
  return apiRequest('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword })
  });
}

export function fetchAdminUsers() {
  return apiRequest('/api/admin/users', { method: 'GET' });
}

export function createTeacherAccount({ name, email, department, assignedClass, subject, password, specialCode }) {
  return apiRequest('/api/admin/users/create-teacher', {
    method: 'POST',
    body: JSON.stringify({ name, email, department, assignedClass, subject, password, specialCode })
  });
}

export function updateTeacherByAdmin({ userId, name, department, assignedClass, subject, specialCode }) {
  return apiRequest('/api/admin/users/update-teacher', {
    method: 'POST',
    body: JSON.stringify({ userId, name, department, assignedClass, subject, specialCode })
  });
}

export function createStudentAccount({ name, email, department, assignedClass, session, rollNo, password, regNo, documents }) {
  return apiRequest('/api/staff/create-student', {
    method: 'POST',
    body: JSON.stringify({ name, email, department, assignedClass, session, rollNo, password, regNo, documents })
  });
}

export function updateStudentClassAndSubjects({ nextClass, selectedSubjects }) {
  return apiRequest('/api/student/class-up', {
    method: 'POST',
    body: JSON.stringify({ nextClass, selectedSubjects })
  });
}

export function verifyTeacherSubjectCode({ codeOrAdminName }) {
  return apiRequest('/api/teacher/verify-subject-code', {
    method: 'POST',
    body: JSON.stringify({ codeOrAdminName })
  });
}

export function createAdminAccount({ name, email, password }) {
  return apiRequest('/api/admin/users/create-admin', {
    method: 'POST',
    body: JSON.stringify({ name, email, password })
  });
}

export function resetTeacherPasswordByAdmin({ userId }) {
  return apiRequest('/api/admin/users/reset-teacher-password', {
    method: 'POST',
    body: JSON.stringify({ userId })
  });
}

export function toggleManagedUserStatus({ userId }) {
  return apiRequest('/api/admin/users/toggle-status', {
    method: 'POST',
    body: JSON.stringify({ userId })
  });
}

export function deleteManagedUser({ userId }) {
  return apiRequest('/api/admin/users/delete', {
    method: 'POST',
    body: JSON.stringify({ userId })
  });
}

export function logoutUser() {
  return apiRequest('/api/auth/logout', {
    method: 'POST',
    body: JSON.stringify({})
  });
}

export function fetchEncryptedDefaults() {
  return apiRequest('/api/get-defaults', { method: 'GET' });
}

export function saveEncryptedDefaults(payload) {
  return apiRequest('/api/save-defaults', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function resetEncryptedDefaults() {
  return apiRequest('/api/reset-defaults', {
    method: 'POST',
    body: JSON.stringify({})
  });
}

export function fetchVaultStatus() {
  return apiRequest('/api/vault/status', { method: 'GET' });
}
