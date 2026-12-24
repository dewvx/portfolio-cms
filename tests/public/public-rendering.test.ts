import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MarkdownContent, safeUrlTransform } from '@/components/public/MarkdownContent';
import { TopNav } from '@/components/public/TopNav';
import { WorksSection } from '@/components/public/WorksSection';
import type { ProjectDTO } from '@/server/services/project.service';

function makeProject(overrides: Partial<ProjectDTO> & { id: string; title: string; slug: string }): ProjectDTO {
  return {
    summary: 'สรุปผลงานตัวอย่าง',
    contentMarkdown: '',
    coverImageUrl: '/api/media/demo.png',
    categoryId: 'cat-1',
    category: {
      id: 'cat-1',
      name: 'Brand Identity',
      slug: 'brand-identity',
      description: '',
      sortOrder: 1,
    },
    year: '2026',
    role: 'Designer',
    client: 'Studio',
    tags: ['Branding', 'Grid'],
    links: [],
    isFeatured: false,
    isPublished: true,
    sortOrder: 1,
    images: [],
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

describe('MarkdownContent & safeUrlTransform', () => {
  it('blocks unsafe HTML tags, event handlers, and dangerous URL protocols', () => {
    const payload = [
      '<script>alert(1)</script>',
      '',
      '<img src=x onerror=alert(1)>',
      '',
      '[click](javascript:alert(1))',
      '[vb](vbscript:msgbox(1))',
      '[data](data:text/html,<script>alert(1)</script>)',
      '[proto](//evil.example/steal)',
      '[bs](/\\evil.example/steal)',
      '![bad](data:image/svg+xml;base64,PHN2Zz4=)',
      '![bad-mailto](mailto:test@example.com)',
    ].join('\n');

    const html = renderToStaticMarkup(createElement(MarkdownContent, { content: payload }));

    expect(html).not.toMatch(/<script\b/i);
    expect(html).not.toMatch(/<img\b/i);
    expect(html).not.toMatch(/<img\b[^>]*\bonerror=/i);
    expect(html).not.toMatch(/href=["']?javascript:/i);
    expect(html).not.toMatch(/href=["']?vbscript:/i);
    expect(html).not.toMatch(/href=["']?data:/i);
    expect(html).not.toMatch(/href=["']?\/\//i);
    expect(html).not.toMatch(/href=["']?\/\\/i);
    expect(html).not.toMatch(/src=["']?data:/i);
    expect(html).not.toMatch(/src=["']?mailto:/i);
    expect(html).toContain('click');
  });

  it('rejects control-character obfuscated schemes and allows only safe URLs', () => {
    expect(safeUrlTransform('java\tscript:alert(1)')).toBe('');
    expect(safeUrlTransform('  JAVASCRIPT:alert(1)  ')).toBe('');
    expect(safeUrlTransform('vbscript:alert(1)')).toBe('');
    expect(safeUrlTransform('data:text/html,hi')).toBe('');
    expect(safeUrlTransform('//evil.example/x')).toBe('');
    expect(safeUrlTransform('/\\evil.example/x')).toBe('');
    expect(safeUrlTransform('ftp://example.com/file')).toBe('');

    expect(safeUrlTransform('https://example.com/path?a=1')).toBe('https://example.com/path?a=1');
    expect(safeUrlTransform('http://example.com')).toBe('http://example.com');
    expect(safeUrlTransform('mailto:hello@example.com')).toBe('mailto:hello@example.com');
    expect(safeUrlTransform('tel:+66812345678')).toBe('tel:+66812345678');
    expect(safeUrlTransform('/works/demo')).toBe('/works/demo');
    expect(safeUrlTransform('#section')).toBe('#section');
  });

  it('renders valid Markdown including headings, bold, GFM tables, and safe links', () => {
    const content = [
      '## โครงสร้างระบบ',
      '',
      'ข้อความ **ตัวหนา** และลิงก์ [เว็บไซต์](https://example.com) พร้อม [ผลงาน](/works/demo)',
      '',
      '| หัวข้อ | รายละเอียด |',
      '| --- | --- |',
      '| สีหลัก | Royal Blue |',
      '| ฟอนต์ | Noto Sans Thai |',
    ].join('\n');

    const html = renderToStaticMarkup(createElement(MarkdownContent, { content }));

    expect(html).toContain('<h2');
    expect(html).toContain('โครงสร้างระบบ');
    expect(html).toContain('<strong');
    expect(html).toContain('ตัวหนา');
    expect(html).toContain('<table');
    expect(html).toContain('<th');
    expect(html).toContain('Royal Blue');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('href="/works/demo"');
  });
});

describe('WorksSection', () => {
  it('renders a friendly Thai empty state when there are no categories or projects', () => {
    const html = renderToStaticMarkup(
      createElement(WorksSection, {
        categories: [],
        projects: [],
        folderPreviews: { all: [] },
      }),
    );

    expect(html).toContain('ยังไม่มีผลงาน');
    expect(html).toContain('ทั้งหมด');
  });

  it('orders projects strictly by sortOrder and renders Featured sticker only for featured projects', () => {
    const second = makeProject({
      id: 'p-2',
      title: 'Second By Order',
      slug: 'second-by-order',
      sortOrder: 2,
      isFeatured: true,
    });
    const first = makeProject({
      id: 'p-1',
      title: 'First By Order',
      slug: 'first-by-order',
      sortOrder: 1,
      isFeatured: false,
    });

    const html = renderToStaticMarkup(
      createElement(WorksSection, {
        categories: [
          {
            id: 'cat-1',
            name: 'Brand Identity',
            slug: 'brand-identity',
            description: 'งานอัตลักษณ์',
            sortOrder: 1,
          },
        ],
        projects: [second, first],
        folderPreviews: {
          all: [{ id: 'p-2', title: 'Second By Order', slug: 'second-by-order', imageUrl: '/api/media/demo.png' }],
          'brand-identity': [
            { id: 'p-2', title: 'Second By Order', slug: 'second-by-order', imageUrl: '/api/media/demo.png' },
          ],
        },
      }),
    );

    expect(html.indexOf('First By Order')).toBeGreaterThan(-1);
    expect(html.indexOf('Second By Order')).toBeGreaterThan(-1);
    expect(html.indexOf('First By Order')).toBeLessThan(html.indexOf('Second By Order'));
    expect(html.match(/Featured/g)?.length).toBe(1);
    expect(html).toContain('01');
    expect(html).toContain('02');
  });
});

describe('TopNav', () => {
  it('omits #about and #works anchors when disabled while keeping enabled anchors', () => {
    const html = renderToStaticMarkup(
      createElement(TopNav, {
        siteName: 'Korn Blueprint Studio',
        showAbout: false,
        showFocusAreas: true,
        showWorks: false,
        showContact: true,
      }),
    );

    expect(html).toContain('Korn Blueprint Studio');
    expect(html).not.toContain('href="#about"');
    expect(html).not.toContain('href="#works"');
    expect(html).toContain('href="#focus-areas"');
    expect(html).toContain('href="#contact"');
  });

  it('prefixes anchors when hrefPrefix is provided for detail pages', () => {
    const html = renderToStaticMarkup(
      createElement(TopNav, {
        siteName: 'Korn Blueprint Studio',
        showAbout: true,
        showFocusAreas: true,
        showWorks: true,
        showContact: true,
        hrefPrefix: '/',
      }),
    );

    expect(html).toContain('href="/#about"');
    expect(html).toContain('href="/#focus-areas"');
    expect(html).toContain('href="/#works"');
    expect(html).toContain('href="/#contact"');
  });
});
