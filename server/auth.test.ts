import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canOwnerTransitionStatus,
  hashServerPassword,
  isStrongServerPassword,
  isValidImageUrl,
  signAdminToken,
  verifyAdminToken,
  verifyPlaintextTimingSafe,
  verifyServerPassword,
} from './auth.ts';

test('scrypt server password hashing and verification work securely', async () => {
  const hash = await hashServerPassword('ExamplePass2026!');
  assert.ok(hash.startsWith('scrypt$'));
  assert.equal(await verifyServerPassword('ExamplePass2026!', hash), true);
  assert.equal(await verifyServerPassword('WrongPass2026!', hash), false);
  assert.equal(await verifyServerPassword('ExamplePass2026!', 'invalid-hash'), false);
});

test('verifyPlaintextTimingSafe checks env credentials accurately', () => {
  assert.equal(verifyPlaintextTimingSafe('SecretAlpha1!', 'SecretAlpha1!'), true);
  assert.equal(verifyPlaintextTimingSafe('SecretAlpha2!', 'SecretAlpha1!'), false);
  assert.equal(verifyPlaintextTimingSafe('', 'SecretAlpha1!'), false);
});

test('HMAC-SHA256 admin session token signing and verification reject tampering and expiry', () => {
  const secret = 'test-hmac-secret-0123456789abcdef';
  const token = signAdminToken('elow9020@gmail.com', secret, 60_000);
  const payload = verifyAdminToken(token, secret);
  assert.ok(payload);
  assert.equal(payload.email, 'elow9020@gmail.com');
  assert.equal(payload.role, 'admin');

  // Tampered payload
  const [body, sig] = token.split('.');
  assert.equal(verifyAdminToken(`${body}x.${sig}`, secret), null);
  assert.equal(verifyAdminToken(token, 'wrong-secret'), null);

  // Expired token
  const expired = signAdminToken('elow9020@gmail.com', secret, -1000);
  assert.equal(verifyAdminToken(expired, secret), null);
});

test('isStrongServerPassword, isValidImageUrl, and canOwnerTransitionStatus enforce rules', () => {
  assert.equal(isStrongServerPassword('weak', 'elow9020@gmail.com'), false);
  assert.equal(isStrongServerPassword('elow9020Pass1', 'elow9020@gmail.com'), false);
  assert.equal(isStrongServerPassword('ValidPass99!', 'elow9020@gmail.com'), true);

  assert.equal(isValidImageUrl('/src/assets/images/car.jpg'), true);
  assert.equal(isValidImageUrl('https://cdn.example.com/car.jpg'), true);
  assert.equal(isValidImageUrl('data:image/jpeg;base64,/9j/4AAQ'), true);
  assert.equal(isValidImageUrl('javascript:alert(1)'), false);
  assert.equal(isValidImageUrl('data:text/html,<script>alert(1)</script>'), false);

  assert.equal(canOwnerTransitionStatus('active', 'sold'), true);
  assert.equal(canOwnerTransitionStatus('active', 'archived'), true);
  assert.equal(canOwnerTransitionStatus('pending', 'sold'), false);
  assert.equal(canOwnerTransitionStatus('pending', 'archived'), false);
  assert.equal(canOwnerTransitionStatus('rejected', 'sold'), false);
  assert.equal(canOwnerTransitionStatus('archived', 'sold'), false);
});
