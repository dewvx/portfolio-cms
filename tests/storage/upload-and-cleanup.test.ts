import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError, ValidationError } from '../../src/server/lib/errors';
import { deleteIfUnreferenced, extractStorageKeyFromUrl, isStorageKeyReferenced } from '../../src/server/storage/cleanup';
import { createLocalDiskStorage } from '../../src/server/storage/local-disk';
import { MAX_UPLOAD_BYTES, SAFE_MEDIA_FILENAME_REGEX } from '../../src/server/storage/types';
import { validateImageBuffer } from '../../src/server/storage/validate-image';
import { validatePdfBuffer } from '../../src/server/storage/validate-pdf';

const PDF_BYTES = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n', 'ascii');

const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const GIF89A_BYTES = Buffer.from('GIF89a\x01\x00\x01\x00\x00\x00\x00;', 'binary');
const GIF87A_BYTES = Buffer.from('GIF87a\x01\x00\x01\x00\x00\x00\x00;', 'binary');
const WEBP_BYTES = Buffer.concat([
  Buffer.from('RIFF', 'ascii'),
  Buffer.from([0x24, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP', 'ascii'),
  Buffer.from('VP8 ', 'ascii'),
]);

describe('validateImageBuffer', () => {
  it('rejects empty buffer with ValidationError (400)', () => {
    expect(() => validateImageBuffer(Buffer.alloc(0), 'image/png')).toThrow(ValidationError);
    try {
      validateImageBuffer(Buffer.alloc(0), 'image/png');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(400);
    }
  });

  it('rejects SVG/HTML bytes disguised as image/png with ValidationError (400)', () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const html = Buffer.from('<!doctype html><html><body>hi</body></html>');

    expect(() => validateImageBuffer(svg, 'image/png')).toThrow(ValidationError);
    expect(() => validateImageBuffer(html, 'image/png')).toThrow(ValidationError);
  });

  it('rejects image/svg+xml MIME outright with status 400', () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    try {
      validateImageBuffer(svg, 'image/svg+xml');
      expect.unreachable('Expected ValidationError');
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as AppError).statusCode).toBe(400);
    }
  });

  it('rejects genuine PNG bytes declared with mismatched MIME (image/jpeg)', () => {
    expect(() => validateImageBuffer(PNG_BYTES, 'image/jpeg')).toThrow(ValidationError);
  });

  it('rejects buffer larger than 10 MB with status 413 PAYLOAD_TOO_LARGE', () => {
    const oversized = Buffer.alloc(MAX_UPLOAD_BYTES + 1);
    PNG_BYTES.copy(oversized);

    try {
      validateImageBuffer(oversized, 'image/png');
      expect.unreachable('Expected AppError 413');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(413);
      expect((err as AppError).code).toBe('PAYLOAD_TOO_LARGE');
    }
  });

  it('accepts genuine JPEG, PNG, GIF (89a & 87a), and WebP', () => {
    expect(validateImageBuffer(JPEG_BYTES, 'image/jpeg')).toEqual({ ext: 'jpg', mime: 'image/jpeg' });
    expect(validateImageBuffer(PNG_BYTES, 'image/png')).toEqual({ ext: 'png', mime: 'image/png' });
    expect(validateImageBuffer(GIF89A_BYTES, 'image/gif')).toEqual({ ext: 'gif', mime: 'image/gif' });
    expect(validateImageBuffer(GIF87A_BYTES, 'image/gif')).toEqual({ ext: 'gif', mime: 'image/gif' });
    expect(validateImageBuffer(WEBP_BYTES, 'image/webp')).toEqual({ ext: 'webp', mime: 'image/webp' });
  });

  it('still rejects valid PDF bytes even when declared as PDF or PNG', () => {
    expect(() => validateImageBuffer(PDF_BYTES, 'application/pdf')).toThrow(ValidationError);
    expect(() => validateImageBuffer(PDF_BYTES, 'image/png')).toThrow(ValidationError);
  });
});

describe('validatePdfBuffer', () => {
  it('accepts valid PDF bytes with application/pdf MIME', () => {
    expect(validatePdfBuffer(PDF_BYTES, 'application/pdf')).toEqual({
      ext: 'pdf',
      mime: 'application/pdf',
    });
  });

  it('rejects empty buffer with ValidationError (400)', () => {
    expect(() => validatePdfBuffer(Buffer.alloc(0), 'application/pdf')).toThrow(ValidationError);
  });

  it('rejects buffer larger than 10 MB with status 413 PAYLOAD_TOO_LARGE', () => {
    const oversized = Buffer.alloc(MAX_UPLOAD_BYTES + 1);
    PDF_BYTES.copy(oversized);

    try {
      validatePdfBuffer(oversized, 'application/pdf');
      expect.unreachable('Expected AppError 413');
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).statusCode).toBe(413);
      expect((err as AppError).code).toBe('PAYLOAD_TOO_LARGE');
    }
  });

  it('rejects wrong MIME types', () => {
    expect(() => validatePdfBuffer(PDF_BYTES, 'image/png')).toThrow(ValidationError);
    expect(() => validatePdfBuffer(PDF_BYTES, 'text/plain')).toThrow(ValidationError);
  });

  it('rejects PNG, HTML, and SVG bytes disguised as application/pdf', () => {
    const html = Buffer.from('<!doctype html><html><body>hi</body></html>');
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    expect(() => validatePdfBuffer(PNG_BYTES, 'application/pdf')).toThrow(ValidationError);
    expect(() => validatePdfBuffer(html, 'application/pdf')).toThrow(ValidationError);
    expect(() => validatePdfBuffer(svg, 'application/pdf')).toThrow(ValidationError);
  });
});

describe('extractStorageKeyFromUrl', () => {
  it('returns filename for valid /api/media/<filename> URLs', () => {
    expect(extractStorageKeyFromUrl('/api/media/seed-gallery-1.png')).toBe('seed-gallery-1.png');
    expect(extractStorageKeyFromUrl('/api/media/550e8400-e29b-41d4-a716-446655440000.webp')).toBe(
      '550e8400-e29b-41d4-a716-446655440000.webp',
    );
  });

  it('returns null for invalid, external, traversal, or empty URLs', () => {
    expect(extractStorageKeyFromUrl(null)).toBeNull();
    expect(extractStorageKeyFromUrl(undefined)).toBeNull();
    expect(extractStorageKeyFromUrl('')).toBeNull();
    expect(extractStorageKeyFromUrl('https://example.com/api/media/a.png')).toBeNull();
    expect(extractStorageKeyFromUrl('/api/media/../../.env')).toBeNull();
    expect(extractStorageKeyFromUrl('/api/media/bad name.svg')).toBeNull();
    expect(extractStorageKeyFromUrl('/api/media/file.png?v=1')).toBeNull();
  });
});

describe('local-disk storage and /api/media/[filename] route', () => {
  let tempDir: string;
  let originalUploadDir: string | undefined;
  let GET: (
    req: Request,
    context: { params: Promise<{ filename: string }> },
  ) => Promise<Response>;

  beforeAll(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-media-route-'));
    originalUploadDir = process.env.UPLOAD_DIR;
    process.env.UPLOAD_DIR = tempDir;

    vi.resetModules();
    const routeModule = await import('../../src/app/api/media/[filename]/route');
    GET = routeModule.GET;
  });

  afterAll(() => {
    if (originalUploadDir === undefined) {
      delete process.env.UPLOAD_DIR;
    } else {
      process.env.UPLOAD_DIR = originalUploadDir;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('saves with UUID filename, reads back, and deletes cleanly', async () => {
    const adapter = createLocalDiskStorage(tempDir);
    const saved = await adapter.save(PNG_BYTES, 'png');

    expect(SAFE_MEDIA_FILENAME_REGEX.test(saved.storageKey)).toBe(true);
    expect(saved.url).toBe(`/api/media/${saved.storageKey}`);
    expect(saved.mime).toBe('image/png');
    expect(saved.size).toBe(PNG_BYTES.length);
    expect(fs.existsSync(path.join(tempDir, saved.storageKey))).toBe(true);

    const readBack = await adapter.read(saved.storageKey);
    expect(readBack?.equals(PNG_BYTES)).toBe(true);

    await adapter.delete(saved.storageKey);
    expect(await adapter.read(saved.storageKey)).toBeNull();
    await expect(adapter.delete(saved.storageKey)).resolves.toBeUndefined();
  });

  it('rejects path traversal and unsafe filenames in read and delete', async () => {
    const adapter = createLocalDiskStorage(tempDir);
    await expect(adapter.read('../../.env')).rejects.toThrow(ValidationError);
    await expect(adapter.delete('../../.env')).rejects.toThrow(ValidationError);
    await expect(adapter.read('bad name.svg')).rejects.toThrow(ValidationError);
  });

  it('rejects traversal and svg filenames on GET /api/media/[filename] with status 400', async () => {
    const traversalRes = await GET(new Request('http://localhost/api/media/..%2F..%2F.env'), {
      params: Promise.resolve({ filename: '../../.env' }),
    });
    expect(traversalRes.status).toBe(400);

    const svgRes = await GET(new Request('http://localhost/api/media/bad%20name.svg'), {
      params: Promise.resolve({ filename: 'bad name.svg' }),
    });
    expect(svgRes.status).toBe(400);
  });

  it('serves valid existing PNG with strict security and immutable cache headers', async () => {
    const adapter = createLocalDiskStorage(tempDir);
    const saved = await adapter.save(PNG_BYTES, 'png');

    const res = await GET(new Request(`http://localhost${saved.url}`), {
      params: Promise.resolve({ filename: saved.storageKey }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('image/png');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(Buffer.from(await res.arrayBuffer()).equals(PNG_BYTES)).toBe(true);
  });

  it('returns 404 for a valid filename that does not exist on disk', async () => {
    const missing = '550e8400-e29b-41d4-a716-446655440099.png';
    const res = await GET(new Request(`http://localhost/api/media/${missing}`), {
      params: Promise.resolve({ filename: missing }),
    });
    expect(res.status).toBe(404);
  });

  it('serves PDF inline by default and as attachment when ?download=1', async () => {
    const adapter = createLocalDiskStorage(tempDir);
    const saved = await adapter.save(PDF_BYTES, 'pdf');

    const inlineRes = await GET(new Request(`http://localhost${saved.url}`), {
      params: Promise.resolve({ filename: saved.storageKey }),
    });
    expect(inlineRes.status).toBe(200);
    expect(inlineRes.headers.get('Content-Type')).toBe('application/pdf');
    expect(inlineRes.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(inlineRes.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(inlineRes.headers.get('Content-Disposition')).toBe('inline; filename="resume.pdf"');
    expect(Buffer.from(await inlineRes.arrayBuffer()).equals(PDF_BYTES)).toBe(true);

    const downloadRes = await GET(new Request(`http://localhost${saved.url}?download=1`), {
      params: Promise.resolve({ filename: saved.storageKey }),
    });
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers.get('Content-Disposition')).toBe('attachment; filename="resume.pdf"');
  });
});

describe('orphan cleanup (isStorageKeyReferenced / deleteIfUnreferenced)', () => {
  let tempDir: string;
  let tempUploadsDir: string;
  let db: PrismaClient;

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-cleanup-test-'));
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
  });

  beforeEach(async () => {
    await db.projectImage.deleteMany();
    await db.project.deleteMany();
    await db.category.deleteMany();
    await db.showcaseSlide.deleteMany();
    await db.focusArea.deleteMany();
    await db.siteProfile.deleteMany();
  });

  afterAll(async () => {
    if (db) {
      await db.$disconnect();
    }
    if (tempDir) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  async function seedProfile() {
    return db.siteProfile.create({
      data: {
        id: 1,
        siteName: 'Test Portfolio',
        metaDescription: 'desc',
        heroTitle: 'Hero',
        heroSubtitle: 'Sub',
        heroBadge: 'Badge',
        heroIntro: 'Intro',
        heroPrimaryCta: 'View',
        heroSecondaryCta: 'Contact',
        aboutBio: 'Bio',
        contactEmail: 'test@example.com',
      },
    });
  }

  it('keeps file when referenced in SiteProfile, FocusArea, Project.coverImageUrl, cross-project ProjectImage, or Project.contentMarkdown; deletes once all references are cleared', async () => {
    const adapter = createLocalDiskStorage(tempUploadsDir);
    const saved = await adapter.save(PNG_BYTES, 'png');
    const key = saved.storageKey;
    const url = saved.url;
    const filePath = path.join(tempUploadsDir, key);

    // 1. SiteProfile.profileImageUrl
    await seedProfile();
    await db.siteProfile.update({ where: { id: 1 }, data: { profileImageUrl: url } });
    expect(await isStorageKeyReferenced(key, db)).toBe(true);
    expect(await deleteIfUnreferenced(key, db, adapter)).toBe(false);
    expect(fs.existsSync(filePath)).toBe(true);

    // Clear profileImageUrl, check contactQrImageUrl and ogImageUrl
    await db.siteProfile.update({ where: { id: 1 }, data: { profileImageUrl: null, contactQrImageUrl: url } });
    expect(await deleteIfUnreferenced(key, db, adapter)).toBe(false);
    await db.siteProfile.update({ where: { id: 1 }, data: { contactQrImageUrl: null, ogImageUrl: url } });
    expect(await deleteIfUnreferenced(key, db, adapter)).toBe(false);
    await db.siteProfile.update({ where: { id: 1 }, data: { ogImageUrl: null } });

    // 2. FocusArea.imageUrl
    const focus = await db.focusArea.create({
      data: { title: 'UI', description: 'desc', imageUrl: url },
    });
    expect(await deleteIfUnreferenced(key, db, adapter)).toBe(false);
    expect(fs.existsSync(filePath)).toBe(true);
    await db.focusArea.update({ where: { id: focus.id }, data: { imageUrl: null } });

    // 3. Project.coverImageUrl
    const projectA = await db.project.create({
      data: { title: 'A', slug: 'project-a', summary: 's', coverImageUrl: url },
    });
    expect(await deleteIfUnreferenced(key, db, adapter)).toBe(false);
    expect(fs.existsSync(filePath)).toBe(true);
    await db.project.update({ where: { id: projectA.id }, data: { coverImageUrl: null } });

    // 4. Cross-project ProjectImage.storageKey
    const projectB = await db.project.create({
      data: { title: 'B', slug: 'project-b', summary: 's' },
    });
    const imgA = await db.projectImage.create({
      data: { projectId: projectA.id, imageUrl: url, storageKey: key },
    });
    const imgB = await db.projectImage.create({
      data: { projectId: projectB.id, imageUrl: url, storageKey: key },
    });
    // Deleting only projectA's ProjectImage row leaves projectB referencing the same key
    await db.projectImage.delete({ where: { id: imgA.id } });
    expect(await deleteIfUnreferenced(key, db, adapter)).toBe(false);
    expect(fs.existsSync(filePath)).toBe(true);
    await db.projectImage.delete({ where: { id: imgB.id } });

    // 5. Substring match in Project.contentMarkdown
    await db.project.update({
      where: { id: projectB.id },
      data: { contentMarkdown: `Look at this screenshot:\n\n![Demo](${url})` },
    });
    expect(await deleteIfUnreferenced(key, db, adapter)).toBe(false);
    expect(fs.existsSync(filePath)).toBe(true);
    await db.project.update({ where: { id: projectB.id }, data: { contentMarkdown: 'No image here.' } });

    // All references cleared -> deleted!
    expect(await isStorageKeyReferenced(key, db)).toBe(false);
    expect(await deleteIfUnreferenced(key, db, adapter)).toBe(true);
    expect(fs.existsSync(filePath)).toBe(false);
  });

  it('keeps PDF file while referenced in SiteProfile.resumeUrl and deletes it once cleared', async () => {
    const adapter = createLocalDiskStorage(tempUploadsDir);
    const saved = await adapter.save(PDF_BYTES, 'pdf');
    const filePath = path.join(tempUploadsDir, saved.storageKey);

    await seedProfile();
    await db.siteProfile.update({ where: { id: 1 }, data: { resumeUrl: saved.url } });
    expect(await isStorageKeyReferenced(saved.storageKey, db)).toBe(true);
    expect(await deleteIfUnreferenced(saved.storageKey, db, adapter)).toBe(false);
    expect(fs.existsSync(filePath)).toBe(true);

    await db.siteProfile.update({ where: { id: 1 }, data: { resumeUrl: null } });
    expect(await isStorageKeyReferenced(saved.storageKey, db)).toBe(false);
    expect(await deleteIfUnreferenced(saved.storageKey, db, adapter)).toBe(true);
    expect(fs.existsSync(filePath)).toBe(false);
  });

  it('keeps files referenced by ShowcaseSlide, Category.previewImagesJson, and SiteProfile.allFolderPreviewImagesJson', async () => {
    const adapter = createLocalDiskStorage(tempUploadsDir);
    const saved = await adapter.save(PNG_BYTES, 'png');
    const filePath = path.join(tempUploadsDir, saved.storageKey);

    await seedProfile();

    // SiteProfile.allFolderPreviewImagesJson
    await db.siteProfile.update({
      where: { id: 1 },
      data: { allFolderPreviewImagesJson: JSON.stringify([saved.url]) },
    });
    expect(await isStorageKeyReferenced(saved.storageKey, db)).toBe(true);
    expect(await deleteIfUnreferenced(saved.storageKey, db, adapter)).toBe(false);
    await db.siteProfile.update({
      where: { id: 1 },
      data: { allFolderPreviewImagesJson: '[]' },
    });

    // Category.previewImagesJson
    const cat = await db.category.create({
      data: {
        name: 'Travel',
        slug: 'travel',
        previewImagesJson: JSON.stringify([saved.url]),
      },
    });
    expect(await isStorageKeyReferenced(saved.storageKey, db)).toBe(true);
    expect(await deleteIfUnreferenced(saved.storageKey, db, adapter)).toBe(false);
    await db.category.delete({ where: { id: cat.id } });

    // ShowcaseSlide.imageUrl
    const slide = await db.showcaseSlide.create({
      data: { title: 'Orbis', imageUrl: saved.url },
    });
    expect(await isStorageKeyReferenced(saved.storageKey, db)).toBe(true);
    expect(await deleteIfUnreferenced(saved.storageKey, db, adapter)).toBe(false);
    await db.showcaseSlide.delete({ where: { id: slide.id } });

    expect(await isStorageKeyReferenced(saved.storageKey, db)).toBe(false);
    expect(await deleteIfUnreferenced(saved.storageKey, db, adapter)).toBe(true);
    expect(fs.existsSync(filePath)).toBe(false);
  });
});
