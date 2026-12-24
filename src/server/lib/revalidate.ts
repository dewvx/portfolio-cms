import { revalidatePath } from 'next/cache';

export function revalidatePortfolio(slugs?: string[]): void {
  try {
    revalidatePath('/');
    for (const slug of slugs ?? []) {
      if (slug) {
        revalidatePath(`/works/${slug}`);
      }
    }
  } catch {
    // Ignore errors when called outside a Next.js request context (e.g. unit tests).
  }
}
