import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  BackstageGalleryRing,
  computeCircularDelta,
  computeRingCardTransform,
} from '@/components/public/BackstageGalleryRing';
import { AboutSection } from '@/components/public/AboutSection';
import { ContactSection } from '@/components/public/ContactSection';
import { FocusAreasSection } from '@/components/public/FocusAreasSection';
import {
  FolderExhibitionRoom,
  collectProjectFrames,
  wrapRoomIndex,
} from '@/components/public/FolderExhibitionRoom';
import {
  AnimatedCount,
  CursorFollowZone,
  KineticHeadline,
  stepSpring1D,
} from '@/components/public/MotionPrimitives';
import {
  HangingLampToggle,
  resolveInitialLampState,
} from '@/components/public/HangingLampToggle';
import { HeroSection, resolveSafeResumeUrl } from '@/components/public/HeroSection';
import { MarkdownContent, safeUrlTransform } from '@/components/public/MarkdownContent';
import {
  ProjectGalleryLightbox,
  trapFocusOnTab,
} from '@/components/public/ProjectGalleryLightbox';
import { ProjectVideoEmbed } from '@/components/public/ProjectVideoEmbed';
import {
  OrbisShowcaseSection,
  computeOrbisCardPose,
  resolveOrbisItems,
} from '@/components/public/OrbisShowcaseSection';
import { TopNav } from '@/components/public/TopNav';
import { WorksSection } from '@/components/public/WorksSection';
import type { SiteProfileDTO } from '@/server/services/profile.service';
import type { ProjectDTO } from '@/server/services/project.service';

function makeProject(overrides: Partial<ProjectDTO> & { id: string; title: string; slug: string }): ProjectDTO {
  return {
    summary: 'สรุปผลงานตัวอย่าง',
    contentMarkdown: '',
    coverImageUrl: '/api/media/demo.png',
    videoUrl: null,
    categoryId: 'cat-1',
    category: {
      id: 'cat-1',
      name: 'Brand Identity',
      slug: 'brand-identity',
      description: '',
      previewImagesJson: '[]',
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
    viewCount: 0,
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
            previewImagesJson: '[]',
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
    expect(html).toContain('ค้นหาผลงานและเทคโนโลยี');
    expect(html).toContain('#Branding');
    expect(html).toContain('#Grid');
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

describe('FocusAreasSection', () => {
  it('renders numbered dark editorial studio cards for each focus area and a clean empty state', () => {
    const areas = Array.from({ length: 5 }, (_, i) => ({
      id: `fa-${i + 1}`,
      title: `Focus ${i + 1}`,
      description: `Description ${i + 1}`,
      imageUrl: `/api/media/focus-${i + 1}.png`,
      sortOrder: i + 1,
      isVisible: true,
    }));

    const html = renderToStaticMarkup(createElement(FocusAreasSection, { focusAreas: areas }));
    for (let i = 1; i <= 5; i += 1) {
      expect(html).toContain(`0${i}`);
      expect(html).toContain(`Focus ${i}`);
      expect(html).toContain(`Description ${i}`);
    }

    const emptyHtml = renderToStaticMarkup(createElement(FocusAreasSection, { focusAreas: [] }));
    expect(emptyHtml).toContain('ยังไม่มีรายการความเชี่ยวชาญ');
  });
});

describe('WorksSection 3D glass folder perspective', () => {
  it('places perspective: 900px on the direct parent stage of .glass-folder-flap', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/app/globals.css'), 'utf8');
    const stageBlock = css.match(/\.glass-folder-stage\s*\{[^}]*\}/);
    const folderBlock = css.match(/\.glass-folder\s*\{[^}]*\}/);

    expect(stageBlock?.[0]).toContain('perspective: 900px');
    expect(folderBlock?.[0]).not.toContain('perspective:');

    const html = renderToStaticMarkup(
      createElement(WorksSection, {
        categories: [],
        projects: [],
        folderPreviews: { all: [] },
      }),
    );

    expect(html).toMatch(/class="glass-folder-stage[^"]*"[^>]*>[\s\S]*?glass-folder-flap/);
  });
});

describe('ProjectGalleryLightbox focus trap', () => {
  function makeButton(visible = true) {
    return {
      focus: vi.fn(),
      getClientRects: () => ({ length: visible ? 1 : 0 }),
    };
  }

  it('wraps Tab and Shift+Tab within visible dialog controls and recovers escaped focus', () => {
    const closeBtn = makeButton(true);
    const hiddenBtn = makeButton(false);
    const prevBtn = makeButton(true);
    const nextBtn = makeButton(true);
    const visibleSet = new Set([closeBtn, prevBtn, nextBtn]);

    const outsideEl = makeButton(true);
    const dialog = {
      contains: (node: ReturnType<typeof makeButton> | null) =>
        Boolean(node && visibleSet.has(node)),
      focus: vi.fn(),
      querySelectorAll: () => [closeBtn, hiddenBtn, prevBtn, nextBtn],
    };

    const tabForwardFromLast = { key: 'Tab', shiftKey: false, preventDefault: vi.fn() };
    trapFocusOnTab(dialog, tabForwardFromLast, nextBtn);
    expect(tabForwardFromLast.preventDefault).toHaveBeenCalledTimes(1);
    expect(closeBtn.focus).toHaveBeenCalledTimes(1);

    const tabBackwardFromFirst = { key: 'Tab', shiftKey: true, preventDefault: vi.fn() };
    trapFocusOnTab(dialog, tabBackwardFromFirst, closeBtn);
    expect(tabBackwardFromFirst.preventDefault).toHaveBeenCalledTimes(1);
    expect(nextBtn.focus).toHaveBeenCalledTimes(1);

    const tabMiddle = { key: 'Tab', shiftKey: false, preventDefault: vi.fn() };
    trapFocusOnTab(dialog, tabMiddle, prevBtn);
    expect(tabMiddle.preventDefault).not.toHaveBeenCalled();

    const escapedFocus = { key: 'Tab', shiftKey: false, preventDefault: vi.fn() };
    trapFocusOnTab(dialog, escapedFocus, outsideEl);
    expect(escapedFocus.preventDefault).toHaveBeenCalledTimes(1);
    expect(closeBtn.focus).toHaveBeenCalledTimes(2);
  });
});

function makeProfile(overrides: Partial<SiteProfileDTO> = {}): SiteProfileDTO {
  return {
    id: 1,
    siteName: 'Nattawut Portfolio',
    metaDescription: 'desc',
    ogImageUrl: null,
    heroTitle: 'Hello',
    heroSubtitle: 'Developer',
    heroBadge: 'Open to work',
    heroIntro: 'Intro',
    heroPrimaryCta: 'View Works',
    heroSecondaryCta: 'Contact',
    aboutBio: 'Bio text',
    profileImageUrl: null,
    profileMeta: [],
    resumeUrl: null,
    contactEmail: 'hello@example.com',
    contactQrImageUrl: null,
    contactLinks: [],
    showAbout: true,
    showFocusAreas: true,
    showWorks: true,
    showContact: true,
    showResume: false,
    showShowcase: true,
    showcaseDefaultLayout: 'sphere',
    showcaseUseProjectsFallback: true,
    allFolderPreviewImages: [],
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

describe('Resume button visibility and URL safety (HeroSection & AboutSection)', () => {
  it('resolveSafeResumeUrl allows only relative paths and http(s) when enabled', () => {
    expect(resolveSafeResumeUrl(false, '/api/media/test-resume.pdf')).toBeNull();
    expect(resolveSafeResumeUrl(true, null)).toBeNull();
    expect(resolveSafeResumeUrl(true, 'javascript:alert(1)')).toBeNull();
    expect(resolveSafeResumeUrl(true, 'mailto:test@example.com')).toBeNull();
    expect(resolveSafeResumeUrl(true, 'data:application/pdf;base64,JVBERi0=')).toBeNull();
    expect(resolveSafeResumeUrl(true, '/api/media/test-resume.pdf')).toBe('/api/media/test-resume.pdf');
    expect(resolveSafeResumeUrl(true, 'https://example.com/resume.pdf')).toBe('https://example.com/resume.pdf');
  });

  it('hides Resume button when showResume is false or resumeUrl is missing/unsafe', () => {
    const cases = [
      makeProfile({ showResume: false, resumeUrl: '/api/media/test-resume.pdf' }),
      makeProfile({ showResume: true, resumeUrl: null }),
      makeProfile({ showResume: true, resumeUrl: 'javascript:alert(1)' }),
      makeProfile({ showResume: true, resumeUrl: 'mailto:test@example.com' }),
      makeProfile({ showResume: true, resumeUrl: 'data:application/pdf;base64,JVBERi0=' }),
    ];

    for (const profile of cases) {
      const heroHtml = renderToStaticMarkup(createElement(HeroSection, { profile, focusAreas: [] }));
      const aboutHtml = renderToStaticMarkup(
        createElement(AboutSection, { profile, experiences: [], skills: [] }),
      );
      expect(heroHtml).not.toContain('Resume (PDF)');
      expect(aboutHtml).not.toContain('Resume (PDF)');
    }
  });

  it('renders open-in-new-tab Resume links in both HeroSection and AboutSection when enabled', () => {
    const profile = makeProfile({
      showResume: true,
      resumeUrl: '/api/media/test-resume.pdf',
    });

    const heroHtml = renderToStaticMarkup(createElement(HeroSection, { profile, focusAreas: [] }));
    const aboutHtml = renderToStaticMarkup(
      createElement(AboutSection, { profile, experiences: [], skills: [] }),
    );

    expect(heroHtml).toContain('href="/api/media/test-resume.pdf"');
    expect(heroHtml).toContain('target="_blank"');
    expect(heroHtml).toContain('rel="noopener noreferrer"');
    expect(heroHtml).toContain('Resume (PDF)');

    expect(aboutHtml).toContain('href="/api/media/test-resume.pdf"');
    expect(aboutHtml).toContain('target="_blank"');
    expect(aboutHtml).toContain('rel="noopener noreferrer"');
    expect(aboutHtml).toContain('เปิดอ่าน Resume (PDF)');
  });
});

describe('ProjectVideoEmbed', () => {
  it('renders 16:9 youtube-nocookie iframe for YouTube URLs', () => {
    const html = renderToStaticMarkup(
      createElement(ProjectVideoEmbed, {
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        projectTitle: 'Demo App',
      }),
    );
    expect(html).toContain('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(html).toContain('aspect-video');
    expect(html).toContain('YouTube');
  });

  it('renders 9:16 vertical iframe for TikTok and Instagram Reels URLs', () => {
    const ttHtml = renderToStaticMarkup(
      createElement(ProjectVideoEmbed, {
        videoUrl: 'https://www.tiktok.com/@dewvx/video/7401234567890123456',
        projectTitle: 'TikTok Clip',
      }),
    );
    expect(ttHtml).toContain('https://www.tiktok.com/embed/v2/7401234567890123456');
    expect(ttHtml).toContain('aspect-[9/16]');

    const igHtml = renderToStaticMarkup(
      createElement(ProjectVideoEmbed, {
        videoUrl: 'https://www.instagram.com/reel/C9AbCdEf123/',
        projectTitle: 'IG Reel',
      }),
    );
    expect(igHtml).toContain('https://www.instagram.com/reel/C9AbCdEf123/embed/');
    expect(igHtml).toContain('aspect-[9/16]');
  });

  it('renders nothing for null or unsafe/unsupported URLs', () => {
    expect(
      renderToStaticMarkup(createElement(ProjectVideoEmbed, { videoUrl: null, projectTitle: 'None' })),
    ).toBe('');
    expect(
      renderToStaticMarkup(
        createElement(ProjectVideoEmbed, { videoUrl: 'javascript:alert(1)', projectTitle: 'Bad' }),
      ),
    ).toBe('');
  });
});

describe('ContactSection with ContactForm', () => {
  it('renders contact details alongside the LINE notification form', () => {
    const html = renderToStaticMarkup(
      createElement(ContactSection, {
        profile: makeProfile({
          contactEmail: 'hello@dewvx.dev',
          contactLinks: [{ label: 'GitHub', url: 'https://github.com/dewvx', icon: '' }],
        }),
      }),
    );

    expect(html).toContain('hello@dewvx.dev');
    expect(html).toContain('name="name"');
    expect(html).toContain('name="contact"');
    expect(html).toContain('name="message"');
    expect(html).toContain('name="website"');
    expect(html).toContain('ส่งข้อความเลย');
  });
});

describe('TH / EN UI language switching', () => {
  it('renders TH/EN switcher and English labels across public components when locale="en"', () => {
    const navHtml = renderToStaticMarkup(
      createElement(TopNav, {
        siteName: 'Nattawut Studio',
        showAbout: true,
        showFocusAreas: true,
        showWorks: true,
        showContact: true,
        locale: 'en',
      }),
    );
    expect(navHtml).toContain('aria-label="Switch language"');
    expect(navHtml).toContain('>About<');
    expect(navHtml).toContain('>Focus Areas<');
    expect(navHtml).toContain('>Works<');
    expect(navHtml).toContain('>Contact<');

    const aboutHtml = renderToStaticMarkup(
      createElement(AboutSection, {
        profile: makeProfile({ showResume: true, resumeUrl: '/api/media/resume.pdf' }),
        experiences: [
          {
            id: 'exp-1',
            period: '2025',
            title: 'Intern',
            organization: 'Global House',
            description: 'Built internal tools',
            sortOrder: 1,
          },
        ],
        skills: [{ id: 'sk-1', name: 'Next.js', group: 'Web', sortOrder: 1 }],
        locale: 'en',
      }),
    );
    expect(aboutHtml).toContain('Experience &amp; Education');
    expect(aboutHtml).toContain('Skills &amp; Tools');
    expect(aboutHtml).toContain('View Resume (PDF)');

    const worksHtml = renderToStaticMarkup(
      createElement(WorksSection, {
        categories: [],
        projects: [],
        folderPreviews: { all: [] },
        locale: 'en',
      }),
    );
    expect(worksHtml).toContain('All Projects');
    expect(worksHtml).toContain('No published works yet');
    expect(worksHtml).toContain('aria-label="Search projects and technologies"');

    const contactHtml = renderToStaticMarkup(
      createElement(ContactSection, {
        profile: makeProfile({ contactEmail: 'hello@dewvx.dev' }),
        locale: 'en',
      }),
    );
    expect(contactHtml).toContain('Send me a message');
    expect(contactHtml).toContain('Send message');

    const videoHtml = renderToStaticMarkup(
      createElement(ProjectVideoEmbed, {
        videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        projectTitle: 'Demo',
        locale: 'en',
      }),
    );
    expect(videoHtml).toContain('Project Video');
    expect(videoHtml).toContain('Open original');
  });
});

describe('Obsidian editorial theme checks', () => {
  it('renders HeroSection editorial poster frame with profile photo and metadata', () => {
    const html = renderToStaticMarkup(
      createElement(HeroSection, {
        profile: makeProfile({
          siteName: 'DXVV Studio',
          profileImageUrl: '/api/media/profile-nattawut.png',
          profileMeta: [
            { label: 'Role', value: 'Full-Stack & Graphic' },
            { label: 'Based', value: 'Bangkok, TH' },
          ],
        }),
        focusAreas: [],
      }),
    );

    expect(html).toContain('/api/media/profile-nattawut.png');
    expect(html).toContain('Edition 01');
    expect(html).toContain('Full-Stack &amp; Graphic');
    expect(html).toContain('Bangkok, TH');
  });

  it('renders MarkdownContent tone="dark" with gold accents while blocking XSS', () => {
    const html = renderToStaticMarkup(
      createElement(MarkdownContent, {
        content: '## Case Study\n\n<script>alert(1)</script>\n\n[Visit](https://example.com)',
        tone: 'dark',
      }),
    );

    expect(html).toContain('text-[#F5C451]');
    expect(html).toContain('href="https://example.com"');
    expect(html).not.toMatch(/<script\b/i);
  });
});

describe('FolderExhibitionRoom & Sapphire-Prism @dxvvgraphics_ UI', () => {
  it('wraps room indices circularly and handles empty rooms safely', () => {
    expect(wrapRoomIndex(0, 0)).toBe(0);
    expect(wrapRoomIndex(-1, 4)).toBe(3);
    expect(wrapRoomIndex(4, 4)).toBe(0);
    expect(wrapRoomIndex(2, 4)).toBe(2);
  });

  it('collects deduplicated project frames ordered by cover first then gallery sortOrder', () => {
    const project = makeProject({
      id: 'p-frames',
      title: 'Poster Suite',
      slug: 'poster-suite',
      coverImageUrl: '/api/media/cover.png',
      images: [
        {
          id: 'img-2',
          projectId: 'p-frames',
          imageUrl: '/api/media/shot-2.png',
          storageKey: 'shot-2.png',
          caption: 'Shot Two',
          sortOrder: 2,
        },
        {
          id: 'img-dup',
          projectId: 'p-frames',
          imageUrl: '/api/media/cover.png',
          storageKey: 'cover.png',
          caption: 'Duplicate of cover',
          sortOrder: 0,
        },
        {
          id: 'img-1',
          projectId: 'p-frames',
          imageUrl: '/api/media/shot-1.png',
          storageKey: 'shot-1.png',
          caption: 'Shot One',
          sortOrder: 1,
        },
      ],
    });

    const frames = collectProjectFrames(project);
    expect(frames.map((f) => f.url)).toEqual([
      '/api/media/cover.png',
      '/api/media/shot-1.png',
      '/api/media/shot-2.png',
    ]);
  });

  it('renders nothing when closed and renders 3D exhibition room HUD, shots, and safe links when open', () => {
    const closedHtml = renderToStaticMarkup(
      createElement(FolderExhibitionRoom, {
        isOpen: false,
        categories: [],
        activeSlug: 'all',
        roomProjects: [],
        allProjectsCount: 0,
        countsByCategoryId: {},
        onSelectRoom: () => {},
        onClose: () => {},
      }),
    );
    expect(closedHtml).toBe('');

    const projectA = makeProject({
      id: 'p-a',
      title: 'Arctic Poster Series',
      slug: 'arctic-poster-series',
      isFeatured: true,
      links: [
        { label: 'Behance', url: 'https://behance.net/dxvv' },
        { label: 'Unsafe', url: 'javascript:alert(1)' },
      ],
      images: [
        {
          id: 'g-1',
          projectId: 'p-a',
          imageUrl: '/api/media/extra-shot.png',
          storageKey: 'extra-shot.png',
          caption: 'Detail Shot',
          sortOrder: 1,
        },
      ],
    });
    const projectB = makeProject({
      id: 'p-b',
      title: 'Sapphire Web System',
      slug: 'sapphire-web-system',
      sortOrder: 2,
    });

    const openHtml = renderToStaticMarkup(
      createElement(FolderExhibitionRoom, {
        isOpen: true,
        categories: [
          {
            id: 'cat-1',
            name: 'Brand Identity',
            slug: 'brand-identity',
            description: '',
            previewImagesJson: '[]',
            sortOrder: 1,
          },
        ],
        activeSlug: 'brand-identity',
        roomProjects: [projectA, projectB],
        allProjectsCount: 2,
        countsByCategoryId: { 'cat-1': 2 },
        locale: 'th',
        onSelectRoom: () => {},
        onClose: () => {},
      }),
    );

    expect(openHtml).toContain('role="dialog"');
    expect(openHtml).toContain('ROOM 01');
    expect(openHtml).toContain('Brand Identity');
    expect(openHtml).toContain('Arctic Poster Series');
    expect(openHtml).toContain('Sapphire Web System');
    expect(openHtml).toContain('href="/works/arctic-poster-series"');
    expect(openHtml).toContain('href="https://behance.net/dxvv"');
    expect(openHtml).not.toMatch(/javascript:/i);
  });
});

describe('Animate UI & Jitter Showreel Motion Primitives', () => {
  it('advances stepSpring1D toward target and settles cleanly at rest', () => {
    let pos = 0;
    let vel = 0;
    const first = stepSpring1D(pos, vel, 100, 0.18, 0.75);
    expect(first.position).toBeGreaterThan(0);
    expect(first.settled).toBe(false);

    pos = first.position;
    vel = first.velocity;
    let settled = false;
    for (let i = 0; i < 120; i += 1) {
      const next = stepSpring1D(pos, vel, 100, 0.18, 0.75);
      pos = next.position;
      vel = next.velocity;
      settled = next.settled;
      if (settled) break;
    }
    expect(settled).toBe(true);
    expect(pos).toBe(100);
    expect(vel).toBe(0);
  });

  it('renders KineticHeadline intact on SSR and handles empty strings safely', () => {
    const html = renderToStaticMarkup(
      createElement(KineticHeadline, {
        text: 'Design & Full-Stack Craft',
        className: 'text-prism-gradient',
      }),
    );
    expect(html).toContain('Design &amp; Full-Stack Craft');
    expect(html).toContain('text-prism-gradient');

    const emptyHtml = renderToStaticMarkup(createElement(KineticHeadline, { text: '   ' }));
    expect(emptyHtml).toBe('');
  });

  it('renders AnimatedCount deterministically on SSR with optional zero-padding and clamps negatives', () => {
    const padded = renderToStaticMarkup(createElement(AnimatedCount, { value: 4, padTo: 2 }));
    expect(padded).toContain('04');

    const negative = renderToStaticMarkup(createElement(AnimatedCount, { value: -5 }));
    expect(negative).toContain('>0<');
  });

  it('renders CursorFollowZone children intact with a pointer-events-none follower pill', () => {
    const html = renderToStaticMarkup(
      createElement(CursorFollowZone, {
        label: 'คลิกเข้าห้องผลงาน ↗',
        children: createElement('button', { type: 'button' }, 'Folder Trigger'),
      }),
    );
    expect(html).toContain('Folder Trigger');
    expect(html).toContain('คลิกเข้าห้องผลงาน ↗');
    expect(html).toContain('pointer-events-none');
  });

  it('renders Jitter Showreel Auto-Play toggle inside FolderExhibitionRoom when multiple works exist', () => {
    const p1 = makeProject({ id: 'sr-1', title: 'Work One', slug: 'work-one', sortOrder: 1 });
    const p2 = makeProject({ id: 'sr-2', title: 'Work Two', slug: 'work-two', sortOrder: 2 });

    const htmlTh = renderToStaticMarkup(
      createElement(FolderExhibitionRoom, {
        isOpen: true,
        categories: [],
        activeSlug: 'all',
        roomProjects: [p1, p2],
        allProjectsCount: 2,
        countsByCategoryId: {},
        locale: 'th',
        onSelectRoom: () => {},
        onClose: () => {},
      }),
    );
    expect(htmlTh).toContain('เล่น Showreel');

    const htmlEn = renderToStaticMarkup(
      createElement(FolderExhibitionRoom, {
        isOpen: true,
        categories: [],
        activeSlug: 'all',
        roomProjects: [p1, p2],
        allProjectsCount: 2,
        countsByCategoryId: {},
        locale: 'en',
        onSelectRoom: () => {},
        onClose: () => {},
      }),
    );
    expect(htmlEn).toContain('Play Showreel');
  });
});

describe('BackstageGalleryRing (Motion+ Gallery: Backstage style)', () => {
  it('computes shortest circular delta for rings with >= 5 items and linear delta for small sets', () => {
    expect(computeCircularDelta(0, 11, 12)).toBe(1);
    expect(computeCircularDelta(11, 0, 12)).toBe(-1);
    expect(computeCircularDelta(3, 3, 12)).toBe(0);
    expect(computeCircularDelta(0, 3, 4)).toBe(-3);
    expect(computeCircularDelta(2, 0, 3)).toBe(2);
    expect(computeCircularDelta(0, 0, 1)).toBe(0);
  });

  it('maps delta onto a symmetric upward-concave U-arc with brightest center card', () => {
    const center = computeRingCardTransform(0, 900, 15);
    const left = computeRingCardTransform(-2, 900, 15);
    const right = computeRingCardTransform(2, 900, 15);

    expect(center.x).toBeCloseTo(0, 5);
    expect(center.y).toBeCloseTo(0, 5);
    expect(center.rotateDeg).toBeCloseTo(0, 5);

    expect(left.x).toBeLessThan(0);
    expect(left.y).toBeLessThan(0);
    expect(left.rotateDeg).toBeGreaterThan(0);

    expect(right.x).toBeGreaterThan(0);
    expect(right.y).toBeLessThan(0);
    expect(right.rotateDeg).toBeLessThan(0);
    expect(right.x).toBeCloseTo(-left.x, 5);
    expect(right.y).toBeCloseTo(left.y, 5);

    expect(center.brightness).toBeGreaterThan(left.brightness);
    expect(center.zIndex).toBeGreaterThan(right.zIndex);
  });

  it('renders uppercase heading, 2-digit index rows, images, and handles empty items safely', () => {
    const emptyHtml = renderToStaticMarkup(
      createElement(BackstageGalleryRing, {
        heading: 'GALLERY RING',
        items: [],
        activeIndex: 0,
        onSelectIndex: () => {},
        onExpandItem: () => {},
      }),
    );
    expect(emptyHtml).toBe('');

    const html = renderToStaticMarkup(
      createElement(BackstageGalleryRing, {
        heading: 'GALLERY RING',
        items: [
          {
            id: 'r-1',
            title: 'Halo Poster',
            subtitle: 'Branding',
            imageUrl: '/api/media/halo.png',
          },
          {
            id: 'r-2',
            title: 'Glass Sleeve',
            subtitle: 'Editorial',
            imageUrl: '/api/media/glass.png',
          },
        ],
        activeIndex: 0,
        onSelectIndex: () => {},
        onExpandItem: () => {},
        expandLabel: 'Click to expand',
      }),
    );

    expect(html).toContain('GALLERY RING');
    expect(html).toContain('00');
    expect(html).toContain('01');
    expect(html).toContain('Halo Poster');
    expect(html).toContain('Glass Sleeve');
    expect(html).toContain('Branding');
    expect(html).toContain('Editorial');
    expect(html).toContain('/api/media/halo.png');
    expect(html).toContain('Click to expand');
  });

  it('renders ProjectGalleryLightbox in Gallery Ring mode by default with Grid view toggle', () => {
    const html = renderToStaticMarkup(
      createElement(ProjectGalleryLightbox, {
        projectTitle: 'Visual Identity',
        locale: 'en',
        images: [
          {
            id: 'img-a',
            projectId: 'p-1',
            imageUrl: '/api/media/a.png',
            storageKey: 'a.png',
            caption: 'Poster Alpha',
            sortOrder: 1,
          },
          {
            id: 'img-b',
            projectId: 'p-1',
            imageUrl: '/api/media/b.png',
            storageKey: 'b.png',
            caption: 'Poster Beta',
            sortOrder: 2,
          },
        ],
      }),
    );

    expect(html).toContain('aria-label="Project image gallery"');
    expect(html).toContain('GALLERY RING');
    expect(html).toContain('Poster Alpha');
    expect(html).toContain('Poster Beta');
    expect(html).toContain('2 images');
    expect(html).toContain('>Grid<');
  });
});

describe('OrbisShowcaseSection & Dark Frosted Folder Cards', () => {
  it('computes finite bounded poses for sphere, dome, helix, and tunnel layouts', () => {
    const modes = ['sphere', 'dome', 'helix', 'tunnel'] as const;
    for (const mode of modes) {
      const poses = Array.from({ length: 8 }, (_, idx) =>
        computeOrbisCardPose(idx, 8, mode, -0.1, 0.35, 1120, 540),
      );
      for (const pose of poses) {
        expect(Number.isFinite(pose.x)).toBe(true);
        expect(Number.isFinite(pose.y)).toBe(true);
        expect(Number.isFinite(pose.z)).toBe(true);
        expect(pose.scale).toBeGreaterThan(0);
        expect(pose.opacity).toBeGreaterThan(0);
        expect(pose.opacity).toBeLessThanOrEqual(1);
      }
      const uniqueX = new Set(poses.map((p) => p.x.toFixed(1)));
      expect(uniqueX.size).toBeGreaterThan(2);
    }
  });

  it('prefers custom visible showcase slides and falls back to project images when empty', () => {
    const proj = makeProject({
      id: 'p-fb',
      title: 'Fallback Project',
      slug: 'fallback-project',
      coverImageUrl: '/api/media/fallback.png',
    });
    const slide = {
      id: 'sl-1',
      title: 'Custom Slide',
      subtitle: 'Art',
      imageUrl: '/api/media/custom.png',
      linkUrl: '/works/fallback-project',
      sortOrder: 1,
      isVisible: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const hiddenSlide = { ...slide, id: 'sl-2', title: 'Hidden', isVisible: false };

    expect(resolveOrbisItems([slide, hiddenSlide], [proj], true)).toHaveLength(1);
    expect(resolveOrbisItems([slide], [proj], true)[0]?.title).toBe('Custom Slide');
    expect(resolveOrbisItems([hiddenSlide], [proj], true)[0]?.title).toBe('Fallback Project');
    expect(resolveOrbisItems([], [proj], false)).toEqual([]);
  });

  it('renders OrbisShowcaseSection with mode buttons, slides, and returns empty when no items exist', () => {
    expect(
      renderToStaticMarkup(
        createElement(OrbisShowcaseSection, {
          slides: [],
          projects: [],
          useProjectsFallback: false,
        }),
      ),
    ).toBe('');

    const html = renderToStaticMarkup(
      createElement(OrbisShowcaseSection, {
        slides: [
          {
            id: 'sl-a',
            title: 'Orbis Frame One',
            subtitle: '3D Art',
            imageUrl: '/api/media/orbis-1.png',
            linkUrl: 'https://example.com/work',
            sortOrder: 1,
            isVisible: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        projects: [],
        defaultLayout: 'helix',
        locale: 'en',
      }),
    );

    expect(html).toContain('ORBIS');
    expect(html).toContain('Sphere');
    expect(html).toContain('Dome');
    expect(html).toContain('Helix');
    expect(html).toContain('Tunnel');
    expect(html).toContain('Orbis Frame One');
    expect(html).toContain('/api/media/orbis-1.png');
  });

  it('renders TopNav with #showcase anchor only when showShowcase is enabled', () => {
    const withShowcase = renderToStaticMarkup(
      createElement(TopNav, {
        siteName: 'DXVV',
        showShowcase: true,
        showAbout: false,
        showFocusAreas: false,
        showWorks: true,
        showContact: false,
        locale: 'en',
      }),
    );
    expect(withShowcase).toContain('href="#showcase"');
    expect(withShowcase).toContain('3D Gallery');

    const withoutShowcase = renderToStaticMarkup(
      createElement(TopNav, {
        siteName: 'DXVV',
        showAbout: false,
        showFocusAreas: false,
        showWorks: true,
        showContact: false,
        locale: 'en',
      }),
    );
    expect(withoutShowcase).not.toContain('href="#showcase"');
  });

  it('renders dark frosted-glass folder cards with expand + button and item counts without nested buttons', () => {
    const html = renderToStaticMarkup(
      createElement(WorksSection, {
        categories: [
          {
            id: 'cat-m',
            name: 'Moodboard',
            slug: 'moodboard',
            description: '',
            previewImagesJson: '[]',
            sortOrder: 1,
          },
        ],
        projects: [makeProject({ id: 'p-m1', title: 'Art 1', slug: 'art-1', categoryId: 'cat-m' })],
        folderPreviews: {
          all: [{ id: 'a1', title: 'Art 1', slug: 'art-1', imageUrl: '/api/media/art1.png' }],
          moodboard: [{ id: 'm1', title: 'Art 1', slug: 'art-1', imageUrl: '/api/media/art1.png' }],
        },
        locale: 'en',
      }),
    );

    expect(html).toContain('Moodboard');
    expect(html).toMatch(/>1<\/span>\s*items/);
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toMatch(/<button[^>]*>(?:(?!<\/button>).)*<button/i);
  });
});

describe('HangingLampToggle (Vintage Edison Bulb)', () => {
  it('defaults to OFF (grayscale) unless localStorage explicitly stores "on"', () => {
    expect(resolveInitialLampState(null)).toBe(false);
    expect(resolveInitialLampState('off')).toBe(false);
    expect(resolveInitialLampState('invalid')).toBe(false);
    expect(resolveInitialLampState('on')).toBe(true);
  });

  it('renders OFF by default with grayscale backdrop veil, SVG Edison bulb, and localized prompts', () => {
    const thHtml = renderToStaticMarkup(createElement(HangingLampToggle, { locale: 'th' }));
    expect(thHtml).toContain('aria-pressed="false"');
    expect(thHtml).toContain('data-lamp-veil="on"');
    expect(thHtml).toContain('grayscale(1)');
    expect(thHtml).toContain('คลิกเปิดไฟ');
    expect(thHtml).toContain('<svg');

    const enHtml = renderToStaticMarkup(createElement(HangingLampToggle, { locale: 'en' }));
    expect(enHtml).toContain('aria-pressed="false"');
    expect(enHtml).toContain('Click to light up');
    expect(enHtml).toContain('Turn on the light for full color');
  });
});
