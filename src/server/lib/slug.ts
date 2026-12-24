export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const SHORT_ID_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
const SHORT_ID_LENGTH = 6;
const REJECTION_LIMIT = 252; // Largest multiple of 36 <= 256

function randomShortId(): string {
  const result: string[] = [];
  const buffer = new Uint8Array(SHORT_ID_LENGTH * 2);

  while (result.length < SHORT_ID_LENGTH) {
    crypto.getRandomValues(buffer);
    for (let i = 0; i < buffer.length && result.length < SHORT_ID_LENGTH; i += 1) {
      if (buffer[i] < REJECTION_LIMIT) {
        result.push(SHORT_ID_ALPHABET[buffer[i] % SHORT_ID_ALPHABET.length]);
      }
    }
  }

  return result.join('');
}

export function isValidSlug(value: string): boolean {
  return SLUG_REGEX.test(value);
}

export function generateSlug(input: string, fallbackPrefix: 'work' | 'category'): string {
  const normalized = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (normalized.length > 0) {
    return normalized;
  }

  return `${fallbackPrefix}-${randomShortId()}`;
}
