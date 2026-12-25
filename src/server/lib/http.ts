import { NextResponse } from 'next/server';
import { ZodError, z } from 'zod';
import { AppError, ValidationError } from './errors';
import { isSupportedVideoUrl } from './video-embed';

const ALLOWED_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

export const safeUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL is required')
  .refine(
    (value) => {
      if (value.startsWith('/')) {
        return !value.startsWith('//') && !value.startsWith('/\\');
      }
      try {
        const parsed = new URL(value);
        return ALLOWED_URL_PROTOCOLS.has(parsed.protocol);
      } catch {
        return false;
      }
    },
    { message: 'URL must use http, https, mailto, tel, or a relative path starting with /' },
  );

export const optionalSafeUrlSchema = z.union([safeUrlSchema, z.literal('')]).nullable().optional();

export const optionalVideoUrlSchema = z
  .union([
    z.string().trim().refine((val) => val === '' || isSupportedVideoUrl(val), {
      message: 'Video URL must be a valid YouTube, TikTok, or Instagram Reels link',
    }),
    z.null(),
  ])
  .optional();

export const externalLinkSchema = z.object({
  label: z.string().trim().min(1, 'Link label is required'),
  url: safeUrlSchema,
});

export const contactLinkSchema = z.object({
  label: z.string().trim().min(1, 'Link label is required'),
  url: safeUrlSchema,
  icon: z.string().optional().default(''),
});

export const profileMetaItemSchema = z.object({
  label: z.string().trim().min(1, 'Label is required'),
  value: z.string(),
});

export const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)),
});

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError('Invalid JSON payload');
  }
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Validation failed', details: error.flatten() },
      { status: 400 },
    );
  }

  if (error instanceof AppError) {
    return NextResponse.json(
      { error: error.message, ...(error.code ? { code: error.code } : {}) },
      { status: error.statusCode },
    );
  }

  console.error('Unhandled API error:', error);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
