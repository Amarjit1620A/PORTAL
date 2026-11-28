import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Parses .env and .env.local files into a plain lookup object without
 * mutating or overwriting already-set environment variables.
 */
export function loadEnvConfig(rootDir) {
  const envMap = {};
  const candidates = ['.env', '.env.local'];

  for (const filename of candidates) {
    const filePath = path.join(rootDir, filename);
    if (!fs.existsSync(filePath)) continue;

    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx === -1) continue;
        const key = line.slice(0, eqIdx).trim();
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"')) ||
          (val.startsWith("'") && val.endsWith("'"))
        ) {
          val = val.slice(1, -1);
        }
        if (key) envMap[key] = val;
      }
    } catch {
      // Ignore malformed env file lines safely
    }
  }

  return {
    ...envMap,
    ...Object.fromEntries(
      Object.entries(process.env).filter(([, v]) => v !== undefined)
    )
  };
}

/**
 * Manages the AES-256-GCM encrypted local vault folder on disk.
 * Automatically generates/loads the master key and auto-decrypts .enc files.
 */
export class EncryptedVault {
  constructor(rootDir) {
    this.rootDir = rootDir;
    const env = loadEnvConfig(rootDir);
    const configuredDir = env.VAULT_DIR || 'encrypted-vault';
    this.vaultDir = path.isAbsolute(configuredDir)
      ? configuredDir
      : path.resolve(rootDir, configuredDir);
    this.keyFilePath = path.join(this.vaultDir, '.vault.key');
    this.masterKey = null;
    this.ensureInitialized();
  }

  ensureInitialized() {
    if (!fs.existsSync(this.vaultDir)) {
      fs.mkdirSync(this.vaultDir, { recursive: true });
    }

    const readmePath = path.join(this.vaultDir, 'README.txt');
    if (!fs.existsSync(readmePath)) {
      fs.writeFileSync(
        readmePath,
        [
          'GLOBAL IALSD PORTAL - ENCRYPTED LOCAL VAULT',
          '==============================================',
          'All portal records, user accounts, passwords (scrypt hashed),',
          'email API/SMTP credentials, OTP tokens, and sessions are encrypted',
          'using AES-256-GCM inside the *.enc files in this folder.',
          '',
          'Do not delete .vault.key or existing .enc files cannot be auto-decrypted.',
        ].join('\n'),
        'utf-8'
      );
    }

    if (!fs.existsSync(this.keyFilePath)) {
      const keyMaterial = {
        v: 1,
        alg: 'AES-256-GCM-HKDF-SHA256',
        createdAt: new Date().toISOString(),
        key: crypto.randomBytes(32).toString('base64')
      };
      fs.writeFileSync(this.keyFilePath, JSON.stringify(keyMaterial, null, 2), {
        encoding: 'utf-8',
        mode: 0o600
      });
    }

    const rawKey = JSON.parse(fs.readFileSync(this.keyFilePath, 'utf-8'));
    this.masterKey = Buffer.from(rawKey.key, 'base64');
    if (this.masterKey.length !== 32) {
      throw new Error('Invalid vault master key length.');
    }
  }

  deriveFileKey(fileName) {
    return Buffer.from(
      crypto.hkdfSync(
        'sha256',
        this.masterKey,
        Buffer.from('aster-portal-vault-salt-v1', 'utf-8'),
        Buffer.from(`aster-vault-file:${fileName}`, 'utf-8'),
        32
      )
    );
  }

  getEncPath(fileName) {
    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return path.join(this.vaultDir, `${safeName}.enc`);
  }

  exists(fileName) {
    return fs.existsSync(this.getEncPath(fileName));
  }

  encryptJson(fileName, payload) {
    this.ensureInitialized();
    const filePath = this.getEncPath(fileName);
    const key = this.deriveFileKey(fileName);
    const iv = crypto.randomBytes(12);
    const aad = Buffer.from(`aster-vault-v1:${fileName}`, 'utf-8');

    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(aad);

    const plaintext = Buffer.from(JSON.stringify(payload), 'utf-8');
    const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const tag = cipher.getAuthTag();

    const envelope = {
      v: 1,
      alg: 'AES-256-GCM',
      iv: iv.toString('base64'),
      tag: tag.toString('base64'),
      ciphertext: encrypted.toString('base64'),
      updatedAt: new Date().toISOString()
    };

    const serialized = JSON.stringify(envelope, null, 2);
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    try {
      fs.writeFileSync(tmpPath, serialized, { encoding: 'utf-8', mode: 0o600 });
      fs.renameSync(tmpPath, filePath);
    } catch {
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // Ignore cleanup errors
      }
      fs.writeFileSync(filePath, serialized, { encoding: 'utf-8', mode: 0o600 });
    }

    return envelope.updatedAt;
  }

  decryptJson(fileName, fallbackValue = null) {
    this.ensureInitialized();
    const filePath = this.getEncPath(fileName);
    if (!fs.existsSync(filePath)) {
      return fallbackValue;
    }

    const raw = fs.readFileSync(filePath, 'utf-8');
    const envelope = JSON.parse(raw);
    if (!envelope || envelope.alg !== 'AES-256-GCM' || !envelope.ciphertext) {
      throw new Error(`Invalid encrypted envelope for ${fileName}`);
    }

    const key = this.deriveFileKey(fileName);
    const iv = Buffer.from(envelope.iv, 'base64');
    const tag = Buffer.from(envelope.tag, 'base64');
    const ciphertext = Buffer.from(envelope.ciphertext, 'base64');
    const aad = Buffer.from(`aster-vault-v1:${fileName}`, 'utf-8');

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAAD(aad);
    decipher.setAuthTag(tag);

    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return JSON.parse(decrypted.toString('utf-8'));
  }

  getVaultStatus() {
    this.ensureInitialized();
    const trackedNames = [
      'portal-data',
      'users',
      'email-provider',
      'otp-tokens',
      'sessions'
    ];

    const files = trackedNames.map((name) => {
      const p = this.getEncPath(name);
      if (!fs.existsSync(p)) {
        return { name: `${name}.enc`, exists: false, sizeBytes: 0, updatedAt: null };
      }
      const stat = fs.statSync(p);
      let updatedAt = stat.mtime.toISOString();
      try {
        const meta = JSON.parse(fs.readFileSync(p, 'utf-8'));
        if (meta.updatedAt) updatedAt = meta.updatedAt;
      } catch {
        // Keep mtime fallback
      }
      return {
        name: `${name}.enc`,
        exists: true,
        sizeBytes: stat.size,
        updatedAt
      };
    });

    return {
      algorithm: 'AES-256-GCM + HKDF-SHA256',
      passwordHashing: 'scrypt 512-bit (6-bit Base64 encoded)',
      encodingFormat: '6-bit Base64 Armored',
      vaultFolder: path.basename(this.vaultDir),
      autoDecryptReady: fs.existsSync(this.keyFilePath),
      files
    };
  }

  hashPassword(password) {
    const salt = crypto.randomBytes(16);
    const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    // Store salt and derived key in 6-bit Base64 armor
    return `scrypt6b$${salt.toString('base64')}$${derived.toString('base64')}`;
  }

  verifyPassword(password, storedHash) {
    if (!storedHash || typeof storedHash !== 'string') return false;
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;

    const [scheme, saltRaw, digestRaw] = parts;
    if (scheme === 'scrypt6b') {
      const salt = Buffer.from(saltRaw, 'base64');
      const expected = Buffer.from(digestRaw, 'base64');
      const actual = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
      if (expected.length !== actual.length) return false;
      return crypto.timingSafeEqual(expected, actual);
    }

    if (scheme === 'scrypt') {
      const expected = Buffer.from(digestRaw, 'hex');
      const actual = crypto.scryptSync(password, saltRaw, 64, { N: 16384, r: 8, p: 1 });
      if (expected.length !== actual.length) return false;
      return crypto.timingSafeEqual(expected, actual);
    }

    return false;
  }

  generateNumericOtp() {
    return crypto.randomInt(100000, 1000000).toString();
  }

  hashOtp(email, purpose, otp, salt) {
    return crypto
      .createHmac('sha256', this.masterKey)
      .update(`${email}:${purpose}:${salt}:${otp}`)
      .digest('hex');
  }

  verifyOtpHash(email, purpose, otp, salt, expectedHex) {
    const actualHex = this.hashOtp(email, purpose, otp, salt);
    const a = Buffer.from(actualHex, 'hex');
    const b = Buffer.from(expectedHex, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  generateSessionToken() {
    return crypto.randomBytes(32).toString('base64url');
  }

  hashToken(token) {
    return crypto.createHash('sha256').update(String(token || '')).digest('hex');
  }

  /**
   * Signs a short-lived single-use action token (e.g. after OTP verification
   * so user can proceed to set their custom password securely).
   */
  signActionToken(payload, ttlMs = 15 * 60 * 1000) {
    const body = {
      ...payload,
      nonce: crypto.randomBytes(12).toString('base64url'),
      exp: Date.now() + ttlMs
    };
    const encoded = Buffer.from(JSON.stringify(body), 'utf-8').toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.masterKey)
      .update(`action-v1:${encoded}`)
      .digest('base64url');
    return `${encoded}.${sig}`;
  }

  verifyActionToken(token, expectedAction) {
    if (!token || typeof token !== 'string' || !token.includes('.')) return null;
    const [encoded, sig] = token.split('.');
    if (!encoded || !sig) return null;

    const expectedSig = crypto
      .createHmac('sha256', this.masterKey)
      .update(`action-v1:${encoded}`)
      .digest('base64url');

    const a = Buffer.from(sig, 'utf-8');
    const b = Buffer.from(expectedSig, 'utf-8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
      if (!parsed || parsed.action !== expectedAction) return null;
      if (!parsed.exp || parsed.exp <= Date.now()) return null;
      return parsed;
    } catch {
      return null;
    }
  }
}
