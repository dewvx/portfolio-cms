import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Calendar,
  Star,
} from 'lucide-react';
import { AmbientAura } from '@/components/public/AmbientAura';
import { HangingLampToggle } from '@/components/public/HangingLampToggle';
import {
  CompassDialRing,
  CrosshairMark,
  CuttingMatRuler,
  HudBarcode,
  PlanetOrbitIcon,
} from '@/components/public/CraftOrnaments';
import { MarkdownContent, safeUrlTransform } from '@/components/public/MarkdownContent';
import { ProjectGalleryLightbox } from '@/components/public/ProjectGalleryLightbox';
import { ProjectVideoEmbed } from '@/components/public/ProjectVideoEmbed';
import { ProjectViewTracker } from '@/components/public/ProjectViewTracker';
import { ScrollProgressBar } from '@/components/public/ScrollProgressBar';
import { TopNav } from '@/components/public/TopNav';
import { getPublicUiCopy } from '@/components/public/i18n';
import { getAdminSession } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { getRequestLocale } from '@/server/lib/locale';
import { getPublicProjectBySlug } from '@/server/services/project.service';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ slug: string }>;
};

async function readAdminSessionSafely() {
  try {
    return await getAdminSession();
  } catch {
    return null;
  }
}

async function readSiteShellSafely() {
  try {
    return await prisma.siteProfile.findUnique({
      where: { id: 1 },
      select: {
        siteName: true,
        ogImageUrl: true,
        contactEmail: true,
        showAbout: true,
        showFocusAreas: true,
        showWorks: true,
        showContact: true,
      },
    });
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const session = await readAdminSessionSafely();
  const [result, site] = await Promise.all([
    getPublicProjectBySlug(slug, { includeDrafts: Boolean(session) }),
    readSiteShellSafely(),
  ]);

  if (!result) {
    return {
      title: 'ไม่พบผลงาน',
    };
  }

  const { project } = result;
  const ogImage = project.coverImageUrl || project.images[0]?.imageUrl || site?.ogImageUrl || undefined;

  return {
    title: project.title,
    description: project.summary,
    openGraph: {
      title: project.title,
      description: project.summary,
      type: 'article',
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
  };
}

export default async function ProjectDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const session = await readAdminSessionSafely();
  const [result, site, locale] = await Promise.all([
    getPublicProjectBySlug(slug, { includeDrafts: Boolean(session) }),
    readSiteShellSafely(),
    getRequestLocale(),
  ]);

  if (!result) {
    notFound();
  }

  const t = getPublicUiCopy(locale);
  const { project, prevProject, nextProject } = result;
  const siteName = site?.siteName?.trim() || 'Portfolio Studio';
  const showWorks = site?.showWorks ?? true;
  const backHref = showWorks ? '/#works' : '/';
  const coverSrc = project.coverImageUrl || project.images[0]?.imageUrl || null;
  const safeLinks = project.links
    .map((link) => ({ ...link, safeUrl: safeUrlTransform(link.url) }))
    .filter((link) => Boolean(link.safeUrl));

  const metadataItems = [
    project.year ? { label: t.projectDetail.yearLabel, value: project.year, icon: Calendar } : null,
    project.role ? { label: t.projectDetail.roleLabel, value: project.role, icon: Briefcase } : null,
    project.client
      ? { label: t.projectDetail.clientLabel, value: project.client, icon: Building2 }
      : null,
  ].filter(
    (item): item is { label: string; value: string; icon: typeof Calendar } => item !== null,
  );

  return (
    <div className="relative min-h-screen bg-[#040817] text-[#F5F3EE]">
      <ScrollProgressBar />
      <AmbientAura />
      <HangingLampToggle locale={locale} />

      {project.isPublished && !session && (
        <ProjectViewTracker slug={project.slug} isPublished={project.isPublished} />
      )}

      <div className="relative z-10">
        <TopNav
          siteName={siteName}
          showAbout={site?.showAbout ?? true}
          showFocusAreas={site?.showFocusAreas ?? true}
          showWorks={showWorks}
          showContact={site?.showContact ?? true}
          hrefPrefix="/"
          locale={locale}
        />

        {/* Amber Draft Preview Banner for authenticated admins viewing unpublished drafts */}
        {!project.isPublished && session && (
          <div
            role="status"
            className="border-b border-amber-500/40 bg-amber-500/12 px-4 py-3 text-amber-200 backdrop-blur-md sm:px-6"
          >
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 text-sm">
              <p className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                <span>{t.projectDetail.draftBanner}</span>
              </p>
              <Link
                href={`/admin/projects/${project.id}`}
                className="rounded-lg border border-amber-400/50 bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-400 hover:text-[#040817]"
              >
                {t.projectDetail.editInAdmin}
              </Link>
            </div>
          </div>
        )}

        <main>
          {/* Sapphire-Prism Editorial Case Study Header */}
          <section className="obsidian-stage relative overflow-x-clip px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-0 -z-0 overflow-hidden opacity-40"
            >
              <CompassDialRing className="dial-spin h-[440px] w-[440px] translate-x-1/4 -translate-y-1/4 text-sky-300/40" />
            </div>

            <div className="relative z-10 mx-auto max-w-4xl">
              <CuttingMatRuler className="mb-8" />

              <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={backHref}
                  className="inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-[#08163B]/80 px-4 py-1.5 text-sm font-medium text-sky-100 backdrop-blur-sm transition-colors hover:border-[#F5C451]/70 hover:text-[#F5C451] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/35"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{showWorks ? t.projectDetail.backToWorks : t.projectDetail.backToHome}</span>
                </Link>

                <span
                  aria-hidden="true"
                  className="hidden items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.22em] text-sky-200/70 sm:inline-flex"
                >
                  <CrosshairMark double />
                  <span>CASE ARCHIVE // DXVV</span>
                  <PlanetOrbitIcon className="h-4 w-6 text-[#F5C451]" />
                </span>
              </div>

              <div className="mb-4 flex flex-wrap items-center gap-2.5">
                {project.category && (
                  <span className="glossy-pill rounded-full px-3.5 py-1 text-xs font-semibold text-white">
                    {project.category.name}
                  </span>
                )}
                {project.isFeatured && (
                  <span className="font-display inline-flex items-center gap-1 rounded-full bg-[#F5C451] px-3 py-1 text-xs font-bold text-[#040817] shadow-[0_0_16px_-2px_rgba(245,196,81,0.65)]">
                    <Star className="h-3.5 w-3.5 fill-[#040817]" aria-hidden="true" />
                    <span>Featured</span>
                  </span>
                )}
              </div>

              <h1 className="font-display text-balance text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
                {project.title}
              </h1>

              <p className="mt-4 max-w-3xl text-base leading-relaxed text-sky-100/85 sm:text-lg">
                {project.summary}
              </p>

              {/* Cyber-HUD Metadata Strip */}
              {metadataItems.length > 0 && (
                <div className="aura-card mt-8 overflow-hidden rounded-2xl">
                  <div
                    aria-hidden="true"
                    className="flex items-center justify-between border-b border-sky-300/15 bg-[#04091E]/60 px-5 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-sky-300/75"
                  >
                    <span>PROJECT SPECIFICATION</span>
                    <HudBarcode className="h-3.5 w-16 text-sky-200/50" />
                  </div>
                  <dl className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-3 sm:gap-5 sm:p-5">
                    {metadataItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div key={item.label} className="flex items-start gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#F5C451]/40 bg-[#F5C451]/12 text-[#F5C451]">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <dt className="text-[11px] font-semibold uppercase tracking-wider text-sky-300/70">
                              {item.label}
                            </dt>
                            <dd className="break-words text-sm font-semibold text-white sm:text-base">
                              {item.value}
                            </dd>
                          </div>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              )}

              {/* Tags & External Links */}
              {(project.tags.length > 0 || safeLinks.length > 0) && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  {project.tags.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {project.tags.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-lg border border-sky-300/20 bg-[#071438]/75 px-2.5 py-1 text-xs font-medium text-sky-100"
                        >
                          #{tag}
                        </li>
                      ))}
                    </ul>
                  )}

                  {safeLinks.length > 0 && (
                    <div className="flex flex-wrap gap-2.5">
                      {safeLinks.map((link, idx) => (
                        <a
                          key={`${link.label}-${idx}`}
                          href={link.safeUrl}
                          target={link.safeUrl.startsWith('http') ? '_blank' : undefined}
                          rel={link.safeUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5C451] px-4 py-2 text-sm font-bold text-[#040817] shadow-[0_0_22px_-4px_rgba(245,196,81,0.6)] transition-transform hover:-translate-y-0.5 hover:bg-[#FAD474] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/40"
                        >
                          <span>{link.label}</span>
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Main Content Zone */}
          <section className="px-4 pb-20 sm:px-6">
            <div className="mx-auto max-w-4xl">
              {/* Cover Image Frame */}
              {coverSrc && (
                <div className="aura-card mb-10 overflow-hidden rounded-2xl p-2.5 sm:p-4">
                  <div className="overflow-hidden rounded-xl border border-sky-200/20 bg-[#030714]">
                    <img
                      src={coverSrc}
                      alt={project.title}
                      className="max-h-[580px] w-full object-cover"
                    />
                  </div>
                </div>
              )}

              {/* Markdown Writeup Sheet */}
              {project.contentMarkdown.trim() && (
                <article className="aura-card rounded-2xl px-5 py-8 sm:px-10 sm:py-10">
                  <MarkdownContent content={project.contentMarkdown} tone="dark" />
                </article>
              )}

              {/* Embedded Project Video */}
              <ProjectVideoEmbed
                videoUrl={project.videoUrl}
                projectTitle={project.title}
                locale={locale}
              />

              {/* Gallery Lightbox */}
              <ProjectGalleryLightbox
                images={project.images}
                projectTitle={project.title}
                locale={locale}
              />

              {/* Previous / Next Published Project Navigation */}
              {(prevProject || nextProject) && (
                <nav
                  aria-label={t.projectDetail.prevNextAria}
                  className="mt-16 grid grid-cols-1 gap-4 border-t border-sky-300/15 pt-10 sm:grid-cols-2"
                >
                  <div>
                    {prevProject && (
                      <Link
                        href={`/works/${prevProject.slug}`}
                        className="aura-card aura-card-interactive group flex h-full items-center gap-4 rounded-2xl p-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/45"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/25 bg-[#08163B] text-[#F5C451] transition-transform group-hover:-translate-x-1">
                          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300/70">
                            {t.projectDetail.prevProject}
                          </p>
                          <p className="font-display truncate text-sm font-bold text-white sm:text-base">
                            {prevProject.title}
                          </p>
                        </div>
                      </Link>
                    )}
                  </div>

                  <div>
                    {nextProject && (
                      <Link
                        href={`/works/${nextProject.slug}`}
                        className="aura-card aura-card-interactive group flex h-full items-center justify-end gap-4 rounded-2xl p-4 text-right focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F5C451]/45"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300/70">
                            {t.projectDetail.nextProject}
                          </p>
                          <p className="font-display truncate text-sm font-bold text-white sm:text-base">
                            {nextProject.title}
                          </p>
                        </div>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/25 bg-[#08163B] text-[#F5C451] transition-transform group-hover:translate-x-1">
                          <ArrowRight className="h-5 w-5" aria-hidden="true" />
                        </span>
                      </Link>
                    )}
                  </div>
                </nav>
              )}
            </div>
          </section>
        </main>

        {/* Compact Sapphire-Obsidian Footer */}
        <footer className="border-t border-sky-300/15 bg-[#040817]/90 px-4 py-8 text-sky-100/70 sm:px-6">
          <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 text-xs sm:flex-row sm:text-sm">
            <p>
              © {new Date().getFullYear()}{' '}
              <span className="font-display font-bold text-white">{siteName}</span>
            </p>
            <div className="flex items-center gap-4">
              {site?.contactEmail?.trim() && (
                <a
                  href={`mailto:${site.contactEmail.trim()}`}
                  className="font-medium text-[#F5C451] underline-offset-4 hover:underline"
                >
                  {site.contactEmail.trim()}
                </a>
              )}
              <Link
                href={backHref}
                className="rounded-lg border border-sky-300/25 bg-[#08163B]/80 px-3 py-1 font-medium text-white transition-colors hover:border-[#F5C451]/60 hover:text-[#F5C451]"
              >
                {t.projectDetail.homeButton}
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
