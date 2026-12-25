export type VideoPlatform = 'youtube' | 'tiktok' | 'instagram';

export type ParsedVideoEmbed = {
  platform: VideoPlatform;
  platformLabel: string;
  embedUrl: string;
  originalUrl: string;
  aspect: '16:9' | '9:16';
};

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;
const TIKTOK_PATH_REGEX = /^\/(?:@[^/]+\/video|embed\/v2|player\/v1)\/(\d{5,30})(?:\/.*)?$/;
const INSTAGRAM_PATH_REGEX = /^\/(reel|reels|p)\/([A-Za-z0-9_-]{5,40})(?:\/.*)?$/;

export function parseVideoEmbedUrl(rawUrl: string | null | undefined): ParsedVideoEmbed | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^(www\.|m\.)/, '');

  // YouTube (watch, youtu.be, embed, youtube-nocookie, shorts)
  if (
    hostname === 'youtube.com' ||
    hostname === 'youtu.be' ||
    hostname === 'youtube-nocookie.com'
  ) {
    let videoId: string | null = null;
    let isShorts = false;

    if (hostname === 'youtu.be') {
      const segment = parsed.pathname.split('/').filter(Boolean)[0] ?? '';
      videoId = segment;
    } else if (parsed.pathname === '/watch') {
      videoId = parsed.searchParams.get('v');
    } else {
      const match = parsed.pathname.match(/^\/(embed|shorts)\/([^/?#]+)/);
      if (match) {
        isShorts = match[1] === 'shorts';
        videoId = match[2];
      }
    }

    if (videoId && YOUTUBE_ID_REGEX.test(videoId)) {
      return {
        platform: 'youtube',
        platformLabel: isShorts ? 'YouTube Shorts' : 'YouTube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        originalUrl: trimmed,
        aspect: isShorts ? '9:16' : '16:9',
      };
    }

    return null;
  }

  // TikTok
  if (hostname === 'tiktok.com') {
    const match = parsed.pathname.match(TIKTOK_PATH_REGEX);
    if (match) {
      const videoId = match[1];
      return {
        platform: 'tiktok',
        platformLabel: 'TikTok',
        embedUrl: `https://www.tiktok.com/embed/v2/${videoId}`,
        originalUrl: trimmed,
        aspect: '9:16',
      };
    }
    return null;
  }

  // Instagram Reels & Posts
  if (hostname === 'instagram.com') {
    const match = parsed.pathname.match(INSTAGRAM_PATH_REGEX);
    if (match) {
      const kind = match[1] === 'p' ? 'p' : 'reel';
      const code = match[2];
      return {
        platform: 'instagram',
        platformLabel: kind === 'p' ? 'Instagram' : 'Instagram Reels',
        embedUrl: `https://www.instagram.com/${kind}/${code}/embed/`,
        originalUrl: trimmed,
        aspect: '9:16',
      };
    }
    return null;
  }

  return null;
}

export function isSupportedVideoUrl(value: string): boolean {
  return parseVideoEmbedUrl(value) !== null;
}
