export const DEFAULT_SITE_URL = 'http://localhost:3000';

export function getMetadataBase(
  rawUrl: string | undefined = process.env.NEXT_PUBLIC_SITE_URL,
): URL {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return new URL(DEFAULT_SITE_URL);
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed;
    }
  } catch {
    // Fall through to default URL
  }

  return new URL(DEFAULT_SITE_URL);
}
