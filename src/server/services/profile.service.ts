import type {
  Category,
  ExperienceItem,
  FocusArea,
  Prisma,
  ShowcaseSlide,
  SiteProfile,
  SkillItem,
} from '@prisma/client';
import { hashPassword, verifyPassword } from '../auth/password';
import { NotFoundError, ValidationError } from '../lib/errors';
import {
  type ContactLink,
  parseContactLinks,
  parseProfileMeta,
  parseStringArray,
  type ProfileMetaItem,
} from '../lib/json-fields';
import { revalidatePortfolio } from '../lib/revalidate';
import { normalizePreviewImages } from './category.service';
import {
  type FolderPreviewItem,
  PROJECT_INCLUDE,
  type ProjectDTO,
  selectFolderPreviews,
  toProjectDTO,
} from './project.service';
import {
  assertUniqueIds,
  cleanupMediaUrl,
  mapPrismaError,
  normalizeOptionalText,
  resolveAdapter,
  resolveDb,
  type ServiceDeps,
} from './shared';
import { normalizeShowcaseLayout, type ShowcaseLayout } from './showcase.service';

export type ContactLinkInput = {
  label: string;
  url: string;
  icon?: string;
};

export type SiteProfileDTO = {
  id: number;
  siteName: string;
  metaDescription: string;
  ogImageUrl: string | null;
  heroTitle: string;
  heroSubtitle: string;
  heroBadge: string;
  heroIntro: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  aboutBio: string;
  profileImageUrl: string | null;
  profileMeta: ProfileMetaItem[];
  resumeUrl: string | null;
  contactEmail: string;
  contactQrImageUrl: string | null;
  contactLinks: ContactLink[];
  showAbout: boolean;
  showFocusAreas: boolean;
  showWorks: boolean;
  showContact: boolean;
  showResume: boolean;
  showShowcase: boolean;
  showcaseDefaultLayout: ShowcaseLayout;
  showcaseUseProjectsFallback: boolean;
  allFolderPreviewImages: string[];
  updatedAt: Date;
};

export type PublicHomeData = {
  profile: SiteProfileDTO;
  experiences: ExperienceItem[];
  skills: SkillItem[];
  focusAreas: FocusArea[];
  categories: Category[];
  projects: ProjectDTO[];
  folderPreviews: Record<string, FolderPreviewItem[]>;
  showcaseSlides: ShowcaseSlide[];
};

export type AdminProfileBundle = {
  profile: SiteProfileDTO;
  experiences: ExperienceItem[];
  skills: SkillItem[];
  focusAreas: FocusArea[];
  showcaseSlides: ShowcaseSlide[];
};

export type TopProjectView = {
  id: string;
  title: string;
  slug: string;
  viewCount: number;
  isPublished: boolean;
};

export type DashboardStats = {
  totalProjects: number;
  publishedProjects: number;
  draftProjects: number;
  categoryCount: number;
  focusAreaCount: number;
  totalViews: number;
  topProjects: TopProjectView[];
  recentProjects: ProjectDTO[];
  isDefaultPassword: boolean;
};

export type UpdateSiteProfileInput = Partial<{
  heroTitle: string;
  heroSubtitle: string;
  heroBadge: string;
  heroIntro: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  aboutBio: string;
  profileImageUrl: string | null;
  profileMeta: ProfileMetaItem[];
  resumeUrl: string | null;
  contactEmail: string;
  contactQrImageUrl: string | null;
  contactLinks: ContactLinkInput[];
  showAbout: boolean;
  showFocusAreas: boolean;
  showWorks: boolean;
  showContact: boolean;
  showResume: boolean;
  showShowcase: boolean;
  showcaseDefaultLayout: ShowcaseLayout;
  showcaseUseProjectsFallback: boolean;
  allFolderPreviewImages: string[];
}>;

export type UpdateSeoSettingsInput = Partial<{
  siteName: string;
  metaDescription: string;
  ogImageUrl: string | null;
}>;

export type ExperienceInput = {
  period: string;
  title: string;
  organization: string;
  description?: string;
};

export type SkillInput = {
  name: string;
  group: string;
};

export type FocusAreaInput = {
  title: string;
  description: string;
  imageUrl?: string | null;
  isVisible?: boolean;
};

function toSiteProfileDTO(record: SiteProfile): SiteProfileDTO {
  const {
    profileMetaJson,
    contactLinksJson,
    allFolderPreviewImagesJson,
    showcaseDefaultLayout,
    ...rest
  } = record;
  return {
    ...rest,
    showcaseDefaultLayout: normalizeShowcaseLayout(showcaseDefaultLayout),
    profileMeta: parseProfileMeta(profileMetaJson),
    contactLinks: parseContactLinks(contactLinksJson),
    allFolderPreviewImages: parseStringArray(allFolderPreviewImagesJson),
  };
}

export async function getPublicHomeData(deps?: ServiceDeps): Promise<PublicHomeData> {
  const db = resolveDb(deps);
  const [profile, experiences, skills, focusAreas, categories, rawProjects, showcaseSlides] =
    await Promise.all([
      db.siteProfile.findUnique({ where: { id: 1 } }),
      db.experienceItem.findMany({ orderBy: { sortOrder: 'asc' } }),
      db.skillItem.findMany({ orderBy: { sortOrder: 'asc' } }),
      db.focusArea.findMany({ where: { isVisible: true }, orderBy: { sortOrder: 'asc' } }),
      db.category.findMany({ orderBy: { sortOrder: 'asc' } }),
      db.project.findMany({
        where: { isPublished: true },
        orderBy: { sortOrder: 'asc' },
        include: PROJECT_INCLUDE,
      }),
      db.showcaseSlide.findMany({ where: { isVisible: true }, orderBy: { sortOrder: 'asc' } }),
    ]);

  if (!profile) {
    throw new NotFoundError('Site profile not found');
  }

  const profileDTO = toSiteProfileDTO(profile);
  const projects = rawProjects.map(toProjectDTO);
  const folderPreviews: Record<string, FolderPreviewItem[]> = {
    all:
      profileDTO.allFolderPreviewImages.length > 0
        ? profileDTO.allFolderPreviewImages.map((imageUrl, idx) => ({
            id: `all-custom-${idx}`,
            title: '',
            slug: '',
            imageUrl,
          }))
        : selectFolderPreviews(projects, 4),
  };
  for (const category of categories) {
    const customImages = parseStringArray(category.previewImagesJson);
    folderPreviews[category.slug] =
      customImages.length > 0
        ? customImages.map((imageUrl, idx) => ({
            id: `${category.id}-custom-${idx}`,
            title: category.name,
            slug: category.slug,
            imageUrl,
          }))
        : selectFolderPreviews(
            projects.filter((project) => project.categoryId === category.id),
            4,
          );
  }

  return {
    profile: profileDTO,
    experiences,
    skills,
    focusAreas,
    categories,
    projects,
    folderPreviews,
    showcaseSlides,
  };
}

export async function getAdminProfileBundle(deps?: ServiceDeps): Promise<AdminProfileBundle> {
  const db = resolveDb(deps);
  const [profile, experiences, skills, focusAreas, showcaseSlides] = await Promise.all([
    db.siteProfile.findUnique({ where: { id: 1 } }),
    db.experienceItem.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.skillItem.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.focusArea.findMany({ orderBy: { sortOrder: 'asc' } }),
    db.showcaseSlide.findMany({ orderBy: { sortOrder: 'asc' } }),
  ]);

  if (!profile) {
    throw new NotFoundError('Site profile not found');
  }

  return {
    profile: toSiteProfileDTO(profile),
    experiences,
    skills,
    focusAreas,
    showcaseSlides,
  };
}

export async function getDashboardStats(deps?: ServiceDeps): Promise<DashboardStats> {
  const db = resolveDb(deps);
  const [
    totalProjects,
    publishedProjects,
    draftProjects,
    categoryCount,
    focusAreaCount,
    viewAgg,
    topProjects,
    recentProjects,
    admin,
  ] = await Promise.all([
    db.project.count(),
    db.project.count({ where: { isPublished: true } }),
    db.project.count({ where: { isPublished: false } }),
    db.category.count(),
    db.focusArea.count(),
    db.project.aggregate({ _sum: { viewCount: true } }),
    db.project.findMany({
      where: { isPublished: true },
      orderBy: [{ viewCount: 'desc' }, { sortOrder: 'asc' }],
      take: 5,
      select: {
        id: true,
        title: true,
        slug: true,
        viewCount: true,
        isPublished: true,
      },
    }),
    db.project.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 5,
      include: PROJECT_INCLUDE,
    }),
    db.adminUser.findFirst({ select: { isDefaultPassword: true } }),
  ]);

  return {
    totalProjects,
    publishedProjects,
    draftProjects,
    categoryCount,
    focusAreaCount,
    totalViews: viewAgg._sum.viewCount ?? 0,
    topProjects,
    recentProjects: recentProjects.map(toProjectDTO),
    isDefaultPassword: Boolean(admin?.isDefaultPassword),
  };
}

export async function updateSiteProfile(
  input: UpdateSiteProfileInput,
  deps?: ServiceDeps,
): Promise<SiteProfileDTO> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.siteProfile.findUnique({ where: { id: 1 } });
  if (!existing) {
    throw new NotFoundError('Site profile not found');
  }

  const data: Prisma.SiteProfileUpdateInput = {};
  if (input.heroTitle !== undefined) data.heroTitle = input.heroTitle;
  if (input.heroSubtitle !== undefined) data.heroSubtitle = input.heroSubtitle;
  if (input.heroBadge !== undefined) data.heroBadge = input.heroBadge;
  if (input.heroIntro !== undefined) data.heroIntro = input.heroIntro;
  if (input.heroPrimaryCta !== undefined) data.heroPrimaryCta = input.heroPrimaryCta;
  if (input.heroSecondaryCta !== undefined) data.heroSecondaryCta = input.heroSecondaryCta;
  if (input.aboutBio !== undefined) data.aboutBio = input.aboutBio;
  if (input.profileImageUrl !== undefined) {
    data.profileImageUrl = normalizeOptionalText(input.profileImageUrl);
  }
  if (input.profileMeta !== undefined) {
    data.profileMetaJson = JSON.stringify(input.profileMeta);
  }
  if (input.resumeUrl !== undefined) {
    data.resumeUrl = normalizeOptionalText(input.resumeUrl);
  }
  if (input.contactEmail !== undefined) data.contactEmail = input.contactEmail;
  if (input.contactQrImageUrl !== undefined) {
    data.contactQrImageUrl = normalizeOptionalText(input.contactQrImageUrl);
  }
  if (input.contactLinks !== undefined) {
    data.contactLinksJson = JSON.stringify(
      input.contactLinks.map((link) => ({
        label: link.label,
        url: link.url,
        icon: link.icon ?? '',
      })),
    );
  }
  if (input.showAbout !== undefined) data.showAbout = input.showAbout;
  if (input.showFocusAreas !== undefined) data.showFocusAreas = input.showFocusAreas;
  if (input.showWorks !== undefined) data.showWorks = input.showWorks;
  if (input.showContact !== undefined) data.showContact = input.showContact;
  if (input.showResume !== undefined) data.showResume = input.showResume;
  if (input.showShowcase !== undefined) data.showShowcase = input.showShowcase;
  if (input.showcaseDefaultLayout !== undefined) {
    data.showcaseDefaultLayout = normalizeShowcaseLayout(input.showcaseDefaultLayout);
  }
  if (input.showcaseUseProjectsFallback !== undefined) {
    data.showcaseUseProjectsFallback = input.showcaseUseProjectsFallback;
  }

  let removedAllFolderImages: string[] = [];
  if (input.allFolderPreviewImages !== undefined) {
    const previousImages = parseStringArray(existing.allFolderPreviewImagesJson);
    const nextImages = normalizePreviewImages(input.allFolderPreviewImages);
    const nextSet = new Set(nextImages);
    removedAllFolderImages = previousImages.filter((url) => !nextSet.has(url));
    data.allFolderPreviewImagesJson = JSON.stringify(nextImages);
  }

  const updated = await db.siteProfile.update({
    where: { id: 1 },
    data,
  });

  if (
    input.profileImageUrl !== undefined &&
    existing.profileImageUrl &&
    existing.profileImageUrl !== updated.profileImageUrl
  ) {
    await cleanupMediaUrl(existing.profileImageUrl, db, adapter);
  }
  if (
    input.contactQrImageUrl !== undefined &&
    existing.contactQrImageUrl &&
    existing.contactQrImageUrl !== updated.contactQrImageUrl
  ) {
    await cleanupMediaUrl(existing.contactQrImageUrl, db, adapter);
  }
  if (
    input.resumeUrl !== undefined &&
    existing.resumeUrl &&
    existing.resumeUrl !== updated.resumeUrl
  ) {
    await cleanupMediaUrl(existing.resumeUrl, db, adapter);
  }
  for (const removedUrl of removedAllFolderImages) {
    await cleanupMediaUrl(removedUrl, db, adapter);
  }

  revalidatePortfolio();
  return toSiteProfileDTO(updated);
}

export async function updateSeoSettings(
  input: UpdateSeoSettingsInput,
  deps?: ServiceDeps,
): Promise<SiteProfileDTO> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.siteProfile.findUnique({ where: { id: 1 } });
  if (!existing) {
    throw new NotFoundError('Site profile not found');
  }

  const data: Prisma.SiteProfileUpdateInput = {};
  if (input.siteName !== undefined) data.siteName = input.siteName;
  if (input.metaDescription !== undefined) data.metaDescription = input.metaDescription;
  if (input.ogImageUrl !== undefined) {
    data.ogImageUrl = normalizeOptionalText(input.ogImageUrl);
  }

  const updated = await db.siteProfile.update({
    where: { id: 1 },
    data,
  });

  if (
    input.ogImageUrl !== undefined &&
    existing.ogImageUrl &&
    existing.ogImageUrl !== updated.ogImageUrl
  ) {
    await cleanupMediaUrl(existing.ogImageUrl, db, adapter);
  }

  revalidatePortfolio();
  return toSiteProfileDTO(updated);
}

export async function changeAdminPassword(
  adminId: string,
  currentPassword: string,
  newPassword: string,
  deps?: ServiceDeps,
): Promise<{ updated: true }> {
  const db = resolveDb(deps);

  const admin = await db.adminUser.findUnique({ where: { id: adminId } });
  if (!admin) {
    throw new NotFoundError('Admin user not found');
  }

  if (!verifyPassword(currentPassword, admin.passwordHash)) {
    throw new ValidationError('Current password is incorrect');
  }

  if (newPassword.length < 8) {
    throw new ValidationError('New password must be at least 8 characters long');
  }

  await db.adminUser.update({
    where: { id: adminId },
    data: {
      passwordHash: hashPassword(newPassword),
      isDefaultPassword: false,
    },
  });

  return { updated: true };
}

export async function createExperienceItem(
  input: ExperienceInput,
  deps?: ServiceDeps,
): Promise<ExperienceItem> {
  const db = resolveDb(deps);
  const maxSort = await db.experienceItem.aggregate({ _max: { sortOrder: true } });
  const created = await db.experienceItem.create({
    data: {
      period: input.period,
      title: input.title,
      organization: input.organization,
      description: input.description ?? '',
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    },
  });
  revalidatePortfolio();
  return created;
}

export async function updateExperienceItem(
  id: string,
  input: Partial<ExperienceInput>,
  deps?: ServiceDeps,
): Promise<ExperienceItem> {
  const db = resolveDb(deps);
  const data: Prisma.ExperienceItemUpdateInput = {};
  if (input.period !== undefined) data.period = input.period;
  if (input.title !== undefined) data.title = input.title;
  if (input.organization !== undefined) data.organization = input.organization;
  if (input.description !== undefined) data.description = input.description;

  try {
    const updated = await db.experienceItem.update({ where: { id }, data });
    revalidatePortfolio();
    return updated;
  } catch (err) {
    mapPrismaError(err, { notFound: 'Experience item not found' });
  }
}

export async function deleteExperienceItem(
  id: string,
  deps?: ServiceDeps,
): Promise<{ deletedId: string }> {
  const db = resolveDb(deps);
  try {
    await db.experienceItem.delete({ where: { id } });
    revalidatePortfolio();
    return { deletedId: id };
  } catch (err) {
    mapPrismaError(err, { notFound: 'Experience item not found' });
  }
}

export async function reorderExperienceItems(
  orderedIds: string[],
  deps?: ServiceDeps,
): Promise<void> {
  const db = resolveDb(deps);
  assertUniqueIds(orderedIds, 'experience item');
  if (orderedIds.length === 0) return;

  try {
    await db.$transaction(
      orderedIds.map((id, index) =>
        db.experienceItem.update({ where: { id }, data: { sortOrder: index + 1 } }),
      ),
    );
    revalidatePortfolio();
  } catch (err) {
    mapPrismaError(err, { notFound: 'One or more experience items were not found' });
  }
}

export async function createSkillItem(input: SkillInput, deps?: ServiceDeps): Promise<SkillItem> {
  const db = resolveDb(deps);
  const maxSort = await db.skillItem.aggregate({ _max: { sortOrder: true } });
  const created = await db.skillItem.create({
    data: {
      name: input.name,
      group: input.group,
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    },
  });
  revalidatePortfolio();
  return created;
}

export async function updateSkillItem(
  id: string,
  input: Partial<SkillInput>,
  deps?: ServiceDeps,
): Promise<SkillItem> {
  const db = resolveDb(deps);
  const data: Prisma.SkillItemUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.group !== undefined) data.group = input.group;

  try {
    const updated = await db.skillItem.update({ where: { id }, data });
    revalidatePortfolio();
    return updated;
  } catch (err) {
    mapPrismaError(err, { notFound: 'Skill item not found' });
  }
}

export async function deleteSkillItem(
  id: string,
  deps?: ServiceDeps,
): Promise<{ deletedId: string }> {
  const db = resolveDb(deps);
  try {
    await db.skillItem.delete({ where: { id } });
    revalidatePortfolio();
    return { deletedId: id };
  } catch (err) {
    mapPrismaError(err, { notFound: 'Skill item not found' });
  }
}

export async function reorderSkillItems(orderedIds: string[], deps?: ServiceDeps): Promise<void> {
  const db = resolveDb(deps);
  assertUniqueIds(orderedIds, 'skill item');
  if (orderedIds.length === 0) return;

  try {
    await db.$transaction(
      orderedIds.map((id, index) =>
        db.skillItem.update({ where: { id }, data: { sortOrder: index + 1 } }),
      ),
    );
    revalidatePortfolio();
  } catch (err) {
    mapPrismaError(err, { notFound: 'One or more skill items were not found' });
  }
}

export async function createFocusArea(
  input: FocusAreaInput,
  deps?: ServiceDeps,
): Promise<FocusArea> {
  const db = resolveDb(deps);
  const maxSort = await db.focusArea.aggregate({ _max: { sortOrder: true } });
  const created = await db.focusArea.create({
    data: {
      title: input.title,
      description: input.description,
      imageUrl: normalizeOptionalText(input.imageUrl),
      isVisible: input.isVisible ?? true,
      sortOrder: (maxSort._max.sortOrder ?? 0) + 1,
    },
  });
  revalidatePortfolio();
  return created;
}

export async function updateFocusArea(
  id: string,
  input: Partial<FocusAreaInput>,
  deps?: ServiceDeps,
): Promise<FocusArea> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.focusArea.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Focus area not found');
  }

  const data: Prisma.FocusAreaUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.imageUrl !== undefined) data.imageUrl = normalizeOptionalText(input.imageUrl);
  if (input.isVisible !== undefined) data.isVisible = input.isVisible;

  const updated = await db.focusArea.update({ where: { id }, data });

  if (
    input.imageUrl !== undefined &&
    existing.imageUrl &&
    existing.imageUrl !== updated.imageUrl
  ) {
    await cleanupMediaUrl(existing.imageUrl, db, adapter);
  }

  revalidatePortfolio();
  return updated;
}

export async function deleteFocusArea(
  id: string,
  deps?: ServiceDeps,
): Promise<{ deletedId: string }> {
  const db = resolveDb(deps);
  const adapter = resolveAdapter(deps);

  const existing = await db.focusArea.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Focus area not found');
  }

  await db.focusArea.delete({ where: { id } });
  await cleanupMediaUrl(existing.imageUrl, db, adapter);

  revalidatePortfolio();
  return { deletedId: id };
}

export async function reorderFocusAreas(orderedIds: string[], deps?: ServiceDeps): Promise<void> {
  const db = resolveDb(deps);
  assertUniqueIds(orderedIds, 'focus area');
  if (orderedIds.length === 0) return;

  try {
    await db.$transaction(
      orderedIds.map((id, index) =>
        db.focusArea.update({ where: { id }, data: { sortOrder: index + 1 } }),
      ),
    );
    revalidatePortfolio();
  } catch (err) {
    mapPrismaError(err, { notFound: 'One or more focus areas were not found' });
  }
}
