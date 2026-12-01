import crypto from 'node:crypto';
import { promisify } from 'node:util';
import type { ListingStatus } from '../src/types/car.ts';

const scryptAsync = promisify(crypto.scrypt);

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
]);

export async function hashServerPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
}

export async function verifyServerPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, saltHex, hashHex] = parts;
  if (!saltHex || !hashHex) return false;
  try {
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const derived = (await scryptAsync(password, salt, expected.length)) as Buffer;
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyPlaintextTimingSafe(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export interface AdminTokenPayload {
  sub: string;
  email: string;
  role: 'admin';
  iat: number;
  exp: number;
}

export function signAdminToken(
  email: string,
  secret: string,
  ttlMs = 12 * 60 * 60 * 1000
): string {
  const now = Date.now();
  const payload: AdminTokenPayload = {
    sub: 'user-admin-1',
    email: email.trim().toLowerCase(),
    role: 'admin',
    iat: now,
    exp: now + ttlMs,
  };
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');
  return `${headerB64}.${payloadB64}.${sig}`;
}

export function verifyAdminToken(token: string, secret: string): AdminTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  if (!headerB64 || !payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as Partial<AdminTokenPayload>;
    if (
      parsed.role !== 'admin' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.sub !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (parsed.exp <= Date.now()) return null;
    return parsed as AdminTokenPayload;
  } catch {
    return null;
  }
}

export function isStrongServerPassword(password: string, email?: string): boolean {
  if (password.length < 8 || password.length > 128) return false;
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return false;
  }
  const normalized = password.toLowerCase();
  if (COMMON_PASSWORDS.has(normalized)) return false;
  const emailLocal = email ? email.split('@')[0]?.trim().toLowerCase() : '';
  if (emailLocal && emailLocal.length >= 3 && normalized.includes(emailLocal)) {
    return false;
  }
  return true;
}

export function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) {
    return !trimmed.includes('..');
  }
  if (/^data:image\/(jpeg|jpg|png|webp|gif|avif);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 4_000_000;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function canOwnerTransitionStatus(
  currentStatus: ListingStatus,
  nextStatus: ListingStatus
): boolean {
  // Owners can only mark an already-approved active listing as sold or archived.
  // Promoting a pending/rejected/archived listing back to active requires admin approval.
  return currentStatus === 'active' && (nextStatus === 'sold' || nextStatus === 'archived');
}
