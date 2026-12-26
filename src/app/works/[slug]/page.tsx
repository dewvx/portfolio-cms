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
import { BinderClip } from '@/components/public/CraftOrnaments';
import { MarkdownContent, safeUrlTransform } from '@/components/public/MarkdownContent';
import { ProjectGalleryLightbox } from '@/components/public/ProjectGalleryLightbox';
import { ProjectVideoEmbed } from '@/components/public/ProjectVideoEmbed';
import { ProjectViewTracker } from '@/components/public/ProjectViewTracker';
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
    project.client ? { label: t.projectDetail.clientLabel, value: project.client, icon: Building2 } : null,
  ].filter((item): item is { label: string; value: string; icon: typeof Calendar } => item !== null);

  return (
    <div className="min-h-screen bg-[#F6F8FC]">
      {project.isPublished && !session && (
        <ProjectViewTracker slug={project.slug} isPublished={project.isPublished} />
      )}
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
          className="border-b-2 border-amber-400 bg-amber-100 px-4 py-3 text-amber-950 sm:px-6"
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 text-sm">
            <p className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>{t.projectDetail.draftBanner}</span>
            </p>
            <Link
              href={`/admin/projects/${project.id}`}
              className="rounded-lg border border-amber-500 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-200"
            >
              {t.projectDetail.editInAdmin}
            </Link>
          </div>
        </div>
      )}

      <main>
        {/* Blueprint Header Section */}
        <section className="blueprint-grid relative overflow-x-clip px-4 pb-24 pt-10 text-[#FFFDF9] sm:px-6 sm:pb-28 sm:pt-12">
          <div className="mx-auto max-w-4xl">
            <Link
              href={backHref}
              className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/35 bg-[#071A42]/35 px-4 py-1.5 text-sm font-semibold text-[#FFFDF9] backdrop-blur-sm transition-colors hover:border-[#FFD23F] hover:bg-[#FFD23F] hover:text-[#071A42] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFD23F]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{showWorks ? t.projectDetail.backToWorks : t.projectDetail.backToHome}</span>
            </Link>

            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              {project.category && (
                <span className="rounded-full border-2 border-[#071A42] bg-[#DBEAFE] px-3.5 py-1 text-xs font-bold text-[#0D348C] sticker-shadow-sm">
                  {project.category.name}
                </span>
              )}
              {project.isFeatured && (
                <span className="font-display inline-flex items-center gap-1 rounded-full border-2 border-[#071A42] bg-[#FFD23F] px-3 py-1 text-xs font-bold text-[#071A42] sticker-shadow-sm">
                  <Star className="h-3.5 w-3.5 fill-[#071A42]" aria-hidden="true" />
                  <span>Featured</span>
                </span>
              )}
            </div>

            <h1 className="font-display text-balance text-3xl font-bold leading-tight tracking-tight text-[#FFFDF9] sm:text-5xl">
              {project.title}
            </h1>

            <p className="mt-4 max-w-3xl text-base leading-relaxed text-blue-100 sm:text-lg">
              {project.summary}
            </p>

            {/* Metadata strip */}
            {metadataItems.length > 0 && (
              <dl className="mt-8 grid grid-cols-1 gap-3 rounded-2xl border border-white/25 bg-[#071A42]/35 p-4 backdrop-blur-sm sm:grid-cols-3 sm:gap-5 sm:p-5">
                {metadataItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-200/35 bg-white/10 text-[#FFD23F]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
                          {item.label}
                        </dt>
                        <dd className="break-words text-sm font-semibold text-[#FFFDF9] sm:text-base">
                          {item.value}
                        </dd>
                      </div>
                    </div>
                  );
                })}
              </dl>
            )}

            {/* Tags & External Links */}
            {(project.tags.length > 0 || safeLinks.length > 0) && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                {project.tags.length > 0 && (
                  <ul className="flex flex-wrap gap-2">
                    {project.tags.map((tag) => (
                      <li
                        key={tag}
                        className="rounded-lg border border-white/30 bg-white/10 px-2.5 py-1 text-xs font-semibold text-blue-50"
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
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#071A42] bg-[#FFD23F] px-4 py-2 text-sm font-bold text-[#071A42] sticker-shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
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

        {/* Main Content Paper Zone */}
        <section className="paper-grid px-4 pb-20 sm:px-6">
          <div className="mx-auto max-w-4xl">
            {/* Pinned Cover Image overlapping blueprint edge */}
            {coverSrc && (
              <div className="relative z-10 -mt-16 mb-10 sm:-mt-20">
                <div className="pointer-events-none absolute -top-7 left-1/2 z-20 -translate-x-1/2">
                  <BinderClip color="pink" className="h-14 w-16" />
                </div>
                <div className="overflow-hidden rounded-2xl border-2 border-[#071A42] bg-[#FFFDF9] p-2.5 shadow-[0_24px_48px_-16px_rgba(7,26,66,0.42)] sm:p-4">
                  <div className="overflow-hidden rounded-xl border border-[#071A42]/20 bg-[#F6F8FC]">
                    <img
                      src={coverSrc}
                      alt={project.title}
                      className="max-h-[560px] w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Markdown Writeup Sheet */}
            {project.contentMarkdown.trim() && (
              <article
                className={`paper-sheet torn-paper rounded-2xl border-2 border-[#071A42] px-5 pb-12 pt-8 sm:px-10 sm:pt-10 ${
                  coverSrc ? '' : '-mt-16 relative z-10'
                }`}
              >
                <MarkdownContent content={project.contentMarkdown} />
              </article>
            )}

            {/* Embedded Project Video */}
            <ProjectVideoEmbed videoUrl={project.videoUrl} projectTitle={project.title} locale={locale} />

            {/* Gallery Lightbox */}
            <ProjectGalleryLightbox images={project.images} projectTitle={project.title} locale={locale} />

            {/* Previous / Next Published Project Navigation */}
            {(prevProject || nextProject) && (
              <nav
                aria-label={t.projectDetail.prevNextAria}
                className="mt-16 grid grid-cols-1 gap-4 border-t-2 border-dashed border-[#CBD5E1] pt-10 sm:grid-cols-2"
              >
                <div>
                  {prevProject && (
                    <Link
                      href={`/works/${prevProject.slug}`}
                      className="group flex h-full items-center gap-4 rounded-2xl border-2 border-[#071A42] bg-[#FFFDF9] p-4 sticker-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#DBEAFE]/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1557D6]"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#071A42]/25 bg-[#F6F8FC] text-[#1557D6] transition-transform group-hover:-translate-x-1">
                        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                          {t.projectDetail.prevProject}
                        </p>
                        <p className="font-display truncate text-sm font-bold text-[#071A42] sm:text-base">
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
                      className="group flex h-full items-center justify-end gap-4 rounded-2xl border-2 border-[#071A42] bg-[#FFFDF9] p-4 text-right sticker-shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-[#DBEAFE]/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1557D6]"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#475569]">
                          {t.projectDetail.nextProject}
                        </p>
                        <p className="font-display truncate text-sm font-bold text-[#071A42] sm:text-base">
                          {nextProject.title}
                        </p>
                      </div>
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#071A42]/25 bg-[#F6F8FC] text-[#1557D6] transition-transform group-hover:translate-x-1">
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

      {/* Compact Blueprint Footer */}
      <footer className="navy-grid border-t-4 border-[#071A42] px-4 py-8 text-blue-100 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 text-xs sm:flex-row sm:text-sm">
          <p>
            © {new Date().getFullYear()}{' '}
            <span className="font-display font-bold text-[#FFFDF9]">{siteName}</span>
          </p>
          <div className="flex items-center gap-4">
            {site?.contactEmail?.trim() && (
              <a
                href={`mailto:${site.contactEmail.trim()}`}
                className="font-semibold text-[#FFD23F] underline-offset-4 hover:underline"
              >
                {site.contactEmail.trim()}
              </a>
            )}
            <Link
              href={backHref}
              className="rounded-lg border border-white/25 bg-white/10 px-3 py-1 font-semibold text-[#FFFDF9] hover:bg-white/20"
            >
              {t.projectDetail.homeButton}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
