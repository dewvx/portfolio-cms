import { describe, expect, it } from 'vitest';
import { DEFAULT_SITE_URL, getMetadataBase } from '@/server/lib/site-url';

describe('getMetadataBase', () => {
  it('parses valid http and https URLs', () => {
    expect(getMetadataBase('https://dewvx.dev').toString()).toBe('https://dewvx.dev/');
    expect(getMetadataBase('https://dewvx.dev/').toString()).toBe('https://dewvx.dev/');
    expect(getMetadataBase('http://localhost:3005').toString()).toBe('http://localhost:3005/');
  });

  it('falls back to default URL for missing, empty, malformed, or non-http values', () => {
    const expected = `${DEFAULT_SITE_URL}/`;
    expect(getMetadataBase(undefined).toString()).toBe(expected);
    expect(getMetadataBase('').toString()).toBe(expected);
    expect(getMetadataBase('   ').toString()).toBe(expected);
    expect(getMetadataBase('not-a-url').toString()).toBe(expected);
    expect(getMetadataBase('javascript:alert(1)').toString()).toBe(expected);
    expect(getMetadataBase('ftp://example.com').toString()).toBe(expected);
  });
});
