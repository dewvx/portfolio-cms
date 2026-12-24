import { describe, expect, it } from 'vitest';
import {
  parseContactLinks,
  parseExternalLinks,
  parseProfileMeta,
  parseStringArray,
} from '@/server/lib/json-fields';
import { generateSlug, isValidSlug } from '@/server/lib/slug';

describe('slug utilities', () => {
  it('normalizes ASCII titles to lowercase hyphenated slugs', () => {
    expect(generateSlug('Brand Identity 2026!', 'work')).toBe('brand-identity-2026');
  });

  it('keeps remaining ASCII segments from mixed Thai/ASCII titles', () => {
    expect(generateSlug('ออกแบบโปสเตอร์ 2026', 'work')).toBe('2026');
  });

  it('falls back to work-<6-char> for Thai-only project titles', () => {
    const slug = generateSlug('ออกแบบโปสเตอร์งานศิลปะ', 'work');
    expect(slug).toMatch(/^work-[a-z0-9]{6}$/);
    expect(isValidSlug(slug)).toBe(true);
  });

  it('falls back to category-<6-char> for Thai-only category names', () => {
    const slug = generateSlug('หมวดหมู่ใหม่', 'category');
    expect(slug).toMatch(/^category-[a-z0-9]{6}$/);
    expect(isValidSlug(slug)).toBe(true);
  });

  it('validates slugs strictly against lowercase ASCII pattern', () => {
    expect(isValidSlug('valid-slug-1')).toBe(true);
    expect(isValidSlug('ออกแบบ')).toBe(false);
    expect(isValidSlug('bad--slug')).toBe(false);
    expect(isValidSlug('-start')).toBe(false);
    expect(isValidSlug('end-')).toBe(false);
    expect(isValidSlug('UpperCase')).toBe(false);
    expect(isValidSlug('')).toBe(false);
  });
});

describe('json field parsers', () => {
  it('parses valid string arrays and rejects invalid inputs', () => {
    expect(parseStringArray('["Branding","UI/UX","Typography"]')).toEqual([
      'Branding',
      'UI/UX',
      'Typography',
    ]);
    expect(parseStringArray('not-json')).toEqual([]);
    expect(parseStringArray('{"a":1}')).toEqual([]);
    expect(parseStringArray('[1, 2, 3]')).toEqual([]);
    expect(parseStringArray('["ok", 42]')).toEqual([]);
  });

  it('parses valid external links and rejects invalid shapes', () => {
    expect(
      parseExternalLinks(JSON.stringify([{ label: 'Case Study', url: 'https://example.com' }])),
    ).toEqual([{ label: 'Case Study', url: 'https://example.com' }]);
    expect(parseExternalLinks('invalid')).toEqual([]);
    expect(parseExternalLinks('{}')).toEqual([]);
    expect(parseExternalLinks(JSON.stringify([{ label: 'Only label' }]))).toEqual([]);
    expect(parseExternalLinks(JSON.stringify([{ label: 1, url: 'https://example.com' }]))).toEqual(
      [],
    );
  });

  it('parses valid profile meta items and rejects invalid shapes', () => {
    expect(
      parseProfileMeta(JSON.stringify([{ label: 'Location', value: 'Bangkok, Thailand' }])),
    ).toEqual([{ label: 'Location', value: 'Bangkok, Thailand' }]);
    expect(parseProfileMeta('{')).toEqual([]);
    expect(parseProfileMeta('"string"')).toEqual([]);
    expect(parseProfileMeta(JSON.stringify([{ label: 'Location' }]))).toEqual([]);
    expect(parseProfileMeta(JSON.stringify([{ label: 'Location', value: 123 }]))).toEqual([]);
  });

  it('parses valid contact links and rejects invalid shapes', () => {
    expect(
      parseContactLinks(
        JSON.stringify([{ label: 'Behance', url: 'https://www.behance.net/', icon: 'globe' }]),
      ),
    ).toEqual([{ label: 'Behance', url: 'https://www.behance.net/', icon: 'globe' }]);
    // Matches Task 1 prisma/seed.ts contactLinksJson shape (omitted icon defaults to '')
    expect(
      parseContactLinks(JSON.stringify([{ label: 'Behance', url: 'https://www.behance.net/' }])),
    ).toEqual([{ label: 'Behance', url: 'https://www.behance.net/', icon: '' }]);
    expect(parseContactLinks('bad-json')).toEqual([]);
    expect(parseContactLinks('null')).toEqual([]);
    expect(parseContactLinks(JSON.stringify([{ label: 'Behance' }]))).toEqual([]);
    expect(
      parseContactLinks(
        JSON.stringify([{ label: 'Behance', url: 'https://www.behance.net/', icon: 99 }]),
      ),
    ).toEqual([]);
  });
});
