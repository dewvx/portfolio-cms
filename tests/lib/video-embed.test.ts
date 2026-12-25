import { describe, expect, it } from 'vitest';
import { isSupportedVideoUrl, parseVideoEmbedUrl } from '@/server/lib/video-embed';

describe('parseVideoEmbedUrl', () => {
  it('parses YouTube watch, youtu.be, embed, and youtube-nocookie links as 16:9', () => {
    const id = 'dQw4w9WgXcQ';
    const cases = [
      `https://www.youtube.com/watch?v=${id}`,
      `https://m.youtube.com/watch?v=${id}&t=42s`,
      `https://youtu.be/${id}?si=abc`,
      `https://www.youtube.com/embed/${id}`,
      `https://www.youtube-nocookie.com/embed/${id}`,
    ];

    for (const url of cases) {
      const parsed = parseVideoEmbedUrl(url);
      expect(parsed).toEqual({
        platform: 'youtube',
        platformLabel: 'YouTube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        originalUrl: url,
        aspect: '16:9',
      });
      expect(isSupportedVideoUrl(url)).toBe(true);
    }
  });

  it('parses YouTube Shorts links as 9:16', () => {
    const url = 'https://www.youtube.com/shorts/dQw4w9WgXcQ?feature=share';
    expect(parseVideoEmbedUrl(url)).toEqual({
      platform: 'youtube',
      platformLabel: 'YouTube Shorts',
      embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
      originalUrl: url,
      aspect: '9:16',
    });
  });

  it('parses TikTok video links as 9:16', () => {
    const url = 'https://www.tiktok.com/@dewvx/video/7401234567890123456?is_from_webapp=1';
    expect(parseVideoEmbedUrl(url)).toEqual({
      platform: 'tiktok',
      platformLabel: 'TikTok',
      embedUrl: 'https://www.tiktok.com/embed/v2/7401234567890123456',
      originalUrl: url,
      aspect: '9:16',
    });
  });

  it('parses Instagram Reels and post links as 9:16', () => {
    expect(parseVideoEmbedUrl('https://www.instagram.com/reel/C9AbCdEf123/')).toEqual({
      platform: 'instagram',
      platformLabel: 'Instagram Reels',
      embedUrl: 'https://www.instagram.com/reel/C9AbCdEf123/embed/',
      originalUrl: 'https://www.instagram.com/reel/C9AbCdEf123/',
      aspect: '9:16',
    });

    expect(parseVideoEmbedUrl('https://instagram.com/reels/C9AbCdEf123/?igsh=xyz')).toEqual({
      platform: 'instagram',
      platformLabel: 'Instagram Reels',
      embedUrl: 'https://www.instagram.com/reel/C9AbCdEf123/embed/',
      originalUrl: 'https://instagram.com/reels/C9AbCdEf123/?igsh=xyz',
      aspect: '9:16',
    });

    expect(parseVideoEmbedUrl('https://www.instagram.com/p/C9Post_123/')).toEqual({
      platform: 'instagram',
      platformLabel: 'Instagram',
      embedUrl: 'https://www.instagram.com/p/C9Post_123/embed/',
      originalUrl: 'https://www.instagram.com/p/C9Post_123/',
      aspect: '9:16',
    });
  });

  it('rejects null, empty, unsafe schemes, lookalike domains, and unsupported paths', () => {
    const invalidCases = [
      null,
      undefined,
      '',
      '   ',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ',
      'https://vimeo.com/12345678',
      'https://www.tiktok.com/@dewvx/photo/7401234567890123456',
      'https://www.youtube.com/watch?v=short',
      'https://www.instagram.com/dewvx/',
      'not-a-url',
    ];

    for (const url of invalidCases) {
      expect(parseVideoEmbedUrl(url)).toBeNull();
      if (typeof url === 'string') {
        expect(isSupportedVideoUrl(url)).toBe(false);
      }
    }
  });
});
