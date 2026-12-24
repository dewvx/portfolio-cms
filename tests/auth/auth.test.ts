import { randomBytes, scryptSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '@/server/auth/password';
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  signSessionToken,
  verifySessionToken,
  type AdminSessionPayload,
} from '@/server/auth/session-token';

const SECRET = 'super-secret-session-key-123456';

function createSeedStyleHash(plain: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

describe('password hashing', () => {
  it('produces unique salts matching seed format and verifies accurately', () => {
    const first = hashPassword('correct-horse-battery-staple');
    const second = hashPassword('correct-horse-battery-staple');

    expect(first).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(second).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(first).not.toBe(second);

    expect(verifyPassword('correct-horse-battery-staple', first)).toBe(true);
    expect(verifyPassword('wrong-password', first)).toBe(false);
  });

  it('verifies hashes produced by prisma/seed.ts format', () => {
    const seededHash = createSeedStyleHash('admin1234');
    expect(verifyPassword('admin1234', seededHash)).toBe(true);
    expect(verifyPassword('admin1235', seededHash)).toBe(false);
  });

  it('returns false cleanly on malformed stored hashes', () => {
    expect(verifyPassword('admin1234', '')).toBe(false);
    expect(verifyPassword('admin1234', 'not-a-hash')).toBe(false);
    expect(verifyPassword('admin1234', 'abcd:1234')).toBe(false);
    expect(verifyPassword('admin1234', `${'a'.repeat(32)}:${'z'.repeat(128)}`)).toBe(false);
    expect(verifyPassword('admin1234', `${'a'.repeat(32)}:${'b'.repeat(126)}`)).toBe(false);
    expect(verifyPassword('admin1234', `${'a'.repeat(32)}:${'b'.repeat(128)}:extra`)).toBe(false);
  });
});

describe('web crypto session tokens', () => {
  const nowSec = Math.floor(Date.now() / 1000);
  const samplePayload: AdminSessionPayload = {
    sub: 'admin_cuid_123',
    email: 'admin@portfolio.local',
    exp: nowSec + SESSION_TTL_SECONDS,
  };

  it('exports expected cookie constants', () => {
    expect(SESSION_COOKIE_NAME).toBe('portfolio_admin_session');
    expect(SESSION_TTL_SECONDS).toBe(7 * 24 * 60 * 60);
  });

  it('round-trips a valid signed payload', async () => {
    const token = await signSessionToken(samplePayload, SECRET);
    const verified = await verifySessionToken(token, SECRET, nowSec * 1000);
    expect(verified).toEqual(samplePayload);
  });

  it('rejects tampered signature', async () => {
    const token = await signSessionToken(samplePayload, SECRET);
    const [payloadPart, sigPart] = token.split('.');
    const flippedFirstChar = sigPart[0] === 'A' ? 'B' : 'A';
    const tampered = `${payloadPart}.${flippedFirstChar}${sigPart.slice(1)}`;

    expect(await verifySessionToken(tampered, SECRET, nowSec * 1000)).toBeNull();
  });

  it('rejects non-canonical base64url trailing bits in signature', async () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const token = await signSessionToken(samplePayload, SECRET);
    const [payloadPart, sigPart] = token.split('.');
    const lastCharIndex = alphabet.indexOf(sigPart[sigPart.length - 1]);
    expect(lastCharIndex).toBeGreaterThanOrEqual(0);
    // Flip bit 0 of the 2 unused trailing bits in a 43-char (258-bit) SHA-256 base64url signature
    const nonCanonicalLastChar = alphabet[lastCharIndex ^ 1];
    const nonCanonicalToken = `${payloadPart}.${sigPart.slice(0, -1)}${nonCanonicalLastChar}`;

    expect(nonCanonicalToken).not.toBe(token);
    expect(await verifySessionToken(nonCanonicalToken, SECRET, nowSec * 1000)).toBeNull();
  });

  it('rejects tampered payload', async () => {
    const token = await signSessionToken(samplePayload, SECRET);
    const [, sigPart] = token.split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({ ...samplePayload, email: 'attacker@example.com' }),
      'utf8',
    ).toString('base64url');

    expect(await verifySessionToken(`${forgedPayload}.${sigPart}`, SECRET, nowSec * 1000)).toBeNull();
  });

  it('rejects expired tokens when nowMs > exp * 1000', async () => {
    const token = await signSessionToken(samplePayload, SECRET);
    expect(await verifySessionToken(token, SECRET, samplePayload.exp * 1000)).toEqual(
      samplePayload,
    );
    expect(await verifySessionToken(token, SECRET, samplePayload.exp * 1000 + 1)).toBeNull();
  });

  it('rejects tokens signed with a different secret', async () => {
    const token = await signSessionToken(samplePayload, SECRET);
    expect(await verifySessionToken(token, 'different-secret-key-987654', nowSec * 1000)).toBeNull();
  });

  it('rejects tokens missing required payload fields', async () => {
    const missingEmail = { sub: 'admin_1', exp: nowSec + 3600 } as unknown as AdminSessionPayload;
    const missingSub = { email: 'a@b.com', exp: nowSec + 3600 } as unknown as AdminSessionPayload;
    const missingExp = { sub: 'admin_1', email: 'a@b.com' } as unknown as AdminSessionPayload;

    expect(
      await verifySessionToken(await signSessionToken(missingEmail, SECRET), SECRET, nowSec * 1000),
    ).toBeNull();
    expect(
      await verifySessionToken(await signSessionToken(missingSub, SECRET), SECRET, nowSec * 1000),
    ).toBeNull();
    expect(
      await verifySessionToken(await signSessionToken(missingExp, SECRET), SECRET, nowSec * 1000),
    ).toBeNull();
  });
});
