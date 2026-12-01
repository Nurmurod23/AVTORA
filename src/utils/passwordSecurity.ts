const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'qwertyuiop',
  'letmein123',
  'welcome123',
  'admin123',
  'avtora123',
  'uzbekistan',
  'tashkent123',
  'iloveyou1',
  'abc12345',
  'passw0rd',
]);

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  checks: {
    minLength: boolean;
    hasLower: boolean;
    hasUpper: boolean;
    hasDigit: boolean;
    hasSymbol: boolean;
    notCommon: boolean;
    notEmail: boolean;
  };
  isAcceptable: boolean;
}

export function evaluatePasswordStrength(
  password: string,
  email?: string
): PasswordStrengthResult {
  const normalized = password.toLowerCase();
  const emailLocal = email ? email.split('@')[0]?.trim().toLowerCase() : '';

  const checks = {
    minLength: password.length >= 8 && password.length <= 128,
    hasLower: /[a-z]/.test(password),
    hasUpper: /[A-Z]/.test(password),
    hasDigit: /\d/.test(password),
    hasSymbol: /[^a-zA-Z0-9\s]/.test(password),
    notCommon: !COMMON_PASSWORDS.has(normalized),
    notEmail: !emailLocal || emailLocal.length < 3 || !normalized.includes(emailLocal),
  };

  let rawPoints = 0;
  if (checks.minLength) rawPoints += 1;
  if (checks.hasLower && checks.hasUpper) rawPoints += 1;
  if (checks.hasDigit) rawPoints += 1;
  if (checks.hasSymbol || password.length >= 12) rawPoints += 1;

  const isAcceptable =
    checks.minLength &&
    checks.hasLower &&
    checks.hasUpper &&
    checks.hasDigit &&
    checks.notCommon &&
    checks.notEmail;

  const score = (
    password.length === 0
      ? 0
      : !checks.notCommon || !checks.notEmail
        ? 1
        : Math.min(4, Math.max(1, rawPoints))
  ) as 0 | 1 | 2 | 3 | 4;

  const labels: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: 'Kiritilmagan',
    1: 'Juda zaif',
    2: 'Zaif',
    3: "O'rtacha",
    4: 'Kuchli',
  };

  return {
    score,
    label: labels[score],
    checks,
    isAcceptable,
  };
}

function getCryptoApi(): Crypto {
  if (typeof globalThis !== 'undefined' && globalThis.crypto) {
    return globalThis.crypto;
  }
  throw new Error('Web Crypto API mavjud emas');
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function generateSecureOtpCode(): string {
  const cryptoApi = getCryptoApi();
  const buf = new Uint32Array(1);
  // Rejection sampling to avoid modulo bias on 6-digit codes
  const limit = Math.floor(0xffffffff / 900000) * 900000;
  let value = 0;
  do {
    cryptoApi.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return String(100000 + (value % 900000));
}

export function generateSecureToken(byteLength = 32): string {
  const cryptoApi = getCryptoApi();
  const bytes = new Uint8Array(byteLength);
  cryptoApi.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function sha256Hex(input: string): Promise<string> {
  const cryptoApi = getCryptoApi();
  const encoded = new TextEncoder().encode(input);
  const digest = await cryptoApi.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPasswordPBKDF2(
  password: string,
  saltHex?: string
): Promise<string> {
  const cryptoApi = getCryptoApi();
  const saltBytes = saltHex ? hexToBytes(saltHex) : cryptoApi.getRandomValues(new Uint8Array(16));
  const usedSaltHex = saltHex || bytesToHex(saltBytes);
  const keyMaterial = await cryptoApi.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const iterations = 100000;
  const bits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const hashHex = bytesToHex(new Uint8Array(bits));
  return `pbkdf2_sha256$${iterations}$${usedSaltHex}$${hashHex}`;
}

export async function verifyPasswordPBKDF2(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const [, iterStr, saltHex, expectedHex] = parts;
  const iterations = Number(iterStr);
  if (!Number.isFinite(iterations) || iterations < 10000 || !saltHex || !expectedHex) {
    return false;
  }
  const cryptoApi = getCryptoApi();
  const saltBytes = hexToBytes(saltHex);
  const keyMaterial = await cryptoApi.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await cryptoApi.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  const actualHex = bytesToHex(new Uint8Array(bits));
  return constantTimeEqual(actualHex, expectedHex);
}

export interface RateLimitEntry {
  count: number;
  windowStart: number;
  lockedUntil: number;
}

export function evaluateRateLimit(
  entry: RateLimitEntry | undefined,
  options: { maxAttempts: number; windowMs: number; lockoutMs: number; now?: number }
): { allowed: boolean; remainingSeconds: number } {
  const now = options.now ?? Date.now();
  if (!entry) return { allowed: true, remainingSeconds: 0 };
  if (entry.lockedUntil > now) {
    return {
      allowed: false,
      remainingSeconds: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
    };
  }
  if (entry.lockedUntil > 0 && entry.lockedUntil <= now) {
    return { allowed: true, remainingSeconds: 0 };
  }
  if (now - entry.windowStart > options.windowMs) {
    return { allowed: true, remainingSeconds: 0 };
  }
  if (entry.count >= options.maxAttempts) {
    return {
      allowed: false,
      remainingSeconds: Math.max(1, Math.ceil(options.lockoutMs / 1000)),
    };
  }
  return { allowed: true, remainingSeconds: 0 };
}

export function recordRateLimitFailure(
  entry: RateLimitEntry | undefined,
  options: { maxAttempts: number; windowMs: number; lockoutMs: number; now?: number }
): RateLimitEntry {
  const now = options.now ?? Date.now();
  const expiredLockout = Boolean(entry && entry.lockedUntil > 0 && entry.lockedUntil <= now);
  if (!entry || now - entry.windowStart > options.windowMs || expiredLockout) {
    const nextCount = 1;
    return {
      count: nextCount,
      windowStart: now,
      lockedUntil: nextCount >= options.maxAttempts ? now + options.lockoutMs : 0,
    };
  }
  const nextCount = entry.count + 1;
  return {
    count: nextCount,
    windowStart: entry.windowStart,
    lockedUntil: nextCount >= options.maxAttempts ? now + options.lockoutMs : entry.lockedUntil,
  };
}
