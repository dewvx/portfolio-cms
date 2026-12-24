export const SESSION_COOKIE_NAME = 'portfolio_admin_session';
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export type AdminSessionPayload = {
  sub: string;
  email: string;
  exp: number;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const BASE64URL_REGEX = /^[A-Za-z0-9\-_]+$/;

function base64UrlEncodeBytes(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecodeBytes(value: string): Uint8Array<ArrayBuffer> | null {
  if (!value || !BASE64URL_REGEX.test(value)) {
    return null;
  }

  const paddingLength = (4 - (value.length % 4)) % 4;
  if (paddingLength === 3) {
    return null;
  }

  const base64 = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(paddingLength);
  let binary: string;
  try {
    binary = atob(base64);
  } catch {
    return null;
  }

  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  if (base64UrlEncodeBytes(bytes) !== value) {
    return null;
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

function isValidPayload(value: unknown): value is AdminSessionPayload {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    typeof record.sub === 'string' &&
    record.sub.length > 0 &&
    typeof record.email === 'string' &&
    record.email.length > 0 &&
    typeof record.exp === 'number' &&
    Number.isFinite(record.exp)
  );
}

export async function signSessionToken(
  payload: AdminSessionPayload,
  secret: string,
): Promise<string> {
  const payloadB64 = base64UrlEncodeBytes(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64));
  const sigB64 = base64UrlEncodeBytes(new Uint8Array(signature));
  return `${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(
  token: string,
  secret: string,
  nowMs: number = Date.now(),
): Promise<AdminSessionPayload | null> {
  if (typeof token !== 'string' || typeof secret !== 'string' || secret.length === 0) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [payloadB64, sigB64] = parts;
  const sigBytes = base64UrlDecodeBytes(sigB64);
  if (!sigBytes) {
    return null;
  }

  try {
    const key = await importHmacKey(secret);
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes, encoder.encode(payloadB64));
    if (!valid) {
      return null;
    }

    const payloadBytes = base64UrlDecodeBytes(payloadB64);
    if (!payloadBytes) {
      return null;
    }

    const parsed: unknown = JSON.parse(decoder.decode(payloadBytes));
    if (!isValidPayload(parsed)) {
      return null;
    }

    if (nowMs > parsed.exp * 1000) {
      return null;
    }

    return {
      sub: parsed.sub,
      email: parsed.email,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}
