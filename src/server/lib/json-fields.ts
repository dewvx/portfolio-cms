export type ExternalLink = {
  label: string;
  url: string;
};

export type ProfileMetaItem = {
  label: string;
  value: string;
};

export type ContactLink = {
  label: string;
  url: string;
  icon: string;
};

function parseJsonArray(raw: string): unknown[] | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseStringArray(raw: string): string[] {
  const items = parseJsonArray(raw);
  if (!items || !items.every((item): item is string => typeof item === 'string')) {
    return [];
  }
  return items;
}

export function parseExternalLinks(raw: string): ExternalLink[] {
  const items = parseJsonArray(raw);
  if (!items) return [];

  const result: ExternalLink[] = [];
  for (const item of items) {
    if (!isRecord(item) || typeof item.label !== 'string' || typeof item.url !== 'string') {
      return [];
    }
    result.push({ label: item.label, url: item.url });
  }
  return result;
}

export function parseProfileMeta(raw: string): ProfileMetaItem[] {
  const items = parseJsonArray(raw);
  if (!items) return [];

  const result: ProfileMetaItem[] = [];
  for (const item of items) {
    if (!isRecord(item) || typeof item.label !== 'string' || typeof item.value !== 'string') {
      return [];
    }
    result.push({ label: item.label, value: item.value });
  }
  return result;
}

export function parseContactLinks(raw: string): ContactLink[] {
  const items = parseJsonArray(raw);
  if (!items) return [];

  const result: ContactLink[] = [];
  for (const item of items) {
    if (
      !isRecord(item) ||
      typeof item.label !== 'string' ||
      typeof item.url !== 'string' ||
      (item.icon !== undefined && typeof item.icon !== 'string')
    ) {
      return [];
    }
    // Allow omitted icon (defaults to '') to match Task 1 prisma/seed.ts contactLinksJson.
    result.push({ label: item.label, url: item.url, icon: item.icon ?? '' });
  }
  return result;
}
