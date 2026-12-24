import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SALT_HEX_REGEX = /^[0-9a-f]{32}$/i;
const HASH_HEX_REGEX = /^[0-9a-f]{128}$/i;
const KEY_LENGTH = 64;

export function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(plain, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  if (typeof plain !== 'string' || typeof stored !== 'string') {
    return false;
  }

  const parts = stored.split(':');
  if (parts.length !== 2) {
    return false;
  }

  const [saltHex, hashHex] = parts;
  if (!SALT_HEX_REGEX.test(saltHex) || !HASH_HEX_REGEX.test(hashHex)) {
    return false;
  }

  const expected = Buffer.from(hashHex, 'hex');
  if (expected.length !== KEY_LENGTH) {
    return false;
  }

  const derived = scryptSync(plain, saltHex, KEY_LENGTH);
  if (derived.length !== expected.length) {
    return false;
  }

  return timingSafeEqual(derived, expected);
}
