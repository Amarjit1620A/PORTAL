import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { EncryptedVault } from './vaultCrypto.js';
import { CaptchaManager } from './captchaEngine.js';

export const OWNER_EMAIL = 'gamingmahakal9832@gmail.com';

const SESSION_COOKIE = 'aster_vault_session';
const SESSION_TTL_SHORT_MS = 24 * 60 * 60 * 1000; // 24 hours
const SESSION_TTL_REMEMBER_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_BODY_BYTES = 20 * 1024 * 1024; // 20 MB
// Temporary 10-minute grace window allowing Admin login with Email + Password only
const ADMIN_REGNO_GRACE_UNTIL_MS = 1795808790000;

const TEACHER_WRITABLE_PORTAL_KEYS = new Set([
  'students',
  'attendanceByDate',
  'timetables',
  'teacherUser',
  'teacherRequests',
  'studentSubmissions',
  'studentMarksheets',
  'studentPermissions',
  'activityLogs',
  'theme',
  'activeNav',
  'primaryColor',
  'savedAt'
]);

const STUDENT_WRITABLE_PORTAL_KEYS = new Set([
  'studentSubmissions',
  'activityLogs',
  'theme',
  'activeNav',
  'primaryColor',
  'savedAt'
]);

export function isLoopbackRequest(req) {
  const addr = String(req?.socket?.remoteAddress || '');
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

export function evaluatePasswordResetAccess({
  isHostDevice,
  targetUser,
  activeAdmins,
  adminApprovalPassword,
  verifyPassword
}) {
  if (isHostDevice) {
    return { allowed: true };
  }

  const approval = String(adminApprovalPassword || '');
  const ownerAdmin = activeAdmins.find((a) => a.isOwner) || activeAdmins[0];
  const eligibleApprovers =
    targetUser.role === 'Admin' && ownerAdmin ? [ownerAdmin] : activeAdmins;

  const approved =
    Boolean(approval) &&
    eligibleApprovers.some((admin) => verifyPassword(approval, admin.passwordHash));

  if (!approved) {
    return {
      allowed: false,
      error:
        'From mobile or remote devices, enter the Primary Admin approval password to reset this account, or reset directly on the host PC.'
    };
  }

  return { allowed: true };
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function isValidEmail(email) {
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function validatePassword(password) {
  const pwd = String(password || '');
  if (pwd.length < 8) {
    return 'Password must be at least 8 characters or digits long.';
  }
  if (pwd.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  return null;
}

function isValid10DigitRegNo(val) {
  return /^\d{10}$/.test(String(val || '').trim());
}

function generateRegNo(role, existingUsers = [], preferredRegNo = '', extraRecords = []) {
  const used = new Set([
    ...existingUsers.map((u) => String(u.regNo || '').trim()).filter(Boolean),
    ...extraRecords.map((r) => String(r.regNo || r.id || '').trim()).filter(Boolean)
  ]);
  const cleanPref = String(preferredRegNo || '').trim();
  if (isValid10DigitRegNo(cleanPref) && !used.has(cleanPref)) {
    return cleanPref;
  }

  // Cryptographically randomized 10-digit unique registration number (no duplicates)
  let candidate = '';
  let attempts = 0;
  do {
    const prefix = role === 'Admin' ? '1' : role === 'Teacher' ? '2' : String(crypto.randomInt(3, 10));
    const tail = String(crypto.randomInt(100000000, 999999999));
    candidate = `${prefix}${tail}`;
    attempts += 1;
  } while (used.has(candidate) && attempts < 200);
  return candidate;
}

function generateSpecialCode(prefix = 'TCH', existingUsers = []) {
  const used = new Set(
    existingUsers.map((u) => String(u.specialCode || '').trim().toUpperCase()).filter(Boolean)
  );
  const letters = String(prefix || 'TCH')
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'X');
  let code = '';
  let attempts = 0;
  do {
    const digits = String(crypto.randomInt(1000, 10000));
    code = `${letters}-${digits}`;
    attempts += 1;
  } while (used.has(code.toUpperCase()) && attempts < 200);
  return code;
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    regNo: user.regNo || '',
    name: user.name,
    email: user.email,
    role: user.role === 'Teacher' ? 'Teacher' : user.role === 'Student' ? 'Student' : 'Admin',
    status: user.status || 'active',
    isOwner: user.email === OWNER_EMAIL || Boolean(user.isOwner),
    department: user.department || '',
    assignedClass: user.assignedClass || '',
    session: user.session || '',
    rollNo: user.rollNo || '',
    subject: user.subject || '',
    specialCode: user.specialCode || '',
    createdBy: user.createdBy || '',
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt || null
  };
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function buildCookieHeader(req, token, maxAgeSeconds) {
  const isHttps =
    Boolean(req.socket?.encrypted) ||
    req.headers['x-forwarded-proto'] === 'https';
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function clearCookieHeader(req) {
  return buildCookieHeader(req, '', 0);
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let totalBytes = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('Request payload exceeds maximum allowed size.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON request body.'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

export function attachPortalMiddlewares(server, rootDir) {
  const vault = new EncryptedVault(rootDir);
  const captcha = new CaptchaManager();
  const seedDefaultsPath = path.resolve(rootDir, 'src/data/savedDefaults.json');

  function loadUsersStore() {
    const data = vault.decryptJson('users', { users: [] });
    const list = Array.isArray(data?.users) ? data.users : [];
    let changed = false;
    for (let i = 0; i < list.length; i += 1) {
      const u = list[i];
      if (!u.regNo) {
        u.regNo = generateRegNo(u.role, list);
        changed = true;
      }
      if (u.role === 'Teacher' && !u.specialCode) {
        u.specialCode = generateSpecialCode('TC');
        changed = true;
      }
      if (u.role === 'Admin' && !u.specialCode) {
        u.specialCode = 'ADMIN-2026';
        changed = true;
      }
    }
    if (changed && list.length > 0) {
      vault.encryptJson('users', { users: list });
    }
    return list;
  }

  function saveUsersStore(users) {
    vault.encryptJson('users', { users });
  }

  function loadSessionsStore() {
    const data = vault.decryptJson('sessions', { sessions: {} });
    const now = Date.now();
    const cleaned = {};
    let mutated = false;
    for (const [hash, sess] of Object.entries(data?.sessions || {})) {
      if (sess && sess.expiresAt > now) {
        cleaned[hash] = sess;
      } else {
        mutated = true;
      }
    }
    if (mutated) {
      vault.encryptJson('sessions', { sessions: cleaned });
    }
    return cleaned;
  }

  function saveSessionsStore(sessions) {
    vault.encryptJson('sessions', { sessions });
  }

  function revokeUserSessions(userId) {
    const sessions = loadSessionsStore();
    let changed = false;
    for (const [k, s] of Object.entries(sessions)) {
      if (s.userId === userId) {
        delete sessions[k];
        changed = true;
      }
    }
    if (changed) saveSessionsStore(sessions);
  }

  function loadFactorySeed() {
    if (!fs.existsSync(seedDefaultsPath)) return {};
    try {
      return JSON.parse(fs.readFileSync(seedDefaultsPath, 'utf-8'));
    } catch {
      return {};
    }
  }

  function getOrSeedPortalData() {
    if (vault.exists('portal-data')) {
      return vault.decryptJson('portal-data', {});
    }
    const seed = loadFactorySeed();
    vault.encryptJson('portal-data', seed);
    return seed;
  }

  // Ensure encrypted portal-data vault is initialized on boot
  getOrSeedPortalData();

  const connectedDevices = new Map();

  function getClientIp(req) {
    const forwarded = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
    const raw = forwarded || String(req?.socket?.remoteAddress || 'unknown');
    return raw.replace(/^::ffff:/, '');
  }

  function parseDeviceLabel(ua = '') {
    const s = String(ua || '');
    if (/iPhone/i.test(s)) return 'iPhone';
    if (/iPad/i.test(s)) return 'iPad';
    if (/Android/i.test(s)) return 'Android Device';
    if (/Windows/i.test(s)) return 'Windows PC';
    if (/Macintosh|Mac OS/i.test(s)) return 'Mac';
    if (/Linux/i.test(s)) return 'Linux Device';
    return 'Browser Client';
  }

  function recordConnectedDevice(req, user = null) {
    const ip = getClientIp(req);
    const ua = String(req?.headers?.['user-agent'] || '');
    const key = `${ip}::${parseDeviceLabel(ua)}`;
    const prev = connectedDevices.get(key);
    connectedDevices.set(key, {
      id: key,
      ip,
      isHost: isLoopbackRequest(req),
      device: parseDeviceLabel(ua),
      userAgent: ua.slice(0, 120),
      userName: user?.name || prev?.userName || 'Guest / Pre-Login',
      userRole: user?.role || prev?.userRole || 'Visitor',
      lastSeen: new Date().toISOString()
    });
  }

  function getLanUrls(req) {
    const hostHeader = String(req?.headers?.host || 'localhost:5173');
    const port = hostHeader.includes(':') ? hostHeader.split(':')[1] : '5173';
    const urls = [];
    const nets = os.networkInterfaces();
    for (const ifaces of Object.values(nets)) {
      for (const net of ifaces || []) {
        if (net.family === 'IPv4' && !net.internal) {
          urls.push(`http://${net.address}:${port}`);
        }
      }
    }
    return urls;
  }

  function getAuthenticatedSession(req) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    if (!token) return null;

    const tokenHash = vault.hashToken(token);
    const sessions = loadSessionsStore();
    const session = sessions[tokenHash];
    if (!session || session.expiresAt <= Date.now()) {
      return null;
    }

    const users = loadUsersStore();
    const user = users.find((u) => u.id === session.userId);
    if (!user || user.status === 'disabled' || user.status === 'pending_password') {
      return null;
    }

    const effectiveRole =
      session.role && Array.isArray(user.allowedRoles) && user.allowedRoles.includes(session.role)
        ? session.role
        : user.role;

    return { tokenHash, session, user: { ...user, role: effectiveRole } };
  }

  function createUserSession(req, user, rememberMe = true) {
    const token = vault.generateSessionToken();
    const tokenHash = vault.hashToken(token);
    const ttlMs = rememberMe ? SESSION_TTL_REMEMBER_MS : SESSION_TTL_SHORT_MS;
    const sessions = loadSessionsStore();
    sessions[tokenHash] = {
      userId: user.id,
      email: user.email,
      role: user.role,
      rememberMe: Boolean(rememberMe),
      createdAt: Date.now(),
      expiresAt: Date.now() + ttlMs
    };
    saveSessionsStore(sessions);
    const cookieHeader = buildCookieHeader(req, token, Math.floor(ttlMs / 1000));
    return { token, cookieHeader };
  }

  // ========================================================
  // 1. AUTH STATUS, SESSION CHECK & CAPTCHA GENERATION
  // ========================================================
  server.middlewares.use('/api/auth/status', (req, res) => {
    if (req.method !== 'GET') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const users = loadUsersStore();
      const auth = getAuthenticatedSession(req);
      recordConnectedDevice(req, auth?.user || null);
      const isAdmin = auth?.user?.role === 'Admin';
      const vaultStatus = vault.getVaultStatus();

      return sendJson(res, 200, {
        success: true,
        authenticated: Boolean(auth),
        user: auth ? sanitizeUser(auth.user) : null,
        hasUsers: users.length > 0,
        isHostDevice: isLoopbackRequest(req),
        adminRegNoGraceActive: Date.now() < ADMIN_REGNO_GRACE_UNTIL_MS,
        adminRegNoGraceEndsAt: ADMIN_REGNO_GRACE_UNTIL_MS,
        vault: isAdmin
          ? vaultStatus
          : {
              algorithm: vaultStatus.algorithm,
              encodingFormat: vaultStatus.encodingFormat,
              autoDecryptReady: vaultStatus.autoDecryptReady
            }
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, error: e.message });
    }
  });

  // ========================================================
  // 1B. SAME-NETWORK CONNECTED DEVICES & LAN URLS
  // ========================================================
  server.middlewares.use('/api/network/devices', (req, res) => {
    if (req.method !== 'GET') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    const auth = getAuthenticatedSession(req);
    recordConnectedDevice(req, auth?.user || null);
    const devices = Array.from(connectedDevices.values()).sort(
      (a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime()
    );
    return sendJson(res, 200, {
      success: true,
      lanUrls: getLanUrls(req),
      devices
    });
  });

  server.middlewares.use('/api/auth/captcha', (req, res) => {
    if (req.method !== 'GET') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const challenge = captcha.createChallenge();
      return sendJson(res, 200, {
        success: true,
        ...challenge
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, error: e.message });
    }
  });

  // ========================================================
  // 2. LOCAL ADMIN SIGN UP (WITH HUMAN VERIFICATION CAPTCHA)
  // ========================================================
  server.middlewares.use('/api/auth/signup', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const email = normalizeEmail(body.email);
      const password = String(body.password || '');
      const ownerApprovalPassword = String(body.ownerApprovalPassword || '');

      const captchaResult = captcha.verifyChallenge({
        captchaId: body.captchaId,
        captchaAnswer: body.captchaAnswer
      });
      if (!captchaResult.valid) {
        return sendJson(res, 400, { success: false, error: captchaResult.error });
      }

      if (name.length < 2 || name.length > 80) {
        return sendJson(res, 400, { success: false, error: 'Enter your full name (2-80 characters).' });
      }
      if (!isValidEmail(email)) {
        return sendJson(res, 400, { success: false, error: 'Enter a valid email address.' });
      }
      const pwdErr = validatePassword(password);
      if (pwdErr) {
        return sendJson(res, 400, { success: false, error: pwdErr });
      }

      const users = loadUsersStore();
      if (users.some((u) => u.email === email)) {
        return sendJson(res, 409, {
          success: false,
          error: 'An account with this email already exists. Please Sign In.'
        });
      }

      const existingAdmins = users.filter((u) => u.role === 'Admin' && u.passwordHash);
      if (existingAdmins.length > 0) {
        const portalData = getOrSeedPortalData();
        const maxAdmins = Number(portalData?.systemLimits?.maxAdmins || 30);
        if (existingAdmins.length >= maxAdmins) {
          return sendJson(res, 403, {
            success: false,
            error: `Maximum Admin account limit (${maxAdmins}) reached. Adjust limit in Admin Governance.`
          });
        }
        const ownerAdmin = existingAdmins.find((u) => u.isOwner) || existingAdmins[0];
        if (!ownerApprovalPassword || !vault.verifyPassword(ownerApprovalPassword, ownerAdmin.passwordHash)) {
          return sendJson(res, 403, {
            success: false,
            error: 'Primary Admin approval password is required to create an additional Admin account.'
          });
        }
      }

      const nowIso = new Date().toISOString();
      const isFirstAdmin = existingAdmins.length === 0;
      const customCode = String(body.specialCode || '').trim();
      const customReg = String(body.regNo || '').trim();
      if (customReg && !isValid10DigitRegNo(customReg)) {
        return sendJson(res, 400, { success: false, error: 'Registration Number must be exactly 10 digits.' });
      }
      if (customReg && users.some((u) => String(u.regNo || '').trim() === customReg)) {
        return sendJson(res, 409, { success: false, error: 'This 10-digit Registration Number is already assigned.' });
      }
      if (customCode && users.some((u) => String(u.specialCode || '').trim().toUpperCase() === customCode.toUpperCase())) {
        return sendJson(res, 409, { success: false, error: 'This Special Code is already assigned to another account.' });
      }
      const newAdmin = {
        id: `usr_${crypto.randomUUID()}`,
        regNo: generateRegNo('Admin', users, customReg),
        specialCode: customCode || generateSpecialCode('ADM', users),
        name,
        email,
        role: 'Admin',
        status: 'active',
        isOwner: isFirstAdmin || email === OWNER_EMAIL,
        passwordHash: vault.hashPassword(password),
        createdAt: nowIso,
        updatedAt: nowIso,
        lastLoginAt: null
      };

      users.push(newAdmin);
      saveUsersStore(users);

      return sendJson(res, 201, {
        success: true,
        redirectToLogin: true,
        email: newAdmin.email,
        regNo: newAdmin.regNo,
        specialCode: newAdmin.specialCode,
        role: 'Admin',
        message: `Admin account saved! Reg No: ${newAdmin.regNo} · Admin Code: ${newAdmin.specialCode}`
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  // ========================================================
  // 3. TEACHER PASSWORD ACTIVATION (ADMIN-CREATED ONLY + CAPTCHA)
  // ========================================================
  server.middlewares.use('/api/auth/activate-teacher', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const body = await readJsonBody(req);
      const email = normalizeEmail(body.email);
      const regNo = String(body.regNo || '').trim().toUpperCase();
      const password = String(body.password || '');
      const name = String(body.name || '').trim();

      const captchaResult = captcha.verifyChallenge({
        captchaId: body.captchaId,
        captchaAnswer: body.captchaAnswer
      });
      if (!captchaResult.valid) {
        return sendJson(res, 400, { success: false, error: captchaResult.error });
      }

      if (!email && !regNo) {
        return sendJson(res, 400, { success: false, error: 'Enter your registered Email or Registration No.' });
      }
      if (email && !isValidEmail(email)) {
        return sendJson(res, 400, { success: false, error: 'Enter a valid email address.' });
      }
      const pwdErr = validatePassword(password);
      if (pwdErr) {
        return sendJson(res, 400, { success: false, error: pwdErr });
      }

      const users = loadUsersStore();
      const idx = users.findIndex(
        (u) =>
          u.role === 'Teacher' &&
          ((email && u.email === email) || (regNo && (u.regNo || '').toUpperCase() === regNo))
      );

      if (idx === -1) {
        return sendJson(res, 403, {
          success: false,
          error: 'Only an Admin can create Teacher accounts. Ask your Admin to create your Teacher account first.'
        });
      }

      if (users[idx].status === 'disabled') {
        return sendJson(res, 403, { success: false, error: 'This Teacher account has been disabled by Admin.' });
      }
      if (users[idx].status === 'active' && users[idx].passwordHash) {
        return sendJson(res, 409, {
          success: false,
          error: 'This Teacher account already has a password. Please Log in or reset password.'
        });
      }

      if (name && !users[idx].name) {
        users[idx].name = name;
      }

      users[idx] = {
        ...users[idx],
        passwordHash: vault.hashPassword(password),
        status: 'active',
        updatedAt: new Date().toISOString()
      };
      saveUsersStore(users);
      revokeUserSessions(users[idx].id);

      return sendJson(res, 200, {
        success: true,
        redirectToLogin: true,
        email: users[idx].email,
        regNo: users[idx].regNo,
        role: 'Teacher',
        message: `Teacher password saved! Log in with Email or Reg No (${users[idx].regNo}).`
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  // 3B. STUDENT PASSWORD ACTIVATION (TEACHER OR ADMIN CREATED ONLY + CAPTCHA)
  server.middlewares.use('/api/auth/activate-student', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const body = await readJsonBody(req);
      const email = normalizeEmail(body.email);
      const regNo = String(body.regNo || '').trim().toUpperCase();
      const password = String(body.password || '');
      const name = String(body.name || '').trim();

      const captchaResult = captcha.verifyChallenge({
        captchaId: body.captchaId,
        captchaAnswer: body.captchaAnswer
      });
      if (!captchaResult.valid) {
        return sendJson(res, 400, { success: false, error: captchaResult.error });
      }
      if (!email && !regNo) {
        return sendJson(res, 400, { success: false, error: 'Enter your registered Email or Registration No.' });
      }
      if (email && !isValidEmail(email)) {
        return sendJson(res, 400, { success: false, error: 'Enter a valid email address.' });
      }
      const pwdErr = validatePassword(password);
      if (pwdErr) {
        return sendJson(res, 400, { success: false, error: pwdErr });
      }

      const users = loadUsersStore();
      const idx = users.findIndex(
        (u) =>
          u.role === 'Student' &&
          ((email && u.email === email) || (regNo && (u.regNo || '').toUpperCase() === regNo))
      );
      if (idx === -1) {
        return sendJson(res, 403, {
          success: false,
          error: 'Student accounts are only created by a Teacher or Admin. Ask your Teacher to add you first.'
        });
      }
      if (users[idx].status === 'disabled') {
        return sendJson(res, 403, { success: false, error: 'This Student account has been disabled.' });
      }
      if (users[idx].status === 'active' && users[idx].passwordHash) {
        return sendJson(res, 409, { success: false, error: 'This Student account is already active. Please Log in.' });
      }

      if (name && !users[idx].name) {
        users[idx].name = name;
      }

      users[idx] = {
        ...users[idx],
        passwordHash: vault.hashPassword(password),
        status: 'active',
        updatedAt: new Date().toISOString()
      };
      saveUsersStore(users);
      revokeUserSessions(users[idx].id);

      return sendJson(res, 200, {
        success: true,
        redirectToLogin: true,
        email: users[idx].email,
        regNo: users[idx].regNo,
        role: 'Student',
        message: `Student password saved! Log in with Email or Reg No (${users[idx].regNo}).`
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  // ========================================================
  // 4. FORGOT PASSWORD (PRESENT PASSWORD / REG NO / HOST CAPTCHA)
  // ========================================================
  server.middlewares.use('/api/auth/reset-password', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const body = await readJsonBody(req);
      const rawIdentifier = String(body.identifier || body.email || '').trim();
      const email = normalizeEmail(body.email || (rawIdentifier.includes('@') ? rawIdentifier : ''));
      const regNo = String(body.regNo || (!rawIdentifier.includes('@') ? rawIdentifier : '')).trim().toUpperCase();
      const presentPassword = String(body.presentPassword || '');
      const otpCode = String(body.otp || '').trim();
      const newPassword = String(body.newPassword || '');
      const adminApprovalPassword = String(body.adminApprovalPassword || '');

      const captchaResult = captcha.verifyChallenge({
        captchaId: body.captchaId,
        captchaAnswer: body.captchaAnswer
      });
      if (!captchaResult.valid) {
        return sendJson(res, 400, { success: false, error: captchaResult.error });
      }

      if (!email && !regNo) {
        return sendJson(res, 400, { success: false, error: 'Enter your Registration No. or Email address.' });
      }
      const pwdErr = validatePassword(newPassword);
      if (pwdErr) {
        return sendJson(res, 400, { success: false, error: pwdErr });
      }

      const users = loadUsersStore();
      const userIdx = users.findIndex((u) => {
        if (email && regNo) {
          return u.email === email && String(u.regNo || '').toUpperCase() === regNo;
        }
        return (email && u.email === email) || (regNo && (u.regNo || '').toUpperCase() === regNo);
      });
      if (userIdx === -1) {
        return sendJson(res, 404, { success: false, error: 'No account matches this Email ID and 10-digit Registration No.' });
      }

      const user = users[userIdx];
      if (user.role === 'Teacher' && user.status === 'pending_password') {
        return sendJson(res, 400, {
          success: false,
          error: 'Activate your Teacher password first under Set Teacher Password.'
        });
      }

      // Default verification OTP 12345678 accepted cleanly, or Present Password / Host PC / Admin approval policy
      if (otpCode) {
        if (otpCode !== '12345678') {
          return sendJson(res, 403, { success: false, error: 'Invalid Email OTP. Enter 12345678 or use your Present Password.' });
        }
      } else if (presentPassword) {
        if (!user.passwordHash || !vault.verifyPassword(presentPassword, user.passwordHash)) {
          return sendJson(res, 403, { success: false, error: 'Present password is incorrect.' });
        }
      } else {
        const activeAdmins = users.filter((u) => u.role === 'Admin' && u.passwordHash);
        const accessCheck = evaluatePasswordResetAccess({
          isHostDevice: isLoopbackRequest(req),
          targetUser: user,
          activeAdmins,
          adminApprovalPassword,
          verifyPassword: (raw, hash) => vault.verifyPassword(raw, hash)
        });

        if (!accessCheck.allowed) {
          return sendJson(res, 403, {
            success: false,
            requiresAdminApproval: true,
            error: accessCheck.error
          });
        }
      }

      users[userIdx] = {
        ...user,
        passwordHash: vault.hashPassword(newPassword),
        status: 'active',
        updatedAt: new Date().toISOString()
      };
      saveUsersStore(users);
      revokeUserSessions(users[userIdx].id);

      return sendJson(res, 200, {
        success: true,
        redirectToLogin: true,
        email: users[userIdx].email,
        regNo: users[userIdx].regNo,
        message: 'Password updated locally! Please log in with your new password.'
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  // ========================================================
  // 5. SIGN IN (REG NO / EMAIL + DEPARTMENT + SPECIAL CODE + PASSWORD)
  // ========================================================
  server.middlewares.use('/api/auth/signin', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const body = await readJsonBody(req);
      const hasSeparateRegField = Object.prototype.hasOwnProperty.call(body, 'regNo');
      const rawIdentifier = String(body.identifier || body.email || '').trim();
      const email = normalizeEmail(body.email || (rawIdentifier.includes('@') ? rawIdentifier : ''));
      const regNo = String(body.regNo ?? (!rawIdentifier.includes('@') ? rawIdentifier : '')).trim();
      const department = String(body.department || '').trim();
      const specialCode = String(body.specialCode || '').trim();
      const password = String(body.password || '');
      const requestedRole =
        body.role === 'Admin' || body.role === 'Teacher' || body.role === 'Student' ? body.role : '';

      if (hasSeparateRegField) {
        if (!regNo) {
          return sendJson(res, 400, { success: false, error: 'Enter your 10-digit Registration Number.' });
        }
        if (email && !isValidEmail(email)) {
          return sendJson(res, 400, { success: false, error: 'Enter a valid Email ID.' });
        }
      } else if (!email && !regNo) {
        return sendJson(res, 400, { success: false, error: 'Enter your 10-digit Registration No. and password.' });
      }

      const users = loadUsersStore();
      const userIdx = users.findIndex((u) => {
        if (hasSeparateRegField) {
          if (email) return u.email === email;
          return String(u.regNo || '').trim().toUpperCase() === regNo.toUpperCase();
        }
        return (email && u.email === email) || (regNo && String(u.regNo || '').trim().toUpperCase() === regNo.toUpperCase());
      });
      if (userIdx === -1) {
        return sendJson(res, 401, { success: false, error: 'Invalid Registration No. or password.' });
      }

      const user = users[userIdx];
      if (hasSeparateRegField && email && user.regNo && String(user.regNo).trim().toUpperCase() !== regNo.toUpperCase()) {
        return sendJson(res, 401, { success: false, error: 'Registration Number does not match this Email ID.' });
      }
      const effectiveRole =
        requestedRole && Array.isArray(user.allowedRoles) && user.allowedRoles.includes(requestedRole)
          ? requestedRole
          : user.role;
      if (requestedRole && effectiveRole !== requestedRole) {
        return sendJson(res, 403, {
          success: false,
          error: `This account belongs to ${user.role}. Switch login tab to ${user.role}.`
        });
      }
      if (user.status === 'disabled') {
        return sendJson(res, 403, { success: false, error: 'Your account has been disabled by an Administrator.' });
      }
      if (effectiveRole === 'Student') {
        const portalData = getOrSeedPortalData();
        const rosterStudents = Array.isArray(portalData?.students) ? portalData.students : [];
        const uReg = String(user.regNo || '').trim().toLowerCase();
        const uEmail = String(user.email || '').trim().toLowerCase();
        const uName = String(user.name || '').trim().toLowerCase();
        const rosterMatch = rosterStudents.find((s) => {
          const sReg = String(s.regNo || s.id || '').trim().toLowerCase();
          const sEmail = String(s.email || '').trim().toLowerCase();
          const sName = String(s.name || '').trim().toLowerCase();
          return (uReg && sReg === uReg) || (uEmail && sEmail && sEmail === uEmail) || (uName && sName === uName);
        });
        if (!isValid10DigitRegNo(user.regNo) || !rosterMatch || rosterMatch.onAttendanceSheet === false || rosterMatch.status === 'Inactive') {
          return sendJson(res, 403, {
            success: false,
            error: 'Registration required: Unregistered students cannot access Attendance Sheet, Admit Cards, or Student Portal.'
          });
        }
      }
      if (user.status === 'pending_password' || !user.passwordHash) {
        return sendJson(res, 403, {
          success: false,
          code: user.role === 'Student' ? 'STUDENT_NEEDS_ACTIVATION' : 'TEACHER_NEEDS_ACTIVATION',
          email: user.email,
          regNo: user.regNo,
          error: `${user.role} account needs password setup first.`
        });
      }
      if (
        (user.role === 'Teacher' || user.role === 'Student') &&
        department &&
        user.department &&
        user.department.toLowerCase() !== department.toLowerCase()
      ) {
        return sendJson(res, 403, {
          success: false,
          error: `Department mismatch. Registered department: ${user.department}.`
        });
      }
      if (user.role === 'Admin' && specialCode && user.specialCode && specialCode !== user.specialCode) {
        return sendJson(res, 403, { success: false, error: 'Invalid Admin Special Code.' });
      }

      if (!password || !vault.verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { success: false, error: 'Invalid credentials or password.' });
      }

      const nowIso = new Date().toISOString();
      const updatedRegNo =
        user.role === 'Admin' && !isValid10DigitRegNo(user.regNo)
          ? generateRegNo('Admin', users)
          : user.regNo;
      users[userIdx] = {
        ...user,
        regNo: updatedRegNo,
        lastLoginAt: nowIso
      };
      saveUsersStore(users);

      const sessionUser = { ...users[userIdx], role: effectiveRole };
      const { token } = createUserSession(req, sessionUser, Boolean(body.rememberMe));
      return sendJson(
        res,
        200,
        {
          success: true,
          message: `Signed in as ${effectiveRole}.`,
          user: sanitizeUser(sessionUser),
          sessionToken: token,
          vault: effectiveRole === 'Admin' ? vault.getVaultStatus() : undefined
        },
        { 'Set-Cookie': clearCookieHeader(req) }
      );
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  // ========================================================
  // 6. ADMIN-ONLY USER & TEACHER PROVISIONING ENDPOINTS
  // ========================================================
  server.middlewares.use('/api/admin/users/create-teacher', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth || auth.user.role !== 'Admin') {
        return sendJson(res, 403, {
          success: false,
          error: 'Only an Administrator can create Teacher accounts.'
        });
      }

      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const email = normalizeEmail(body.email);
      const department = String(body.department || 'Mathematics').trim();
      const assignedClass = String(body.assignedClass || 'Grade 10-A').trim();

      if (name.length < 2 || name.length > 80) {
        return sendJson(res, 400, { success: false, error: 'Enter Teacher full name (2-80 characters).' });
      }
      if (!isValidEmail(email)) {
        return sendJson(res, 400, { success: false, error: 'Enter a valid Teacher email address.' });
      }

      const users = loadUsersStore();
      if (users.some((u) => u.email === email)) {
        return sendJson(res, 409, { success: false, error: 'An account with this email already exists.' });
      }

      // Check Admin maxTeachers limit (default 160)
      const portalData = getOrSeedPortalData();
      const maxTeachers = Number(portalData?.systemLimits?.maxTeachers || 160);
      const currentTeacherCount = users.filter((u) => u.role === 'Teacher').length;
      if (currentTeacherCount >= maxTeachers) {
        return sendJson(res, 403, {
          success: false,
          error: `Maximum Teacher capacity (${maxTeachers}) reached. Increase limit in Admin Governance.`
        });
      }

      const nowIso = new Date().toISOString();
      const initialPwd = String(body.password || '');
      const customReg = String(body.regNo || '').trim();
      if (customReg && !isValid10DigitRegNo(customReg)) {
        return sendJson(res, 400, { success: false, error: 'Teacher Registration Number must be exactly 10 digits.' });
      }
      if (customReg && users.some((u) => String(u.regNo || '').trim() === customReg)) {
        return sendJson(res, 409, { success: false, error: 'This 10-digit Registration Number is already assigned.' });
      }
      if (initialPwd) {
        const pwdErr = validatePassword(initialPwd);
        if (pwdErr) return sendJson(res, 400, { success: false, error: pwdErr });
      }
      const customCode = String(body.specialCode || '').trim();
      if (customCode && users.some((u) => String(u.specialCode || '').trim().toUpperCase() === customCode.toUpperCase())) {
        return sendJson(res, 409, { success: false, error: 'This Special Code is already assigned to another account.' });
      }
      const newTeacher = {
        id: `usr_${crypto.randomUUID()}`,
        regNo: generateRegNo('Teacher', users, customReg),
        specialCode: customCode || generateSpecialCode('TC', users),
        name,
        email,
        role: 'Teacher',
        status: initialPwd ? 'active' : 'pending_password',
        isOwner: false,
        department,
        assignedClass,
        subject: String(body.subject || department || '').trim(),
        createdBy: auth.user.email,
        passwordHash: initialPwd ? vault.hashPassword(initialPwd) : '',
        createdAt: nowIso,
        updatedAt: nowIso,
        lastLoginAt: null
      };

      users.push(newTeacher);
      saveUsersStore(users);

      return sendJson(res, 201, {
        success: true,
        user: sanitizeUser(newTeacher),
        message: `Teacher created! Reg No: ${newTeacher.regNo} · Special Code: ${newTeacher.specialCode}`
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  // Update Teacher profile/permissions & special code (Admin only - Reg No immutable!)
  server.middlewares.use('/api/admin/users/update-teacher', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth || auth.user.role !== 'Admin') {
        return sendJson(res, 403, { success: false, error: 'Admin access required.' });
      }
      const body = await readJsonBody(req);
      const userId = String(body.userId || '').trim();
      const users = loadUsersStore();
      const idx = users.findIndex((u) => u.id === userId && u.role === 'Teacher');
      if (idx === -1) return sendJson(res, 404, { success: false, error: 'Teacher account not found.' });

      users[idx] = {
        ...users[idx],
        name: String(body.name || users[idx].name).trim(),
        department: String(body.department ?? users[idx].department).trim(),
        assignedClass: String(body.assignedClass ?? users[idx].assignedClass).trim(),
        subject: String(body.subject ?? users[idx].subject ?? '').trim(),
        specialCode: users[idx].specialCode || generateSpecialCode('TC', users),
        updatedAt: new Date().toISOString()
      };
      saveUsersStore(users);
      return sendJson(res, 200, { success: true, user: sanitizeUser(users[idx]), message: 'Teacher details updated.' });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  // Teacher ONLY creates Student account (Admin creates Teachers; Teacher creates Students)
  server.middlewares.use('/api/staff/create-student', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth || auth.user.role !== 'Teacher') {
        return sendJson(res, 403, { success: false, error: 'Only a Teacher can create Student accounts. Admin can create Teachers only.' });
      }
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const email = normalizeEmail(body.email);
      const department = String(body.department || 'General').trim();
      const assignedClass = String(body.assignedClass || 'Grade 10-A').trim();
      const session = String(body.session || 'Fall 2026').trim();
      const rollNo = String(body.rollNo || '').trim();
      const initialPwd = String(body.password || '');

      if (name.length < 2 || name.length > 80) {
        return sendJson(res, 400, { success: false, error: 'Enter Student full name (2-80 characters).' });
      }
      if (!isValidEmail(email)) {
        return sendJson(res, 400, { success: false, error: 'Enter a valid Student email address.' });
      }
      if (initialPwd) {
        const pwdErr = validatePassword(initialPwd);
        if (pwdErr) return sendJson(res, 400, { success: false, error: pwdErr });
      }

      const users = loadUsersStore();
      if (users.some((u) => u.email === email)) {
        return sendJson(res, 409, { success: false, error: 'An account with this email already exists.' });
      }

      // Check per-academic-session & subject (default 64) + class student account limits set by Admin
      const portalData = getOrSeedPortalData();
      const maxStudentsPerSubjectSession = Number(portalData?.systemLimits?.maxStudentsPerSubjectSession ?? 1600);
      const subjectSessionCount = users.filter(
        (u) =>
          u.role === 'Student' &&
          (u.session || 'Fall 2026').toLowerCase() === session.toLowerCase() &&
          (u.department || 'General').toLowerCase() === department.toLowerCase()
      ).length;
      if (subjectSessionCount >= maxStudentsPerSubjectSession) {
        return sendJson(res, 403, {
          success: false,
          error: `Student limit (${maxStudentsPerSubjectSession}) reached for ${session} · ${department}. Ask Admin to raise limit.`
        });
      }
      const customLimits = portalData?.systemLimits?.customClassCapacities || {};
      const classLimit = Number(customLimits[assignedClass] || portalData?.systemLimits?.maxStudentsPerClass || 1600);
      const classStudentsCount = users.filter((u) => u.role === 'Student' && u.assignedClass === assignedClass).length;
      if (classStudentsCount >= classLimit) {
        return sendJson(res, 403, {
          success: false,
          error: `Class capacity (${classLimit}) reached for ${assignedClass}. Ask Admin to raise capacity.`
        });
      }

      const nowIso = new Date().toISOString();
      const customReg = String(body.regNo || '').trim();
      if (customReg && !isValid10DigitRegNo(customReg)) {
        return sendJson(res, 400, { success: false, error: 'Student Registration Number must be exactly 10 digits.' });
      }
      if (customReg && users.some((u) => String(u.regNo || '').trim() === customReg)) {
        return sendJson(res, 409, { success: false, error: 'This 10-digit Registration Number is already assigned.' });
      }
      const newStudent = {
        id: `usr_${crypto.randomUUID()}`,
        regNo: generateRegNo('Student', users, customReg, portalData?.students || []),
        name,
        email,
        role: 'Student',
        status: initialPwd ? 'active' : 'pending_password',
        isOwner: false,
        department,
        assignedClass,
        session,
        rollNo: rollNo || String(classStudentsCount + 1).padStart(2, '0'),
        createdBy: auth.user.name || auth.user.email,
        passwordHash: initialPwd ? vault.hashPassword(initialPwd) : '',
        createdAt: nowIso,
        updatedAt: nowIso,
        lastLoginAt: null
      };
      users.push(newStudent);
      saveUsersStore(users);

      const existingStudents = Array.isArray(portalData.students) ? portalData.students : [];
      const initials =
        name
          .split(/\s+/)
          .filter(Boolean)
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2) || 'ST';
      const defaultSubjectCodes = Array.isArray(portalData.courses)
        ? portalData.courses.filter((c) => c.status === 'Active').slice(0, 4).map((c) => c.code || c.id)
        : [];
      const studentEntry = {
        id: newStudent.regNo,
        regNo: newStudent.regNo,
        rollNo: newStudent.rollNo,
        name: newStudent.name,
        initials,
        email: newStudent.email,
        department: newStudent.department,
        section: newStudent.assignedClass,
        assignedClass: newStudent.assignedClass,
        academicSession: newStudent.session,
        onAttendanceSheet: true,
        selectedSubjects: defaultSubjectCodes,
        documents: body.documents && typeof body.documents === 'object' ? body.documents : {},
        gpa: 3.6,
        attendance: 100,
        score: 88,
        status: 'On track'
      };
      const idxInPortal = existingStudents.findIndex(
        (s) =>
          (s.regNo && s.regNo === newStudent.regNo) ||
          (s.email && s.email.toLowerCase() === newStudent.email.toLowerCase())
      );
      if (idxInPortal === -1) {
        portalData.students = [studentEntry, ...existingStudents];
      } else {
        portalData.students = existingStudents.map((s, idx) =>
          idx === idxInPortal
            ? {
                ...s,
                rollNo: newStudent.rollNo,
                assignedClass: newStudent.assignedClass,
                section: newStudent.assignedClass,
                onAttendanceSheet: true
              }
            : s
        );
      }
      vault.encryptJson('portal-data', portalData);

      return sendJson(res, 201, {
        success: true,
        user: sanitizeUser(newStudent),
        studentEntry,
        message: `Student created & added to Attendance Sheet! Reg No: ${newStudent.regNo}, Roll: ${newStudent.rollNo}`
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  // Student Class-Up & Independent Subject Selection (synced to Teacher Attendance Sheet & Students Details)
  server.middlewares.use('/api/student/class-up', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth || auth.user.role !== 'Student') {
        return sendJson(res, 403, { success: false, error: 'Only authenticated students can update their own class-up & subjects.' });
      }
      const body = await readJsonBody(req);
      const nextClass = String(body.nextClass || '').trim();
      const selectedSubjects = Array.isArray(body.selectedSubjects)
        ? body.selectedSubjects.map((s) => String(s || '').trim()).filter(Boolean)
        : [];
      if (!nextClass) {
        return sendJson(res, 400, { success: false, error: 'Select the class you are advancing to.' });
      }
      if (selectedSubjects.length === 0) {
        return sendJson(res, 400, { success: false, error: 'Select at least one subject for your promoted class.' });
      }

      const users = loadUsersStore();
      const uIdx = users.findIndex((u) => u.id === auth.user.id);
      if (uIdx === -1) {
        return sendJson(res, 404, { success: false, error: 'Student account not found.' });
      }
      const prevClass = users[uIdx].assignedClass || '';
      users[uIdx] = {
        ...users[uIdx],
        previousClass: prevClass,
        assignedClass: nextClass,
        selectedSubjects,
        classedUpAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      saveUsersStore(users);

      const portalData = getOrSeedPortalData();
      const existingStudents = Array.isArray(portalData.students) ? portalData.students : [];
      const uReg = String(users[uIdx].regNo || '').trim().toLowerCase();
      const uEmail = String(users[uIdx].email || '').trim().toLowerCase();
      const updatedStudents = existingStudents.map((s) => {
        const sReg = String(s.regNo || s.id || '').trim().toLowerCase();
        const sEmail = String(s.email || '').trim().toLowerCase();
        if ((uReg && sReg === uReg) || (uEmail && sEmail === uEmail)) {
          return {
            ...s,
            previousClass: s.section || s.assignedClass || prevClass,
            section: nextClass,
            assignedClass: nextClass,
            selectedSubjects,
            classedUpAt: users[uIdx].classedUpAt
          };
        }
        return s;
      });
      portalData.students = updatedStudents;
      vault.encryptJson('portal-data', portalData);

      return sendJson(res, 200, {
        success: true,
        user: sanitizeUser(users[uIdx]),
        assignedClass: nextClass,
        selectedSubjects,
        message: `Class updated to ${nextClass} with ${selectedSubjects.length} selected subject(s).`
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  // Teacher Subject Change Verification (Part 2 ix: Admin name OR Teacher Special Code)
  server.middlewares.use('/api/teacher/verify-subject-code', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth || (auth.user.role !== 'Teacher' && auth.user.role !== 'Admin')) {
        return sendJson(res, 403, { success: false, error: 'Teacher or Admin access required.' });
      }
      if (auth.user.role === 'Admin') {
        return sendJson(res, 200, { success: true, verified: true });
      }
      const body = await readJsonBody(req);
      const codeOrAdminName = String(body.codeOrAdminName || '').trim();
      if (!codeOrAdminName) {
        return sendJson(res, 400, { success: false, error: 'Enter Admin Name or your Teacher Special Code.' });
      }
      const users = loadUsersStore();
      const matchesCode = auth.user.specialCode && codeOrAdminName.toUpperCase() === auth.user.specialCode.toUpperCase();
      const matchesAdminName = users.some(
        (u) => u.role === 'Admin' && (u.name || '').trim().toLowerCase() === codeOrAdminName.toLowerCase()
      );
      if (!matchesCode && !matchesAdminName) {
        return sendJson(res, 403, {
          success: false,
          error: 'Invalid Admin Name or Teacher Special Code. Ask your Admin for authorization.'
        });
      }
      return sendJson(res, 200, { success: true, verified: true, message: 'Subject change authorized.' });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  server.middlewares.use('/api/admin/users/create-admin', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth || auth.user.role !== 'Admin') {
        return sendJson(res, 403, { success: false, error: 'Admin access required.' });
      }

      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const email = normalizeEmail(body.email);
      const password = String(body.password || '');

      if (name.length < 2 || name.length > 80) {
        return sendJson(res, 400, { success: false, error: 'Enter full name (2-80 characters).' });
      }
      if (!isValidEmail(email)) {
        return sendJson(res, 400, { success: false, error: 'Enter a valid email address.' });
      }
      const pwdErr = validatePassword(password);
      if (pwdErr) return sendJson(res, 400, { success: false, error: pwdErr });

      const users = loadUsersStore();
      if (users.some((u) => u.email === email)) {
        return sendJson(res, 409, { success: false, error: 'An account with this email already exists.' });
      }
      const portalData = getOrSeedPortalData();
      const maxAdmins = Number(portalData?.systemLimits?.maxAdmins || 30);
      if (users.filter((u) => u.role === 'Admin').length >= maxAdmins) {
        return sendJson(res, 403, {
          success: false,
          error: `Maximum Admin account limit (${maxAdmins}) reached. Raise maxAdmins in Admin Governance.`
        });
      }

      const nowIso = new Date().toISOString();
      const newAdmin = {
        id: `usr_${crypto.randomUUID()}`,
        regNo: generateRegNo('Admin', users, String(body.regNo || '').trim()),
        specialCode: String(body.specialCode || '').trim() || generateSpecialCode('ADM'),
        name,
        email,
        role: 'Admin',
        status: 'active',
        isOwner: false,
        createdBy: auth.user.email,
        passwordHash: vault.hashPassword(password),
        createdAt: nowIso,
        updatedAt: nowIso,
        lastLoginAt: null
      };

      users.push(newAdmin);
      saveUsersStore(users);

      return sendJson(res, 201, {
        success: true,
        user: sanitizeUser(newAdmin),
        message: 'Admin account created locally in encrypted vault.'
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  server.middlewares.use('/api/admin/users/reset-teacher-password', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth || auth.user.role !== 'Admin') {
        return sendJson(res, 403, { success: false, error: 'Admin access required.' });
      }

      const body = await readJsonBody(req);
      const userId = String(body.userId || '').trim();
      const users = loadUsersStore();
      const idx = users.findIndex((u) => u.id === userId && (u.role === 'Teacher' || u.role === 'Student'));
      if (idx === -1) {
        return sendJson(res, 404, { success: false, error: 'Account not found.' });
      }

      users[idx] = {
        ...users[idx],
        passwordHash: '',
        status: 'pending_password',
        updatedAt: new Date().toISOString()
      };
      saveUsersStore(users);
      revokeUserSessions(users[idx].id);

      return sendJson(res, 200, {
        success: true,
        message: `Reset password for ${users[idx].name}. They can now set a new password under Teacher setup.`
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  server.middlewares.use('/api/admin/users/toggle-status', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth || auth.user.role !== 'Admin') {
        return sendJson(res, 403, { success: false, error: 'Admin access required.' });
      }

      const body = await readJsonBody(req);
      const userId = String(body.userId || '').trim();
      const users = loadUsersStore();
      const idx = users.findIndex((u) => u.id === userId && (u.role === 'Teacher' || u.role === 'Student'));
      if (idx === -1) {
        return sendJson(res, 404, { success: false, error: 'Account not found.' });
      }

      const nextStatus = users[idx].status === 'disabled'
        ? (users[idx].passwordHash ? 'active' : 'pending_password')
        : 'disabled';

      users[idx] = {
        ...users[idx],
        status: nextStatus,
        updatedAt: new Date().toISOString()
      };
      saveUsersStore(users);
      if (nextStatus === 'disabled') {
        revokeUserSessions(userId);
      }

      return sendJson(res, 200, {
        success: true,
        status: nextStatus,
        message: `${users[idx].name} is now ${nextStatus === 'disabled' ? 'disabled' : 'enabled'}.`
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  server.middlewares.use('/api/admin/users/delete', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth || auth.user.role !== 'Admin') {
        return sendJson(res, 403, { success: false, error: 'Admin access required.' });
      }

      const body = await readJsonBody(req);
      const userId = String(body.userId || '').trim();
      const users = loadUsersStore();
      const target = users.find((u) => u.id === userId);
      if (!target) {
        return sendJson(res, 404, { success: false, error: 'User not found.' });
      }
      if (target.isOwner) {
        return sendJson(res, 403, { success: false, error: 'Cannot delete the Owner Admin account.' });
      }
      if (target.id === auth.user.id) {
        return sendJson(res, 400, { success: false, error: 'Cannot delete your own active account.' });
      }

      const remaining = users.filter((u) => u.id !== userId);
      saveUsersStore(remaining);
      revokeUserSessions(userId);

      return sendJson(res, 200, {
        success: true,
        message: `Removed ${target.role} account (${target.name}).`
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  server.middlewares.use('/api/admin/users', (req, res) => {
    if (req.method !== 'GET') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    const auth = getAuthenticatedSession(req);
    if (!auth || auth.user.role !== 'Admin') {
      return sendJson(res, 403, { success: false, error: 'Admin access required.' });
    }
    const users = loadUsersStore().map((u) => {
      const safe = sanitizeUser(u);
      const { email: _omitEmail, createdBy: _omitCreatedBy, ...nameOnly } = safe;
      return nameOnly;
    });
    const teacherUsers = users.filter((u) => u.role === 'Teacher');
    const teacherAccessCount = teacherUsers.filter((u) => u.status === 'active').length;
    const studentUsers = users.filter((u) => u.role === 'Student');
    const studentAccessCount = studentUsers.filter((u) => u.status === 'active').length;
    return sendJson(res, 200, {
      success: true,
      users,
      teacherTotalCount: teacherUsers.length,
      teacherAccessCount,
      studentTotalCount: studentUsers.length,
      studentAccessCount
    });
  });

  // ========================================================
  // 7. SELF-SERVICE CUSTOM PASSWORD UPDATE
  // ========================================================
  server.middlewares.use('/api/auth/change-password', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth) return sendJson(res, 401, { success: false, error: 'Authentication required.' });

      const body = await readJsonBody(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');

      if (!vault.verifyPassword(currentPassword, auth.user.passwordHash)) {
        return sendJson(res, 400, { success: false, error: 'Current password is incorrect.' });
      }

      const pwdErr = validatePassword(newPassword);
      if (pwdErr) return sendJson(res, 400, { success: false, error: pwdErr });

      const users = loadUsersStore();
      const idx = users.findIndex((u) => u.id === auth.user.id);
      if (idx === -1) return sendJson(res, 404, { success: false, error: 'User not found.' });

      users[idx] = {
        ...users[idx],
        passwordHash: vault.hashPassword(newPassword),
        updatedAt: new Date().toISOString()
      };
      saveUsersStore(users);

      return sendJson(res, 200, {
        success: true,
        message: 'Custom password updated in 6-bit Base64 encrypted format.'
      });
    } catch (e) {
      return sendJson(res, 400, { success: false, error: e.message });
    }
  });

  server.middlewares.use('/api/auth/logout', (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (auth) {
        const sessions = loadSessionsStore();
        delete sessions[auth.tokenHash];
        saveSessionsStore(sessions);
      }
      return sendJson(
        res,
        200,
        { success: true, message: 'Signed out and vault locked.' },
        { 'Set-Cookie': clearCookieHeader(req) }
      );
    } catch (e) {
      return sendJson(res, 500, { success: false, error: e.message });
    }
  });

  // ========================================================
  // 8. ROLE-SCOPED ENCRYPTED PORTAL DATA SYNC
  // ========================================================
  server.middlewares.use('/api/save-defaults', async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth) {
        return sendJson(res, 401, { success: false, error: 'Sign in required to save encrypted portal data.' });
      }

      const incoming = await readJsonBody(req);
      const existing = getOrSeedPortalData();

      let safePatch = incoming;
      if (auth.user.role === 'Teacher' || auth.user.role === 'Student') {
        const allowedKeys = auth.user.role === 'Student' ? STUDENT_WRITABLE_PORTAL_KEYS : TEACHER_WRITABLE_PORTAL_KEYS;
        safePatch = {};
        for (const key of allowedKeys) {
          if (Object.prototype.hasOwnProperty.call(incoming, key)) {
            safePatch[key] = incoming[key];
          }
        }
      }

      const merged = {
        ...existing,
        ...safePatch,
        savedAt: new Date().toISOString()
      };

      vault.encryptJson('portal-data', merged);

      return sendJson(res, 200, {
        success: true,
        message: 'Portal data encrypted with AES-256-GCM in encrypted-vault/',
        savedAt: merged.savedAt
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, error: e.message });
    }
  });

  server.middlewares.use('/api/get-defaults', (req, res) => {
    if (req.method !== 'GET') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth) {
        return sendJson(res, 401, { success: false, error: 'Sign in required to auto-decrypt portal data.' });
      }

      const data = getOrSeedPortalData();
      if (auth.user.role === 'Student') {
        const { adminUser: _omitAdmin, ...scopedData } = data;
        const uname = (auth.user.name || '').trim().toLowerCase();
        const ureg = (auth.user.regNo || '').trim().toUpperCase();
        const uemail = (auth.user.email || '').trim().toLowerCase();
        const allStudents = Array.isArray(data.students) ? data.students : [];
        const matched = allStudents.filter(
          (s) =>
            (ureg && (s.regNo || s.id || '').toUpperCase() === ureg) ||
            (uname && (s.name || '').trim().toLowerCase() === uname) ||
            (uemail && (s.email || '').trim().toLowerCase() === uemail)
        );
        const ownStudentList =
          matched.length > 0
            ? matched
            : [
                {
                  id: auth.user.regNo || auth.user.id,
                  regNo: auth.user.regNo || auth.user.id,
                  rollNo: auth.user.rollNo || '01',
                  session: auth.user.session || 'Fall 2026',
                  name: auth.user.name,
                  section: auth.user.assignedClass || 'Grade 10-A',
                  initials: (auth.user.name || 'ST').slice(0, 2).toUpperCase(),
                  attendance: 100,
                  score: 0,
                  growth: 0,
                  rank: '-',
                  status: 'On track',
                  exams: []
                }
              ];
        const allSubs = Array.isArray(data.studentSubmissions) ? data.studentSubmissions : [];
        const ownSubs = allSubs.filter(
          (sub) =>
            (ureg && (sub.studentRegNo || '').toUpperCase() === ureg) ||
            (uname && (sub.studentName || '').trim().toLowerCase() === uname)
        );
        const allMs = Array.isArray(data.studentMarksheets) ? data.studentMarksheets : [];
        const ownMs = allMs.filter(
          (m) =>
            m.releasedToStudent &&
            ((ureg && (m.studentRegNo || '').toUpperCase() === ureg) ||
              (uname && (m.studentName || '').trim().toLowerCase() === uname))
        );
        return sendJson(res, 200, {
          success: true,
          data: {
            ...scopedData,
            students: ownStudentList,
            studentSubmissions: ownSubs,
            studentMarksheets: ownMs,
            workspace: 'student'
          }
        });
      }
      if (auth.user.role === 'Teacher') {
        const { adminUser: _omitAdmin, ...scopedData } = data;
        return sendJson(res, 200, {
          success: true,
          data: {
            ...scopedData,
            workspace: 'teacher'
          }
        });
      }

      return sendJson(res, 200, {
        success: true,
        data,
        vault: vault.getVaultStatus()
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, error: e.message });
    }
  });

  server.middlewares.use('/api/reset-defaults', (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    try {
      const auth = getAuthenticatedSession(req);
      if (!auth || auth.user.role !== 'Admin') {
        return sendJson(res, 403, { success: false, error: 'Admin access required to reset portal defaults.' });
      }

      const seed = loadFactorySeed();
      const resetPayload = { ...seed, savedAt: new Date().toISOString() };
      vault.encryptJson('portal-data', resetPayload);

      return sendJson(res, 200, {
        success: true,
        data: resetPayload,
        message: 'Portal defaults restored and re-encrypted in vault.'
      });
    } catch (e) {
      return sendJson(res, 500, { success: false, error: e.message });
    }
  });

  server.middlewares.use('/api/vault/status', (req, res) => {
    if (req.method !== 'GET') return sendJson(res, 405, { success: false, error: 'Method not allowed' });
    const auth = getAuthenticatedSession(req);
    if (!auth || auth.user.role !== 'Admin') {
      return sendJson(res, 403, { success: false, error: 'Admin access required.' });
    }
    return sendJson(res, 200, {
      success: true,
      vault: vault.getVaultStatus()
    });
  });

  // ========================================================
  // 9. STANDALONE DESKTOP APP WINDOW LAUNCHER
  // ========================================================
  server.middlewares.use('/api/open-app-window', (req, res) => {
    try {
      const host = req.headers.host || 'localhost:5173';
      const baseOrigin = `http://${host}`;
      let url = `${baseOrigin}/`;
      const parsedUrl = new URL(req.url, baseOrigin);
      const targetHash = parsedUrl.searchParams.get('hash');
      if (targetHash) {
        url += `#${targetHash}`;
      }

      const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
      const edgePath64 = 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe';
      const resolvedEdge = fs.existsSync(edgePath)
        ? edgePath
        : fs.existsSync(edgePath64)
        ? edgePath64
        : null;

      if (resolvedEdge) {
        spawn(resolvedEdge, [`--app=${url}`], { detached: true, stdio: 'ignore' }).unref();
        return sendJson(res, 200, { success: true, message: 'Launched in special app window' });
      }
      spawn('cmd.exe', ['/c', 'start', url], { detached: true, stdio: 'ignore' }).unref();
      return sendJson(res, 200, { success: true, message: 'Launched in browser' });
    } catch (e) {
      return sendJson(res, 500, { success: false, error: e.message });
    }
  });
}
