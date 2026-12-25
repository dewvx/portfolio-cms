export function moveItem<T>(items: T[], index: number, direction: 'up' | 'down'): T[] {
  if (index < 0 || index >= items.length) {
    return items.slice();
  }

  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= items.length) {
    return items.slice();
  }

  const next = items.slice();
  const temp = next[index];
  next[index] = next[targetIndex];
  next[targetIndex] = temp;
  return next;
}

export function reorderList<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length
  ) {
    return items.slice();
  }

  const next = items.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function parseTagsInput(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of raw.split(/[,\n]/)) {
    const trimmed = part.trim();
    if (!trimmed) {
      continue;
    }
    const key = trimmed.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(trimmed);
  }

  return result;
}

export function slugifyPreview(title: string): string {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const SAFE_ADMIN_NEXT_REGEX = /^\/admin(\/[^\\]*)?$/;

export function sanitizeNextPath(raw: string | null | undefined): string {
  if (typeof raw !== 'string' || raw.length === 0 || raw.startsWith('//')) {
    return '/admin';
  }
  return SAFE_ADMIN_NEXT_REGEX.test(raw) ? raw : '/admin';
}

export function formatAdminDate(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Bangkok',
  }).format(date);
}

export async function extractApiError(response: Response, fallback: string): Promise<string> {
  try {
    const payload: unknown = await response.json();
    if (payload && typeof payload === 'object') {
      const record = payload as {
        error?: unknown;
        details?: { fieldErrors?: Record<string, string[] | undefined> };
      };
      const fieldErrors = record.details?.fieldErrors;
      if (fieldErrors) {
        const messages = Object.entries(fieldErrors)
          .flatMap(([field, errs]) => (errs ?? []).map((msg) => `${field}: ${msg}`))
          .filter(Boolean);
        if (messages.length > 0) {
          return messages.join(', ');
        }
      }
      if (typeof record.error === 'string' && record.error.trim().length > 0) {
        return record.error;
      }
    }
  } catch {
    // Non-JSON error body
  }
  return fallback;
}
