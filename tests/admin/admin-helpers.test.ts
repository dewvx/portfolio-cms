import { describe, expect, it } from 'vitest';
import {
  moveItem,
  parseTagsInput,
  reorderList,
  sanitizeNextPath,
  slugifyPreview,
} from '@/components/admin/helpers';

describe('moveItem', () => {
  it('moves an item up and returns a new array without mutating input', () => {
    const original = ['a', 'b', 'c'];
    const result = moveItem(original, 1, 'up');

    expect(result).toEqual(['b', 'a', 'c']);
    expect(result).not.toBe(original);
    expect(original).toEqual(['a', 'b', 'c']);
  });

  it('moves an item down and returns a new array without mutating input', () => {
    const original = ['a', 'b', 'c'];
    const result = moveItem(original, 1, 'down');

    expect(result).toEqual(['a', 'c', 'b']);
    expect(result).not.toBe(original);
    expect(original).toEqual(['a', 'b', 'c']);
  });

  it('is a no-op when moving the first item up or last item down', () => {
    const original = ['a', 'b', 'c'];

    expect(moveItem(original, 0, 'up')).toEqual(['a', 'b', 'c']);
    expect(moveItem(original, 2, 'down')).toEqual(['a', 'b', 'c']);
  });

  it('is a no-op for out-of-bounds indices', () => {
    const original = ['a', 'b'];

    expect(moveItem(original, -1, 'down')).toEqual(['a', 'b']);
    expect(moveItem(original, 5, 'up')).toEqual(['a', 'b']);
  });
});

describe('reorderList', () => {
  it('moves items forward and backward without mutating input', () => {
    const original = ['a', 'b', 'c', 'd'];

    const forward = reorderList(original, 0, 2);
    expect(forward).toEqual(['b', 'c', 'a', 'd']);
    expect(original).toEqual(['a', 'b', 'c', 'd']);

    const backward = reorderList(original, 3, 1);
    expect(backward).toEqual(['a', 'd', 'b', 'c']);
    expect(original).toEqual(['a', 'b', 'c', 'd']);
  });

  it('returns a shallow copy for same index or out-of-bounds indices', () => {
    const original = ['a', 'b', 'c'];

    const same = reorderList(original, 1, 1);
    expect(same).toEqual(original);
    expect(same).not.toBe(original);

    expect(reorderList(original, -1, 1)).toEqual(original);
    expect(reorderList(original, 1, 5)).toEqual(original);
  });
});

describe('parseTagsInput', () => {
  it('splits by comma and newline, trims whitespace, and strips empty entries', () => {
    expect(parseTagsInput(' Branding, UI/UX \n  Poster ,, \n\tWeb Design ')).toEqual([
      'Branding',
      'UI/UX',
      'Poster',
      'Web Design',
    ]);
  });

  it('removes case-insensitive duplicates while preserving first casing', () => {
    expect(parseTagsInput('Figma, figma, FIGMA, Next.js, next.js')).toEqual([
      'Figma',
      'Next.js',
    ]);
  });

  it('returns an empty array for blank input', () => {
    expect(parseTagsInput('  , \n , ')).toEqual([]);
  });
});

describe('slugifyPreview', () => {
  it('converts ASCII titles into lowercase kebab-case', () => {
    expect(slugifyPreview('  Portfolio Redesign 2026!  ')).toBe('portfolio-redesign-2026');
    expect(slugifyPreview('Café Brand & Identity')).toBe('cafe-brand-identity');
  });

  it('returns empty string for Thai-only titles so UI can show fallback hint', () => {
    expect(slugifyPreview('ผลงานออกแบบโปสเตอร์ 2569')).toBe('2569');
    expect(slugifyPreview('ออกแบบอัตลักษณ์แบรนด์')).toBe('');
  });
});

describe('sanitizeNextPath', () => {
  it('allows /admin and nested /admin/ paths', () => {
    expect(sanitizeNextPath('/admin')).toBe('/admin');
    expect(sanitizeNextPath('/admin/')).toBe('/admin/');
    expect(sanitizeNextPath('/admin/projects')).toBe('/admin/projects');
    expect(sanitizeNextPath('/admin/projects/abc-123')).toBe('/admin/projects/abc-123');
  });

  it('rejects external URLs, protocol-relative paths, backslashes, and non-admin paths', () => {
    expect(sanitizeNextPath('https://evil.com')).toBe('/admin');
    expect(sanitizeNextPath('//evil.com')).toBe('/admin');
    expect(sanitizeNextPath('//admin/projects')).toBe('/admin');
    expect(sanitizeNextPath('/foo')).toBe('/admin');
    expect(sanitizeNextPath('/administrator')).toBe('/admin');
    expect(sanitizeNextPath('/admin\\foo')).toBe('/admin');
    expect(sanitizeNextPath('/admin/projects\\evil')).toBe('/admin');
    expect(sanitizeNextPath(null)).toBe('/admin');
    expect(sanitizeNextPath(undefined)).toBe('/admin');
    expect(sanitizeNextPath('')).toBe('/admin');
  });
});
