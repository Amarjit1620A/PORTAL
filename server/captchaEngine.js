import crypto from 'node:crypto';

const CAPTCHA_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CAPTCHA_LENGTH = 6;
const CAPTCHA_TTL_MS = 5 * 60 * 1000;
const MAX_ACTIVE_CAPTCHAS = 1000;

const PALETTE = [
  '#1d4ed8',
  '#7c3aed',
  '#be123c',
  '#047857',
  '#b45309',
  '#0f766e'
];

function hashChallenge(code, captchaId) {
  return crypto
    .createHash('sha256')
    .update(`${String(code).trim().toUpperCase()}:${captchaId}`)
    .digest();
}

function buildCaptchaSvg(code) {
  const width = 196;
  const height = 56;
  const chars = code.split('');

  const waveLines = Array.from({ length: 4 }, (_, idx) => {
    const y1 = 10 + crypto.randomInt(0, height - 20);
    const y2 = 10 + crypto.randomInt(0, height - 20);
    const cx1 = 35 + crypto.randomInt(0, 45);
    const cy1 = 4 + crypto.randomInt(0, height - 8);
    const cx2 = 110 + crypto.randomInt(0, 50);
    const cy2 = 4 + crypto.randomInt(0, height - 8);
    const color = PALETTE[(idx + crypto.randomInt(0, PALETTE.length)) % PALETTE.length];
    return `<path d="M 4 ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${width - 4} ${y2}" fill="none" stroke="${color}" stroke-width="1.4" stroke-opacity="0.32" />`;
  }).join('');

  const dots = Array.from({ length: 18 }, (_, idx) => {
    const cx = 6 + crypto.randomInt(0, width - 12);
    const cy = 6 + crypto.randomInt(0, height - 12);
    const r = 1 + (idx % 2) * 0.6;
    const color = PALETTE[idx % PALETTE.length];
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" fill-opacity="0.28" />`;
  }).join('');

  const glyphs = chars
    .map((ch, idx) => {
      const x = 22 + idx * 28 + crypto.randomInt(-2, 3);
      const y = 36 + crypto.randomInt(-4, 5);
      const rot = crypto.randomInt(-15, 16);
      const color = PALETTE[crypto.randomInt(0, PALETTE.length)];
      return `<text x="${x}" y="${y}" fill="${color}" font-family="'Segoe UI', Arial, sans-serif" font-size="25" font-weight="800" letter-spacing="1" transform="rotate(${rot} ${x} ${y})">${ch}</text>`;
    })
    .join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Human verification code">`,
    '<defs>',
    '<linearGradient id="capBg" x1="0" y1="0" x2="1" y2="1">',
    '<stop offset="0%" stop-color="#f8fafc"/>',
    '<stop offset="100%" stop-color="#eef2ff"/>',
    '</linearGradient>',
    '</defs>',
    `<rect width="${width}" height="${height}" rx="10" fill="url(#capBg)"/>`,
    '<path d="M0 18 H196 M0 38 H196 M48 0 V56 M98 0 V56 M148 0 V56" stroke="#cbd5e1" stroke-width="0.6" stroke-opacity="0.5"/>',
    waveLines,
    dots,
    glyphs,
    '</svg>'
  ].join('');
}

export class CaptchaManager {
  constructor() {
    this.challenges = new Map();
  }

  pruneExpired() {
    const now = Date.now();
    for (const [id, entry] of this.challenges.entries()) {
      if (entry.expiresAt <= now) {
        this.challenges.delete(id);
      }
    }
    while (this.challenges.size >= MAX_ACTIVE_CAPTCHAS) {
      const oldestKey = this.challenges.keys().next().value;
      if (!oldestKey) break;
      this.challenges.delete(oldestKey);
    }
  }

  createChallenge() {
    this.pruneExpired();

    let code = '';
    for (let i = 0; i < CAPTCHA_LENGTH; i += 1) {
      code += CAPTCHA_ALPHABET[crypto.randomInt(0, CAPTCHA_ALPHABET.length)];
    }

    const captchaId = crypto.randomUUID();
    this.challenges.set(captchaId, {
      answerHash: hashChallenge(code, captchaId),
      expiresAt: Date.now() + CAPTCHA_TTL_MS
    });

    const svg = buildCaptchaSvg(code);
    const svgDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;

    return {
      captchaId,
      svgDataUrl,
      expiresInSec: Math.floor(CAPTCHA_TTL_MS / 1000)
    };
  }

  verifyChallenge({ captchaId, captchaAnswer }) {
    const id = String(captchaId || '').trim();
    const answer = String(captchaAnswer || '').trim().toUpperCase();

    if (!id || !answer) {
      return {
        valid: false,
        error: 'Enter the human verification CAPTCHA text/numbers.'
      };
    }

    const entry = this.challenges.get(id);
    // Single-use: consume immediately to prevent replay attacks
    if (id) {
      this.challenges.delete(id);
    }

    if (!entry || entry.expiresAt <= Date.now()) {
      return {
        valid: false,
        error: 'CAPTCHA expired. Enter the new verification code shown.'
      };
    }

    const candidateHash = hashChallenge(answer, id);
    if (
      candidateHash.length !== entry.answerHash.length ||
      !crypto.timingSafeEqual(candidateHash, entry.answerHash)
    ) {
      return {
        valid: false,
        error: 'CAPTCHA verification did not match. Try the new code.'
      };
    }

    return { valid: true };
  }
}
