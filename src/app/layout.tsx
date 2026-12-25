import type { Metadata } from 'next';
import { Instrument_Serif, Noto_Sans_Thai, Space_Grotesk } from 'next/font/google';
import type { ReactNode } from 'react';
import { prisma } from '@/server/db/prisma';
import { getMetadataBase } from '@/server/lib/site-url';
import './globals.css';

const notoSansThai = Noto_Sans_Thai({
  subsets: ['thai', 'latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-noto-sans-thai',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
  variable: '--font-instrument-serif',
  display: 'swap',
});

const DEFAULT_SITE_NAME = 'Portfolio Studio';
const DEFAULT_DESCRIPTION = 'Interactive portfolio showcasing brand identity, UI/UX, and visual design works.';

export async function generateMetadata(): Promise<Metadata> {
  try {
    const profile = await prisma.siteProfile.findUnique({
      where: { id: 1 },
      select: {
        siteName: true,
        metaDescription: true,
        ogImageUrl: true,
      },
    });

    const siteName = profile?.siteName?.trim() || DEFAULT_SITE_NAME;
    const description = profile?.metaDescription?.trim() || DEFAULT_DESCRIPTION;
    const ogImage = profile?.ogImageUrl?.trim() || undefined;

    return {
      metadataBase: getMetadataBase(),
      title: {
        default: siteName,
        template: `%s | ${siteName}`,
      },
      description,
      openGraph: {
        title: siteName,
        description,
        type: 'website',
        images: ogImage ? [{ url: ogImage }] : undefined,
      },
    };
  } catch {
    return {
      metadataBase: getMetadataBase(),
      title: {
        default: DEFAULT_SITE_NAME,
        template: `%s | ${DEFAULT_SITE_NAME}`,
      },
      description: DEFAULT_DESCRIPTION,
    };
  }
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="th"
      className={`${notoSansThai.variable} ${spaceGrotesk.variable} ${instrumentSerif.variable}`}
    >
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
