import { gcm } from '@noble/ciphers/aes.js';
import {
  bytesToUtf8,
  utf8ToBytes,
  randomBytes
} from '@noble/ciphers/utils.js';

const CLIENT_KEY_STORAGE = 'aster_client_vault_key_v1';
const ENCRYPTED_PORTAL_CACHE_KEY = 'aster_portal_cache_enc_v1';

const LEGACY_PLAINTEXT_KEYS = [
  'portal_master_default',
  'portal_courses',
  'portal_sections',
  'portal_students',
  'portal_teachers',
  'portal_departments',
  'portal_branding',
  'portal_timetable',
  'portal_timetables_by_section',
  'portal_term',
  'portal_term_widget',
  'portal_announcements',
  'portal_upcoming_notice',
  'portal_primary_color',
  'portal_admin_user',
  'portal_teacher_user',
  'portal_workspace',
  'portal_last_active_nav'
];

// 6-bit Base64 helpers (works across all browser contexts)
function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function getOrCreateClientKey() {
  try {
    const existing = localStorage.getItem(CLIENT_KEY_STORAGE);
    if (existing) {
      if (/^[0-9a-f]{64}$/i.test(existing)) {
        const bytes = new Uint8Array(32);
        for (let i = 0; i < 32; i++) {
          bytes[i] = parseInt(existing.slice(i * 2, i * 2 + 2), 16);
        }
        localStorage.setItem(CLIENT_KEY_STORAGE, bytesToBase64(bytes));
        return bytes;
      }
      const decoded = base64ToBytes(existing);
      if (decoded.length === 32) return decoded;
    }
    const keyBytes = randomBytes(32);
    localStorage.setItem(CLIENT_KEY_STORAGE, bytesToBase64(keyBytes));
    return keyBytes;
  } catch {
    return randomBytes(32);
  }
}

export function encryptLocalJson(storageKey, value) {
  try {
    const key = getOrCreateClientKey();
    const nonce = randomBytes(12);
    const aad = utf8ToBytes(`aster-client-v1:${storageKey}`);
    const plaintext = utf8ToBytes(JSON.stringify(value));
    const sealed = gcm(key, nonce, aad).encrypt(plaintext);
    const envelope = {
      v: 2,
      alg: 'AES-256-GCM',
      enc: '6-bit-base64',
      iv: bytesToBase64(nonce),
      ct: bytesToBase64(sealed)
    };
    localStorage.setItem(storageKey, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function decryptLocalJson(storageKey, fallback = null) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const envelope = JSON.parse(raw);
    if (!envelope || envelope.alg !== 'AES-256-GCM' || !envelope.iv || !envelope.ct) {
      return fallback;
    }
    const key = getOrCreateClientKey();
    const isBase64 = envelope.enc === '6-bit-base64' || envelope.v === 2;
    const nonce = isBase64
      ? base64ToBytes(envelope.iv)
      : Uint8Array.from(envelope.iv.match(/.{2}/g).map((h) => parseInt(h, 16)));
    const sealed = isBase64
      ? base64ToBytes(envelope.ct)
      : Uint8Array.from(envelope.ct.match(/.{2}/g).map((h) => parseInt(h, 16)));
    const aad = utf8ToBytes(`aster-client-v1:${storageKey}`);
    const decrypted = gcm(key, nonce, aad).decrypt(sealed);
    return JSON.parse(bytesToUtf8(decrypted));
  } catch {
    return fallback;
  }
}

export function clearLegacyPlaintextPortalStorage() {
  try {
    for (const k of LEGACY_PLAINTEXT_KEYS) {
      localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function saveEncryptedPortalCache(userId, payload) {
  if (!userId || !payload) return;
  clearLegacyPlaintextPortalStorage();
  encryptLocalJson(`${ENCRYPTED_PORTAL_CACHE_KEY}_${userId}`, payload);
}

export function loadEncryptedPortalCache(userId) {
  if (!userId) return null;
  return decryptLocalJson(`${ENCRYPTED_PORTAL_CACHE_KEY}_${userId}`, null);
}

export function clearEncryptedPortalCache(userId) {
  try {
    clearLegacyPlaintextPortalStorage();
    if (userId) {
      localStorage.removeItem(`${ENCRYPTED_PORTAL_CACHE_KEY}_${userId}`);
    }
  } catch {
    // Ignore
  }
}
