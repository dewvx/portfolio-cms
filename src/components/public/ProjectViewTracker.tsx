'use client';

import { useEffect } from 'react';

export type ProjectViewTrackerProps = {
  slug: string;
  isPublished: boolean;
};

export function ProjectViewTracker({ slug, isPublished }: ProjectViewTrackerProps) {
  useEffect(() => {
    if (!isPublished || !slug) {
      return;
    }

    const storageKey = `viewed_project:${slug}`;
    try {
      if (window.sessionStorage.getItem(storageKey) === '1') {
        return;
      }
      window.sessionStorage.setItem(storageKey, '1');
    } catch {
      // Proceed even if sessionStorage is unavailable.
    }

    void fetch(`/api/projects/${encodeURIComponent(slug)}/view`, {
      method: 'POST',
      keepalive: true,
    }).catch(() => {
      // Non-critical analytics request; ignore failures.
    });
  }, [slug, isPublished]);

  return null;
}
