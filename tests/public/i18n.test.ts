import { describe, expect, it } from 'vitest';
import { getPublicUiCopy, normalizeLocale } from '@/components/public/i18n';

function assertAllStringsNonEmpty(obj: Record<string, unknown>, prefix = ''): void {
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      expect(value.trim().length, `Expected non-empty copy at ${path}`).toBeGreaterThan(0);
    } else if (value && typeof value === 'object') {
      assertAllStringsNonEmpty(value as Record<string, unknown>, path);
    } else {
      expect.unreachable(`Unexpected value type at ${path}`);
    }
  }
}

describe('public i18n dictionary', () => {
  it('normalizes locale values with th as default fallback', () => {
    expect(normalizeLocale('en')).toBe('en');
    expect(normalizeLocale('EN')).toBe('en');
    expect(normalizeLocale('  en  ')).toBe('en');
    expect(normalizeLocale('th')).toBe('th');
    expect(normalizeLocale('')).toBe('th');
    expect(normalizeLocale(undefined)).toBe('th');
    expect(normalizeLocale(null)).toBe('th');
    expect(normalizeLocale('fr')).toBe('th');
  });

  it('provides non-empty strings for every key in both th and en', () => {
    const th = getPublicUiCopy('th');
    const en = getPublicUiCopy('en');

    assertAllStringsNonEmpty(th);
    assertAllStringsNonEmpty(en);
    expect(en.nav.about).not.toBe(th.nav.about);
    expect(en.works.allFolderLabel).not.toBe(th.works.allFolderLabel);
    expect(en.contactForm.submitButton).not.toBe(th.contactForm.submitButton);
    expect(en.projectDetail.videoHeading).not.toBe(th.projectDetail.videoHeading);
  });
});
