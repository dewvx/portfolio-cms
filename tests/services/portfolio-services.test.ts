import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { hashPassword, verifyPassword } from '../../src/server/auth/password';
import { ConflictError, NotFoundError, ValidationError } from '../../src/server/lib/errors';
import * as revalidateModule from '../../src/server/lib/revalidate';
import { isValidSlug } from '../../src/server/lib/slug';
import {
  createCategory,
  deleteCategory,
  listCategoriesWithMeta,
  reorderCategories,
  updateCategory,
} from '../../src/server/services/category.service';
import {
  changeAdminPassword,
  createExperienceItem,
  createFocusArea,
  createSkillItem,
  deleteExperienceItem,
  deleteFocusArea,
  deleteSkillItem,
  getAdminProfileBundle,
  getDashboardStats,
  getPublicHomeData,
  reorderExperienceItems,
  reorderFocusAreas,
  reorderSkillItems,
  updateFocusArea,
  updateSeoSettings,
  updateSiteProfile,
} from '../../src/server/services/profile.service';
import {
  addProjectImages,
  createProject,
  deleteProject,
  deleteProjectImage,
  getAdminProjectById,
  getPublicProjectBySlug,
  listAdminProjects,
  reorderProjectImages,
  reorderProjects,
  selectFolderPreviews,
  setProjectCoverFromGallery,
  updateProject,
  updateProjectImage,
} from '../../src/server/services/project.service';
import {
  createShowcaseSlide,
  deleteShowcaseSlide,
  listShowcaseSlides,
  reorderShowcaseSlides,
  updateShowcaseSlide,
} from '../../src/server/services/showcase.service';
import { createLocalDiskStorage } from '../../src/server/storage/local-disk';
import type { StorageAdapter } from '../../src/server/storage/types';

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);

describe('domain services layer', () => {
  let tempDir: string;
  let tempUploadsDir: string;
  let db: PrismaClient;
  let adapter: StorageAdapter;

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-services-test-'));
    tempUploadsDir = path.join(tempDir, 'uploads');
    const tempDbPath = path.join(tempDir, 'test.db');
    const dbUrl = `file:${tempDbPath.replace(/\\/g, '/')}`;

    const prismaCli = path.resolve(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js');
    execFileSync(process.execPath, [prismaCli, 'db', 'push', '--skip-generate'], {
      env: { ...process.env, DATABASE_URL: dbUrl },
      stdio: 'pipe',
    });

    db = new PrismaClient({
      datasources: {
        db: { url: dbUrl },
      },
    });
    adapter = createLocalDiskStorage(tempUploadsDir);
  });

  beforeEach(async () => {
    await db.projectImage.deleteMany();
    await db.project.deleteMany();
    await db.category.deleteMany();
    await db.focusArea.deleteMany();
    await db.showcaseSlide.deleteMany();
    await db.experienceItem.deleteMany();
    await db.skillItem.deleteMany();
    await db.siteProfile.deleteMany();
    await db.adminUser.deleteMany();

    fs.rmSync(tempUploadsDir, { recursive: true, force: true });
    fs.mkdirSync(tempUploadsDir, { recursive: true });
  });

  afterAll(async () => {
    if (db) {
      await db.$disconnect();
    }
    if (tempDir) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  function deps() {
    return { db, adapter };
  }

  async function seedProfile() {
    return db.siteProfile.create({
      data: {
        id: 1,
        siteName: 'Test Studio',
        metaDescription: 'Portfolio description',
        heroTitle: 'Hello Blueprint',
        heroSubtitle: 'Design & Code',
        heroBadge: 'Available',
        heroIntro: 'Intro copy',
        heroPrimaryCta: 'Works',
        heroSecondaryCta: 'Contact',
        aboutBio: 'About copy',
        profileMetaJson: JSON.stringify([{ label: 'Location', value: 'Bangkok' }]),
        contactEmail: 'hello@example.com',
        contactLinksJson: JSON.stringify([{ label: 'GitHub', url: 'https://github.com/example' }]),
        showAbout: true,
        showFocusAreas: true,
        showWorks: true,
        showContact: true,
      },
    });
  }

  it('raises ConflictError (409) for duplicate category and project slugs', async () => {
    await createCategory({ name: 'Brand Identity', slug: 'brand-identity' }, deps());
    await expect(
      createCategory({ name: 'Another Brand', slug: 'brand-identity' }, deps()),
    ).rejects.toMatchObject({
      statusCode: 409,
    });
    await expect(
      createCategory({ name: 'Another Brand', slug: 'brand-identity' }, deps()),
    ).rejects.toBeInstanceOf(ConflictError);

    await createProject({ title: 'First Work', slug: 'same-slug', summary: 'Summary 1' }, deps());
    await expect(
      createProject({ title: 'Second Work', slug: 'same-slug', summary: 'Summary 2' }, deps()),
    ).rejects.toMatchObject({
      statusCode: 409,
    });
    await expect(
      createProject({ title: 'Second Work', slug: 'same-slug', summary: 'Summary 2' }, deps()),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('auto-generates valid ASCII work-<6chars> slug for Thai-only project title and category-<6chars> for Thai category', async () => {
    const category = await createCategory({ name: 'ออกแบบแบรนด์' }, deps());
    expect(category.slug).toMatch(/^category-[a-z0-9]{6}$/);
    expect(isValidSlug(category.slug)).toBe(true);

    const project = await createProject(
      {
        title: 'โปสเตอร์งานพิมพ์กรุงเทพ',
        summary: 'งานออกแบบสิ่งพิมพ์',
        categoryId: category.id,
      },
      deps(),
    );
    expect(project.slug).toMatch(/^work-[a-z0-9]{6}$/);
    expect(isValidSlug(project.slug)).toBe(true);
  });

  it("reserves slug 'all' for explicit category slugs and falls back to category-<6chars> when auto-slugifying 'All'", async () => {
    await expect(
      createCategory({ name: 'Everything', slug: 'all' }, deps()),
    ).rejects.toThrow("Slug 'all' is reserved");
    await expect(
      createCategory({ name: 'Everything', slug: 'all' }, deps()),
    ).rejects.toBeInstanceOf(ValidationError);

    const cat = await createCategory({ name: 'All' }, deps());
    expect(cat.slug).toMatch(/^category-[a-z0-9]{6}$/);
    expect(cat.slug).not.toBe('all');

    await expect(
      updateCategory(cat.id, { slug: 'all' }, deps()),
    ).rejects.toThrow("Slug 'all' is reserved");
    await expect(
      updateCategory(cat.id, { slug: 'all' }, deps()),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('deletes a category with 2 projects, returning uncategorizedCount: 2 and keeping both projects with categoryId null', async () => {
    const category = await createCategory({ name: 'Web Design', slug: 'web-design' }, deps());
    const p1 = await createProject(
      { title: 'Project 1', slug: 'project-1', summary: 's1', categoryId: category.id, isPublished: true },
      deps(),
    );
    const p2 = await createProject(
      { title: 'Project 2', slug: 'project-2', summary: 's2', categoryId: category.id, isPublished: false },
      deps(),
    );

    const meta = await listCategoriesWithMeta(deps());
    expect(meta).toHaveLength(1);
    expect(meta[0]._count.projects).toBe(2);
    expect(meta[0].publishedCount).toBe(1);

    const result = await deleteCategory(category.id, deps());
    expect(result).toEqual({ deletedId: category.id, uncategorizedCount: 2 });

    const reloaded1 = await getAdminProjectById(p1.id, deps());
    const reloaded2 = await getAdminProjectById(p2.id, deps());
    expect(reloaded1.categoryId).toBeNull();
    expect(reloaded2.categoryId).toBeNull();
  });

  it('reorders categories and maps missing IDs to NotFoundError', async () => {
    const c1 = await createCategory({ name: 'One', slug: 'one' }, deps());
    const c2 = await createCategory({ name: 'Two', slug: 'two' }, deps());
    await updateCategory(c1.id, { description: 'Updated' }, deps());

    await reorderCategories([c2.id, c1.id], deps());
    const list = await listCategoriesWithMeta(deps());
    expect(list.map((c) => c.slug)).toEqual(['two', 'one']);

    await expect(updateCategory('missing-id', { name: 'Nope' }, deps())).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('selectFolderPreviews picks isFeatured items first while getPublicHomeData().projects stays strictly sorted by sortOrder ASC', async () => {
    await seedProfile();
    const cat = await createCategory({ name: 'Identity', slug: 'identity' }, deps());
    await createFocusArea({ title: 'Visible Focus', description: 'desc', isVisible: true }, deps());
    await createFocusArea({ title: 'Hidden Focus', description: 'desc', isVisible: false }, deps());

    const p1 = await createProject(
      {
        title: 'Normal First',
        slug: 'normal-first',
        summary: 's1',
        categoryId: cat.id,
        coverImageUrl: '/api/media/normal-1.png',
        isFeatured: false,
        isPublished: true,
      },
      deps(),
    );
    const p2 = await createProject(
      {
        title: 'Normal Second',
        slug: 'normal-second',
        summary: 's2',
        categoryId: cat.id,
        coverImageUrl: '/api/media/normal-2.png',
        isFeatured: false,
        isPublished: true,
      },
      deps(),
    );
    const p3 = await createProject(
      {
        title: 'No Image Featured',
        slug: 'no-image-featured',
        summary: 's3',
        categoryId: cat.id,
        coverImageUrl: null,
        isFeatured: true,
        isPublished: true,
      },
      deps(),
    );
    const p4 = await createProject(
      {
        title: 'Featured Later',
        slug: 'featured-later',
        summary: 's4',
        categoryId: cat.id,
        coverImageUrl: '/api/media/featured-4.png',
        isFeatured: true,
        isPublished: true,
      },
      deps(),
    );

    await reorderProjects([p1.id, p2.id, p3.id, p4.id], deps());

    const home = await getPublicHomeData(deps());
    expect(home.focusAreas.map((f) => f.title)).toEqual(['Visible Focus']);
    expect(home.profile.contactLinks).toEqual([
      { label: 'GitHub', url: 'https://github.com/example', icon: '' },
    ]);
    // Strict sortOrder ASC for project grid
    expect(home.projects.map((p) => p.slug)).toEqual([
      'normal-first',
      'normal-second',
      'no-image-featured',
      'featured-later',
    ]);

    // Featured with image comes first inside folder previews
    expect(home.folderPreviews.all.map((p) => p.slug)).toEqual([
      'featured-later',
      'normal-first',
      'normal-second',
    ]);
    expect(home.folderPreviews.identity.map((p) => p.slug)).toEqual([
      'featured-later',
      'normal-first',
      'normal-second',
    ]);

    // Standalone helper test with gallery fallback
    const directPreviews = selectFolderPreviews(
      [
        { id: 'a', title: 'A', slug: 'a', coverImageUrl: null, isFeatured: true, sortOrder: 2, images: [{ imageUrl: '/api/media/gal-a.png' }] },
        { id: 'b', title: 'B', slug: 'b', coverImageUrl: '/api/media/cov-b.png', isFeatured: false, sortOrder: 1, images: [] },
      ],
      3,
    );
    expect(directPreviews).toEqual([
      { id: 'a', title: 'A', slug: 'a', imageUrl: '/api/media/gal-a.png' },
      { id: 'b', title: 'B', slug: 'b', imageUrl: '/api/media/cov-b.png' },
    ]);
  });

  it('getPublicProjectBySlug returns null for drafts unless includeDrafts: true, and prev/next skip drafts', async () => {
    const p1 = await createProject(
      { title: 'Pub 1', slug: 'pub-1', summary: 's1', isPublished: true },
      deps(),
    );
    const p2 = await createProject(
      { title: 'Draft 2', slug: 'draft-2', summary: 's2', isPublished: false },
      deps(),
    );
    const p3 = await createProject(
      { title: 'Pub 3', slug: 'pub-3', summary: 's3', isPublished: true },
      deps(),
    );

    await reorderProjects([p1.id, p2.id, p3.id], deps());

    expect(await getPublicProjectBySlug('draft-2', undefined, deps())).toBeNull();

    const preview = await getPublicProjectBySlug('draft-2', { includeDrafts: true }, deps());
    expect(preview).not.toBeNull();
    expect(preview!.project.slug).toBe('draft-2');
    expect(preview!.prevProject).toBeNull();
    expect(preview!.nextProject).toBeNull();

    const pub1 = await getPublicProjectBySlug('pub-1', undefined, deps());
    expect(pub1!.prevProject).toBeNull();
    expect(pub1!.nextProject?.slug).toBe('pub-3');

    const pub3 = await getPublicProjectBySlug('pub-3', undefined, deps());
    expect(pub3!.prevProject?.slug).toBe('pub-1');
    expect(pub3!.nextProject).toBeNull();

    const filtered = await listAdminProjects({ status: 'draft', q: 'Draft' }, deps());
    expect(filtered.map((p) => p.slug)).toEqual(['draft-2']);
  });

  it('keeps a deleted gallery image file on disk when its storageKey still appears in Project.contentMarkdown', async () => {
    const project = await createProject(
      { title: 'Markdown Ref', slug: 'markdown-ref', summary: 'summary', isPublished: true },
      deps(),
    );

    const added = await addProjectImages(
      project.id,
      [{ buffer: PNG_BYTES, mime: 'image/png', caption: 'Initial' }],
      deps(),
    );
    expect(added).toHaveLength(1);
    const image = added[0];

    await updateProject(
      project.id,
      { contentMarkdown: `Embedded figure: ![fig](${image.imageUrl})` },
      deps(),
    );

    await deleteProjectImage(project.id, image.id, deps());
    expect(await adapter.read(image.storageKey)).not.toBeNull();

    // Clearing markdown and updating caption on another image works
    const added2 = await addProjectImages(
      project.id,
      [{ buffer: JPEG_BYTES, mime: 'image/jpeg', caption: 'Second' }],
      deps(),
    );
    const updatedImg = await updateProjectImage(project.id, added2[0].id, { caption: 'Updated caption' }, deps());
    expect(updatedImg.caption).toBe('Updated caption');
  });

  it('validates all gallery files before saving any to storage and supports cover selection + reordering', async () => {
    const project = await createProject(
      { title: 'Gallery Test', slug: 'gallery-test', summary: 'summary' },
      deps(),
    );

    await expect(
      addProjectImages(
        project.id,
        [
          { buffer: PNG_BYTES, mime: 'image/png' },
          { buffer: Buffer.from('<svg></svg>'), mime: 'image/svg+xml' },
        ],
        deps(),
      ),
    ).rejects.toBeInstanceOf(ValidationError);

    expect(fs.readdirSync(tempUploadsDir)).toHaveLength(0);

    const oldCover = await adapter.save(PNG_BYTES, 'png');
    await updateProject(project.id, { coverImageUrl: oldCover.url }, deps());

    const added = await addProjectImages(
      project.id,
      [
        { buffer: PNG_BYTES, mime: 'image/png', caption: 'One' },
        { buffer: JPEG_BYTES, mime: 'image/jpeg', caption: 'Two' },
      ],
      deps(),
    );

    await setProjectCoverFromGallery(project.id, added[1].id, deps());
    expect(await adapter.read(oldCover.storageKey)).toBeNull();

    await reorderProjectImages(project.id, [added[1].id, added[0].id], deps());
    const reloaded = await getAdminProjectById(project.id, deps());
    expect(reloaded.coverImageUrl).toBe(added[1].imageUrl);
    expect(reloaded.images.map((i) => i.id)).toEqual([added[1].id, added[0].id]);
  });

  it('cleans up orphaned cover/gallery files on deleteProject while preserving any file referenced by another project', async () => {
    const sharedCover = await adapter.save(PNG_BYTES, 'png');
    const orphanCover = await adapter.save(JPEG_BYTES, 'jpg');

    const p1 = await createProject(
      {
        title: 'Project One',
        slug: 'project-one',
        summary: 's1',
        coverImageUrl: orphanCover.url,
      },
      deps(),
    );
    const p1Gallery = await addProjectImages(
      p1.id,
      [
        { buffer: PNG_BYTES, mime: 'image/png', caption: 'orphan gallery' },
        { buffer: JPEG_BYTES, mime: 'image/jpeg', caption: 'shared gallery' },
      ],
      deps(),
    );

    // Project 2 references sharedCover as cover and p1Gallery[1] in its ProjectImage table
    const p2 = await createProject(
      {
        title: 'Project Two',
        slug: 'project-two',
        summary: 's2',
        coverImageUrl: sharedCover.url,
      },
      deps(),
    );
    await db.projectImage.create({
      data: {
        projectId: p2.id,
        imageUrl: p1Gallery[1].imageUrl,
        storageKey: p1Gallery[1].storageKey,
        caption: 'reused',
        sortOrder: 1,
      },
    });
    // Also set p1 cover to orphanCover (already set) and verify deletion
    await deleteProject(p1.id, deps());

    expect(await adapter.read(orphanCover.storageKey)).toBeNull();
    expect(await adapter.read(p1Gallery[0].storageKey)).toBeNull();
    expect(await adapter.read(p1Gallery[1].storageKey)).not.toBeNull();
    expect(await adapter.read(sharedCover.storageKey)).not.toBeNull();
  });

  it('changeAdminPassword rejects wrong current password, rejects < 8 chars, and sets isDefaultPassword = false on success', async () => {
    const admin = await db.adminUser.create({
      data: {
        email: 'admin@example.com',
        passwordHash: hashPassword('initialPass123'),
        isDefaultPassword: true,
      },
    });

    await expect(
      changeAdminPassword(admin.id, 'wrongPass', 'newStrongPass99', deps()),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      changeAdminPassword(admin.id, 'initialPass123', 'short', deps()),
    ).rejects.toBeInstanceOf(ValidationError);

    await changeAdminPassword(admin.id, 'initialPass123', 'newStrongPass99', deps());

    const updated = await db.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
    expect(updated.isDefaultPassword).toBe(false);
    expect(verifyPassword('newStrongPass99', updated.passwordHash)).toBe(true);
    expect(verifyPassword('initialPass123', updated.passwordHash)).toBe(false);
  });

  it('manages profile, SEO, dashboard stats, experience, skills, and focus areas with image cleanup', async () => {
    await seedProfile();
    await db.adminUser.create({
      data: {
        email: 'admin@example.com',
        passwordHash: hashPassword('admin1234'),
        isDefaultPassword: true,
      },
    });

    const oldAvatar = await adapter.save(PNG_BYTES, 'png');
    const oldQr = await adapter.save(JPEG_BYTES, 'jpg');
    const oldOg = await adapter.save(PNG_BYTES, 'png');
    const oldFocus = await adapter.save(JPEG_BYTES, 'jpg');

    await updateSiteProfile(
      { profileImageUrl: oldAvatar.url, contactQrImageUrl: oldQr.url },
      deps(),
    );
    await updateSeoSettings({ ogImageUrl: oldOg.url }, deps());

    // Replace profile/QR/OG -> old files cleaned up
    await updateSiteProfile(
      {
        profileImageUrl: null,
        contactQrImageUrl: null,
        contactLinks: [{ label: 'Site', url: 'https://example.com' }],
      },
      deps(),
    );
    await updateSeoSettings({ siteName: 'Updated Studio', ogImageUrl: null }, deps());

    expect(await adapter.read(oldAvatar.storageKey)).toBeNull();
    expect(await adapter.read(oldQr.storageKey)).toBeNull();
    expect(await adapter.read(oldOg.storageKey)).toBeNull();

    const exp1 = await createExperienceItem(
      { period: '2024', title: 'Designer', organization: 'Studio A', description: 'Work' },
      deps(),
    );
    const exp2 = await createExperienceItem(
      { period: '2025', title: 'Senior', organization: 'Studio B', description: 'Lead' },
      deps(),
    );
    await reorderExperienceItems([exp2.id, exp1.id], deps());
    await deleteExperienceItem(exp1.id, deps());

    const sk1 = await createSkillItem({ name: 'Figma', group: 'Design' }, deps());
    const sk2 = await createSkillItem({ name: 'React', group: 'Frontend' }, deps());
    await reorderSkillItems([sk2.id, sk1.id], deps());
    await deleteSkillItem(sk1.id, deps());

    const fa1 = await createFocusArea(
      { title: 'Focus 1', description: 'd1', imageUrl: oldFocus.url, isVisible: true },
      deps(),
    );
    const fa2 = await createFocusArea(
      { title: 'Focus 2', description: 'd2', imageUrl: null, isVisible: false },
      deps(),
    );
    await reorderFocusAreas([fa2.id, fa1.id], deps());
    await updateFocusArea(fa1.id, { imageUrl: null }, deps());
    expect(await adapter.read(oldFocus.storageKey)).toBeNull();
    await deleteFocusArea(fa2.id, deps());

    const bundle = await getAdminProfileBundle(deps());
    expect(bundle.profile.siteName).toBe('Updated Studio');
    expect(bundle.experiences.map((e) => e.id)).toEqual([exp2.id]);
    expect(bundle.skills.map((s) => s.id)).toEqual([sk2.id]);
    expect(bundle.focusAreas.map((f) => f.id)).toEqual([fa1.id]);

    const stats = await getDashboardStats(deps());
    expect(stats.totalProjects).toBe(0);
    expect(stats.focusAreaCount).toBe(1);
    expect(stats.isDefaultPassword).toBe(true);
  });

  it('passes affected published project slugs to revalidatePortfolio on category and ordering mutations', async () => {
    const revalidateSpy = vi.spyOn(revalidateModule, 'revalidatePortfolio');
    try {
      const catA = await createCategory({ name: 'Category A', slug: 'cat-a' }, deps());
      const catB = await createCategory({ name: 'Category B', slug: 'cat-b' }, deps());

      const p1 = await createProject(
        { title: 'Pub A', slug: 'pub-a', summary: 's1', categoryId: catA.id, isPublished: true },
        deps(),
      );
      const draftA = await createProject(
        { title: 'Draft A', slug: 'draft-a', summary: 's2', categoryId: catA.id, isPublished: false },
        deps(),
      );
      revalidateSpy.mockClear();

      const p2 = await createProject(
        { title: 'Pub B', slug: 'pub-b', summary: 's3', categoryId: catB.id, isPublished: true },
        deps(),
      );
      expect(revalidateSpy).toHaveBeenLastCalledWith(expect.arrayContaining(['pub-a', 'pub-b']));
      expect(revalidateSpy.mock.calls.at(-1)?.[0]).not.toContain('draft-a');

      revalidateSpy.mockClear();
      await updateCategory(catA.id, { name: 'Category A Renamed' }, deps());
      expect(revalidateSpy).toHaveBeenLastCalledWith(['pub-a']);

      revalidateSpy.mockClear();
      await reorderProjects([p2.id, p1.id, draftA.id], deps());
      expect(revalidateSpy).toHaveBeenLastCalledWith(expect.arrayContaining(['pub-a', 'pub-b']));
      expect(revalidateSpy.mock.calls.at(-1)?.[0]).not.toContain('draft-a');

      revalidateSpy.mockClear();
      await updateProject(draftA.id, { isPublished: true }, deps());
      expect(revalidateSpy).toHaveBeenLastCalledWith(
        expect.arrayContaining(['pub-a', 'pub-b', 'draft-a']),
      );

      revalidateSpy.mockClear();
      await deleteCategory(catA.id, deps());
      expect(revalidateSpy).toHaveBeenLastCalledWith(expect.arrayContaining(['pub-a', 'draft-a']));
      expect(revalidateSpy.mock.calls.at(-1)?.[0]).not.toContain('pub-b');

      revalidateSpy.mockClear();
      await deleteProject(p2.id, deps());
      expect(revalidateSpy).toHaveBeenLastCalledWith(
        expect.arrayContaining(['pub-b', 'pub-a', 'draft-a']),
      );
    } finally {
      revalidateSpy.mockRestore();
    }
  });

  it('supports showcase slide CRUD, reordering, and orphan file cleanup', async () => {
    const img1 = await adapter.save(PNG_BYTES, 'png');
    const img2 = await adapter.save(JPEG_BYTES, 'jpg');
    const img3 = await adapter.save(PNG_BYTES, 'png');

    const s1 = await createShowcaseSlide(
      { title: 'First Slide', subtitle: 'Sub 1', imageUrl: img1.url, linkUrl: '/works/demo' },
      deps(),
    );
    const s2 = await createShowcaseSlide(
      { title: 'Second Slide', imageUrl: img2.url, isVisible: false },
      deps(),
    );
    expect((await listShowcaseSlides(deps())).map((s) => s.id)).toEqual([s1.id, s2.id]);

    await reorderShowcaseSlides([s2.id, s1.id], deps());
    expect((await listShowcaseSlides(deps())).map((s) => s.id)).toEqual([s2.id, s1.id]);

    // Replacing s1 image removes unreferenced img1 file
    await updateShowcaseSlide(s1.id, { imageUrl: img3.url, title: 'Updated Slide' }, deps());
    expect(await adapter.read(img1.storageKey)).toBeNull();
    expect(await adapter.read(img3.storageKey)).not.toBeNull();

    // Deleting s1 removes img3 file
    await deleteShowcaseSlide(s1.id, deps());
    expect(await adapter.read(img3.storageKey)).toBeNull();
    expect(await listShowcaseSlides(deps())).toHaveLength(1);
  });

  it('prioritizes custom folder previewImages for categories and All folder and cleans up removed images', async () => {
    await seedProfile();
    const catImg1 = await adapter.save(PNG_BYTES, 'png');
    const catImg2 = await adapter.save(JPEG_BYTES, 'jpg');
    const allImg = await adapter.save(PNG_BYTES, 'png');

    const cat = await createCategory(
      { name: 'Moodboard', slug: 'moodboard', previewImages: [catImg1.url, catImg2.url] },
      deps(),
    );
    await updateSiteProfile({ allFolderPreviewImages: [allImg.url] }, deps());

    const home = await getPublicHomeData(deps());
    expect(home.folderPreviews.all.map((p) => p.imageUrl)).toEqual([allImg.url]);
    expect(home.folderPreviews.moodboard.map((p) => p.imageUrl)).toEqual([
      catImg1.url,
      catImg2.url,
    ]);

    // Remove catImg2 from category -> file gets cleaned up
    await updateCategory(cat.id, { previewImages: [catImg1.url] }, deps());
    expect(await adapter.read(catImg2.storageKey)).toBeNull();
    expect(await adapter.read(catImg1.storageKey)).not.toBeNull();

    // Delete category -> remaining catImg1 gets cleaned up
    await deleteCategory(cat.id, deps());
    expect(await adapter.read(catImg1.storageKey)).toBeNull();

    // Clear allFolderPreviewImages -> allImg gets cleaned up
    await updateSiteProfile({ allFolderPreviewImages: [] }, deps());
    expect(await adapter.read(allImg.storageKey)).toBeNull();
  });
});
