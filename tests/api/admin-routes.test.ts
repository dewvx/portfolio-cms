import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { PrismaClient } from '@prisma/client';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const cookieJar = vi.hoisted(() => {
  const store = new Map<string, string>();
  return {
    get(name: string) {
      const value = store.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
    set(
      nameOrOptions: string | { name: string; value: string; maxAge?: number },
      value?: string,
      options?: { maxAge?: number },
    ) {
      if (typeof nameOrOptions === 'string') {
        if (options?.maxAge === 0 || value === '') {
          store.delete(nameOrOptions);
        } else if (value !== undefined) {
          store.set(nameOrOptions, value);
        }
        return;
      }
      if (nameOrOptions.maxAge === 0 || nameOrOptions.value === '') {
        store.delete(nameOrOptions.name);
      } else {
        store.set(nameOrOptions.name, nameOrOptions.value);
      }
    },
    delete(name: string) {
      store.delete(name);
    },
    has(name: string) {
      return store.has(name);
    },
    getAll() {
      return Array.from(store.entries()).map(([name, value]) => ({ name, value }));
    },
    clear() {
      store.clear();
    },
  };
});

vi.mock('next/headers', () => ({
  cookies: async () => cookieJar,
}));

const SESSION_SECRET = 'test-session-secret-key-at-least-32-chars';
const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const SVG_BYTES = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
const PDF_BYTES = Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n', 'ascii');

function jsonRequest(url: string, method: string, body?: unknown): Request {
  return new Request(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

function makeParams<T extends Record<string, string>>(params: T): { params: Promise<T> } {
  return { params: Promise.resolve(params) };
}

describe('middleware, auth, and protected admin API routes', () => {
  let tempDir: string;
  let tempUploadsDir: string;
  let db: PrismaClient;
  let adminId: string;

  let middleware: typeof import('@/middleware').middleware;
  let hashPassword: typeof import('@/server/auth/password').hashPassword;
  let verifyPassword: typeof import('@/server/auth/password').verifyPassword;
  let SESSION_COOKIE_NAME: typeof import('@/server/auth/session-token').SESSION_COOKIE_NAME;
  let signSessionToken: typeof import('@/server/auth/session-token').signSessionToken;
  let verifySessionToken: typeof import('@/server/auth/session-token').verifySessionToken;
  let safeUrlSchema: typeof import('@/server/lib/http').safeUrlSchema;

  let loginPOST: typeof import('@/app/api/auth/login/route').POST;
  let logoutPOST: typeof import('@/app/api/auth/logout/route').POST;
  let meGET: typeof import('@/app/api/auth/me/route').GET;

  let uploadPOST: typeof import('@/app/api/admin/upload/route').POST;
  let uploadResumePOST: typeof import('@/app/api/admin/upload/resume/route').POST;
  let profileGET: typeof import('@/app/api/admin/profile/route').GET;
  let profilePUT: typeof import('@/app/api/admin/profile/route').PUT;
  let settingsGET: typeof import('@/app/api/admin/settings/route').GET;
  let settingsPUT: typeof import('@/app/api/admin/settings/route').PUT;
  let passwordPOST: typeof import('@/app/api/admin/settings/password/route').POST;

  let projectsGET: typeof import('@/app/api/admin/projects/route').GET;
  let projectsPOST: typeof import('@/app/api/admin/projects/route').POST;
  let projectGET: typeof import('@/app/api/admin/projects/[id]/route').GET;
  let projectPUT: typeof import('@/app/api/admin/projects/[id]/route').PUT;
  let projectDELETE: typeof import('@/app/api/admin/projects/[id]/route').DELETE;
  let projectsReorderPOST: typeof import('@/app/api/admin/projects/reorder/route').POST;

  let projectImagesPOST: typeof import('@/app/api/admin/projects/[id]/images/route').POST;
  let projectImagePUT: typeof import('@/app/api/admin/projects/[id]/images/[imageId]/route').PUT;
  let projectImageDELETE: typeof import('@/app/api/admin/projects/[id]/images/[imageId]/route').DELETE;
  let projectImagesReorderPOST: typeof import('@/app/api/admin/projects/[id]/images/reorder/route').POST;

  let categoriesGET: typeof import('@/app/api/admin/categories/route').GET;
  let categoriesPOST: typeof import('@/app/api/admin/categories/route').POST;
  let showcaseGET: typeof import('@/app/api/admin/showcase/route').GET;
  let showcasePOST: typeof import('@/app/api/admin/showcase/route').POST;
  let showcasePUT: typeof import('@/app/api/admin/showcase/[id]/route').PUT;
  let showcaseDELETE: typeof import('@/app/api/admin/showcase/[id]/route').DELETE;
  let showcaseReorderPOST: typeof import('@/app/api/admin/showcase/reorder/route').POST;

  let experiencesGET: typeof import('@/app/api/admin/experiences/route').GET;
  let experiencesPOST: typeof import('@/app/api/admin/experiences/route').POST;
  let skillsGET: typeof import('@/app/api/admin/skills/route').GET;
  let skillsPOST: typeof import('@/app/api/admin/skills/route').POST;
  let focusAreasGET: typeof import('@/app/api/admin/focus-areas/route').GET;
  let focusAreasPOST: typeof import('@/app/api/admin/focus-areas/route').POST;

  beforeAll(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-api-test-'));
    tempUploadsDir = path.join(tempDir, 'uploads');
    const tempDbPath = path.join(tempDir, 'test.db');
    const dbUrl = `file:${tempDbPath.replace(/\\/g, '/')}`;

    process.env.DATABASE_URL = dbUrl;
    process.env.UPLOAD_DIR = tempUploadsDir;
    process.env.SESSION_SECRET = SESSION_SECRET;

    const prismaCli = path.resolve(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js');
    execFileSync(process.execPath, [prismaCli, 'db', 'push', '--skip-generate'], {
      env: { ...process.env, DATABASE_URL: dbUrl },
      stdio: 'pipe',
    });

    vi.resetModules();

    ({ middleware } = await import('@/middleware'));
    ({ hashPassword, verifyPassword } = await import('@/server/auth/password'));
    ({ SESSION_COOKIE_NAME, signSessionToken, verifySessionToken } = await import(
      '@/server/auth/session-token'
    ));
    ({ safeUrlSchema } = await import('@/server/lib/http'));
    const prismaModule = await import('@/server/db/prisma');
    db = prismaModule.prisma;

    ({ POST: loginPOST } = await import('@/app/api/auth/login/route'));
    ({ POST: logoutPOST } = await import('@/app/api/auth/logout/route'));
    ({ GET: meGET } = await import('@/app/api/auth/me/route'));

    ({ POST: uploadPOST } = await import('@/app/api/admin/upload/route'));
    ({ POST: uploadResumePOST } = await import('@/app/api/admin/upload/resume/route'));
    ({ GET: profileGET, PUT: profilePUT } = await import('@/app/api/admin/profile/route'));
    ({ GET: settingsGET, PUT: settingsPUT } = await import('@/app/api/admin/settings/route'));
    ({ POST: passwordPOST } = await import('@/app/api/admin/settings/password/route'));

    ({ GET: projectsGET, POST: projectsPOST } = await import('@/app/api/admin/projects/route'));
    ({ GET: projectGET, PUT: projectPUT, DELETE: projectDELETE } = await import(
      '@/app/api/admin/projects/[id]/route'
    ));
    ({ POST: projectsReorderPOST } = await import('@/app/api/admin/projects/reorder/route'));

    ({ POST: projectImagesPOST } = await import('@/app/api/admin/projects/[id]/images/route'));
    ({ PUT: projectImagePUT, DELETE: projectImageDELETE } = await import(
      '@/app/api/admin/projects/[id]/images/[imageId]/route'
    ));
    ({ POST: projectImagesReorderPOST } = await import(
      '@/app/api/admin/projects/[id]/images/reorder/route'
    ));

    ({ GET: categoriesGET, POST: categoriesPOST } = await import('@/app/api/admin/categories/route'));
    ({ GET: experiencesGET, POST: experiencesPOST } = await import(
      '@/app/api/admin/experiences/route'
    ));
    ({ GET: skillsGET, POST: skillsPOST } = await import('@/app/api/admin/skills/route'));
    ({ GET: focusAreasGET, POST: focusAreasPOST } = await import(
      '@/app/api/admin/focus-areas/route'
    ));
    ({ GET: showcaseGET, POST: showcasePOST } = await import('@/app/api/admin/showcase/route'));
    ({ PUT: showcasePUT, DELETE: showcaseDELETE } = await import(
      '@/app/api/admin/showcase/[id]/route'
    ));
    ({ POST: showcaseReorderPOST } = await import('@/app/api/admin/showcase/reorder/route'));
  });

  beforeEach(async () => {
    cookieJar.clear();
    process.env.SESSION_SECRET = SESSION_SECRET;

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

    const admin = await db.adminUser.create({
      data: {
        email: 'admin@portfolio.local',
        passwordHash: hashPassword('admin1234'),
        isDefaultPassword: true,
      },
    });
    adminId = admin.id;

    await db.siteProfile.create({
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
        aboutBio: 'About bio',
        profileMetaJson: '[]',
        contactEmail: 'hello@test.local',
        contactLinksJson: JSON.stringify([{ label: 'GitHub', url: 'https://github.com/example' }]),
      },
    });
  });

  afterAll(async () => {
    if (db) {
      await db.$disconnect();
    }
    if (tempDir) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  async function loginAsAdmin() {
    const res = await loginPOST(
      jsonRequest('http://localhost/api/auth/login', 'POST', {
        email: 'admin@portfolio.local',
        password: 'admin1234',
      }),
    );
    expect(res.status).toBe(200);
    return res;
  }

  describe('safeUrlSchema', () => {
    it('allows http, https, mailto, tel, and single-slash relative paths', () => {
      expect(safeUrlSchema.safeParse('https://example.com').success).toBe(true);
      expect(safeUrlSchema.safeParse('http://localhost:3000/test').success).toBe(true);
      expect(safeUrlSchema.safeParse('mailto:hello@example.com').success).toBe(true);
      expect(safeUrlSchema.safeParse('tel:+66812345678').success).toBe(true);
      expect(safeUrlSchema.safeParse('/api/media/foo.png').success).toBe(true);
    });

    it('rejects dangerous schemes and protocol-relative URLs', () => {
      expect(safeUrlSchema.safeParse('javascript:alert(1)').success).toBe(false);
      expect(safeUrlSchema.safeParse('JAVASCRIPT:alert(1)').success).toBe(false);
      expect(safeUrlSchema.safeParse('vbscript:msgbox(1)').success).toBe(false);
      expect(safeUrlSchema.safeParse('data:text/html,<script>alert(1)</script>').success).toBe(false);
      expect(safeUrlSchema.safeParse('//evil.example/path').success).toBe(false);
      expect(safeUrlSchema.safeParse('/\\evil.example/path').success).toBe(false);
    });
  });

  describe('Edge middleware', () => {
    it('allows /admin/login without a session cookie', async () => {
      const req = new NextRequest('http://localhost/admin/login');
      const res = await middleware(req);
      expect(res.headers.get('location')).toBeNull();
      expect(res.status).toBe(200);
    });

    it('redirects unauthenticated /admin/projects requests to /admin/login?next=...', async () => {
      const req = new NextRequest('http://localhost/admin/projects');
      const res = await middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe(
        'http://localhost/admin/login?next=%2Fadmin%2Fprojects',
      );
    });

    it('treats missing or short SESSION_SECRET as unauthenticated and redirects', async () => {
      const validToken = await signSessionToken(
        { sub: adminId, email: 'admin@portfolio.local', exp: Math.floor(Date.now() / 1000) + 3600 },
        SESSION_SECRET,
      );
      process.env.SESSION_SECRET = 'short';

      const req = new NextRequest('http://localhost/admin/settings', {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${validToken}` },
      });
      const res = await middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe(
        'http://localhost/admin/login?next=%2Fadmin%2Fsettings',
      );
    });

    it('allows authenticated /admin/projects requests with a valid signed cookie', async () => {
      const validToken = await signSessionToken(
        { sub: adminId, email: 'admin@portfolio.local', exp: Math.floor(Date.now() / 1000) + 3600 },
        SESSION_SECRET,
      );
      const req = new NextRequest('http://localhost/admin/projects', {
        headers: { cookie: `${SESSION_COOKIE_NAME}=${validToken}` },
      });
      const res = await middleware(req);
      expect(res.headers.get('location')).toBeNull();
      expect(res.status).toBe(200);
    });
  });

  describe('unauthenticated admin API protection', () => {
    it('returns 401 for GET /api/admin/projects, POST /api/admin/upload, and POST /api/admin/settings/password', async () => {
      const projectsRes = await projectsGET(new Request('http://localhost/api/admin/projects'));
      expect(projectsRes.status).toBe(401);

      const formData = new FormData();
      formData.append('file', new File([PNG_BYTES], 'test.png', { type: 'image/png' }));
      const uploadRes = await uploadPOST(
        new Request('http://localhost/api/admin/upload', { method: 'POST', body: formData }),
      );
      expect(uploadRes.status).toBe(401);

      const passwordRes = await passwordPOST(
        jsonRequest('http://localhost/api/admin/settings/password', 'POST', {
          currentPassword: 'old',
          newPassword: 'newpassword123',
          confirmPassword: 'newpassword123',
        }),
      );
      expect(passwordRes.status).toBe(401);
    });
  });

  describe('auth routes', () => {
    it('returns 401 for wrong password and 200 with signed cookie for valid credentials', async () => {
      const badRes = await loginPOST(
        jsonRequest('http://localhost/api/auth/login', 'POST', {
          email: 'admin@portfolio.local',
          password: 'wrong-password',
        }),
      );
      expect(badRes.status).toBe(401);
      expect(cookieJar.get(SESSION_COOKIE_NAME)).toBeUndefined();

      const goodRes = await loginAsAdmin();
      const body = await goodRes.json();
      expect(body).toEqual({
        admin: {
          id: adminId,
          email: 'admin@portfolio.local',
          isDefaultPassword: true,
        },
      });

      const token = cookieJar.get(SESSION_COOKIE_NAME)?.value;
      expect(token).toBeTruthy();
      const payload = await verifySessionToken(token!, SESSION_SECRET);
      expect(payload?.sub).toBe(adminId);
      expect(payload?.email).toBe('admin@portfolio.local');

      const meRes = await meGET();
      expect(meRes.status).toBe(200);
      expect(await meRes.json()).toEqual(body);

      const logoutRes = await logoutPOST();
      expect(logoutRes.status).toBe(200);
      expect(await logoutRes.json()).toEqual({ ok: true });
      expect(cookieJar.get(SESSION_COOKIE_NAME)).toBeUndefined();

      const meAfterLogout = await meGET();
      expect(meAfterLogout.status).toBe(401);
    });

    it('normalizes mixed-case email on login and succeeds', async () => {
      const res = await loginPOST(
        jsonRequest('http://localhost/api/auth/login', 'POST', {
          email: '  Admin@Portfolio.LOCAL  ',
          password: 'admin1234',
        }),
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.admin.email).toBe('admin@portfolio.local');
      expect(cookieJar.get(SESSION_COOKIE_NAME)?.value).toBeTruthy();
    });
  });

  describe('projects routes', () => {
    it('rejects invalid payloads (javascript: link or empty title) with 400, duplicate slug with 409, and creates valid project with 201', async () => {
      await loginAsAdmin();

      const xssRes = await projectsPOST(
        jsonRequest('http://localhost/api/admin/projects', 'POST', {
          title: 'XSS Attempt',
          summary: 'Summary',
          links: [{ label: 'Bad', url: 'javascript:alert(1)' }],
        }),
      );
      expect(xssRes.status).toBe(400);

      const emptyTitleRes = await projectsPOST(
        jsonRequest('http://localhost/api/admin/projects', 'POST', {
          title: '   ',
          summary: 'Summary',
        }),
      );
      expect(emptyTitleRes.status).toBe(400);

      const createdRes = await projectsPOST(
        jsonRequest('http://localhost/api/admin/projects', 'POST', {
          title: 'Blueprint System',
          slug: 'blueprint-system',
          summary: 'Design system project',
          tags: ['UI/UX', 'Next.js'],
          links: [{ label: 'Live', url: 'https://example.com/blueprint' }],
          isPublished: true,
        }),
      );
      expect(createdRes.status).toBe(201);
      const created = await createdRes.json();
      expect(created.slug).toBe('blueprint-system');

      const dupRes = await projectsPOST(
        jsonRequest('http://localhost/api/admin/projects', 'POST', {
          title: 'Another Blueprint',
          slug: 'blueprint-system',
          summary: 'Duplicate slug test',
        }),
      );
      expect(dupRes.status).toBe(409);

      const listRes = await projectsGET(
        new Request('http://localhost/api/admin/projects?status=published'),
      );
      expect(listRes.status).toBe(200);
      expect((await listRes.json()).length).toBe(1);

      const getRes = await projectGET(
        new Request(`http://localhost/api/admin/projects/${created.id}`),
        makeParams({ id: created.id }),
      );
      expect(getRes.status).toBe(200);

      const updateRes = await projectPUT(
        jsonRequest(`http://localhost/api/admin/projects/${created.id}`, 'PUT', {
          title: 'Blueprint System v2',
        }),
        makeParams({ id: created.id }),
      );
      expect(updateRes.status).toBe(200);
      expect((await updateRes.json()).title).toBe('Blueprint System v2');

      const secondRes = await projectsPOST(
        jsonRequest('http://localhost/api/admin/projects', 'POST', {
          title: 'Second Project',
          slug: 'second-project',
          summary: 'Second summary',
        }),
      );
      const second = await secondRes.json();

      const reorderRes = await projectsReorderPOST(
        jsonRequest('http://localhost/api/admin/projects/reorder', 'POST', {
          orderedIds: [second.id, created.id],
        }),
      );
      expect(reorderRes.status).toBe(200);

      const delRes = await projectDELETE(
        new Request(`http://localhost/api/admin/projects/${second.id}`, { method: 'DELETE' }),
        makeParams({ id: second.id }),
      );
      expect(delRes.status).toBe(200);
    });

    it('handles multi-file gallery upload, caption update, setAsCover, reorder, and delete', async () => {
      await loginAsAdmin();

      const createdRes = await projectsPOST(
        jsonRequest('http://localhost/api/admin/projects', 'POST', {
          title: 'Gallery Project',
          slug: 'gallery-project',
          summary: 'Gallery summary',
        }),
      );
      const project = await createdRes.json();

      const formData = new FormData();
      formData.append('files', new File([PNG_BYTES], 'one.png', { type: 'image/png' }));
      formData.append('captions', 'First caption');
      formData.append('files', new File([PNG_BYTES], 'two.png', { type: 'image/png' }));
      formData.append('captions', 'Second caption');

      const uploadRes = await projectImagesPOST(
        new Request(`http://localhost/api/admin/projects/${project.id}/images`, {
          method: 'POST',
          body: formData,
        }),
        makeParams({ id: project.id }),
      );
      expect(uploadRes.status).toBe(201);
      const images = await uploadRes.json();
      expect(images).toHaveLength(2);
      expect(images[0].caption).toBe('First caption');

      const captionRes = await projectImagePUT(
        jsonRequest(`http://localhost/api/admin/projects/${project.id}/images/${images[0].id}`, 'PUT', {
          caption: 'Updated caption',
        }),
        makeParams({ id: project.id, imageId: images[0].id }),
      );
      expect(captionRes.status).toBe(200);
      expect((await captionRes.json()).caption).toBe('Updated caption');

      const coverRes = await projectImagePUT(
        jsonRequest(`http://localhost/api/admin/projects/${project.id}/images/${images[1].id}`, 'PUT', {
          setAsCover: true,
        }),
        makeParams({ id: project.id, imageId: images[1].id }),
      );
      expect(coverRes.status).toBe(200);
      expect((await coverRes.json()).coverImageUrl).toBe(images[1].imageUrl);

      const reorderRes = await projectImagesReorderPOST(
        jsonRequest(`http://localhost/api/admin/projects/${project.id}/images/reorder`, 'POST', {
          orderedIds: [images[1].id, images[0].id],
        }),
        makeParams({ id: project.id }),
      );
      expect(reorderRes.status).toBe(200);

      const delImgRes = await projectImageDELETE(
        new Request(`http://localhost/api/admin/projects/${project.id}/images/${images[0].id}`, {
          method: 'DELETE',
        }),
        makeParams({ id: project.id, imageId: images[0].id }),
      );
      expect(delImgRes.status).toBe(200);
    });
  });

  describe('upload route', () => {
    it('rejects spoofed SVG bytes disguised as image/png with 400 and accepts real PNG', async () => {
      await loginAsAdmin();

      const spoofForm = new FormData();
      spoofForm.append('file', new File([SVG_BYTES], 'evil.png', { type: 'image/png' }));
      const spoofRes = await uploadPOST(
        new Request('http://localhost/api/admin/upload', { method: 'POST', body: spoofForm }),
      );
      expect(spoofRes.status).toBe(400);

      const validForm = new FormData();
      validForm.append('file', new File([PNG_BYTES], 'valid.png', { type: 'image/png' }));
      const validRes = await uploadPOST(
        new Request('http://localhost/api/admin/upload', { method: 'POST', body: validForm }),
      );
      expect(validRes.status).toBe(201);
      const uploaded = await validRes.json();
      expect(uploaded.url).toMatch(/^\/api\/media\/.+\.png$/);
      expect(uploaded.storageKey).toMatch(/\.png$/);
    });
  });

  describe('profile, settings, password, and collection routes', () => {
    it('validates password change length and confirmation', async () => {
      await loginAsAdmin();

      const shortRes = await passwordPOST(
        jsonRequest('http://localhost/api/admin/settings/password', 'POST', {
          currentPassword: 'admin1234',
          newPassword: 'short',
          confirmPassword: 'short',
        }),
      );
      expect(shortRes.status).toBe(400);

      const mismatchRes = await passwordPOST(
        jsonRequest('http://localhost/api/admin/settings/password', 'POST', {
          currentPassword: 'admin1234',
          newPassword: 'strongpassword123',
          confirmPassword: 'differentpassword123',
        }),
      );
      expect(mismatchRes.status).toBe(400);

      const okRes = await passwordPOST(
        jsonRequest('http://localhost/api/admin/settings/password', 'POST', {
          currentPassword: 'admin1234',
          newPassword: 'strongpassword123',
          confirmPassword: 'strongpassword123',
        }),
      );
      expect(okRes.status).toBe(200);
      const updatedAdmin = await db.adminUser.findUnique({ where: { id: adminId } });
      expect(updatedAdmin?.isDefaultPassword).toBe(false);
      expect(verifyPassword('strongpassword123', updatedAdmin!.passwordHash)).toBe(true);
    });

    it('updates profile with optional contact link icon defaulting to empty string', async () => {
      await loginAsAdmin();

      const res = await profilePUT(
        jsonRequest('http://localhost/api/admin/profile', 'PUT', {
          heroTitle: 'Updated Title',
          contactLinks: [{ label: 'Behance', url: 'https://www.behance.net/' }],
        }),
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.heroTitle).toBe('Updated Title');
      expect(body.contactLinks).toEqual([
        { label: 'Behance', url: 'https://www.behance.net/', icon: '' },
      ]);

      const getRes = await profileGET();
      expect(getRes.status).toBe(200);

      const seoRes = await settingsPUT(
        jsonRequest('http://localhost/api/admin/settings', 'PUT', {
          siteName: 'Updated Studio',
          ogImageUrl: '/api/media/seed-project-1.png',
        }),
      );
      expect(seoRes.status).toBe(200);
      expect((await seoRes.json()).siteName).toBe('Updated Studio');

      const seoGet = await settingsGET();
      expect(seoGet.status).toBe(200);
      expect((await seoGet.json()).siteName).toBe('Updated Studio');
    });

    it('supports categories, experiences, skills, and focus-areas list and create', async () => {
      await loginAsAdmin();

      expect(
        (
          await categoriesPOST(
            jsonRequest('http://localhost/api/admin/categories', 'POST', {
              name: 'Brand Identity',
              slug: 'brand-identity',
            }),
          )
        ).status,
      ).toBe(201);
      expect((await categoriesGET()).status).toBe(200);

      expect(
        (
          await experiencesPOST(
            jsonRequest('http://localhost/api/admin/experiences', 'POST', {
              period: '2024 - Present',
              title: 'Designer',
              organization: 'Studio',
            }),
          )
        ).status,
      ).toBe(201);
      expect((await experiencesGET()).status).toBe(200);

      expect(
        (
          await skillsPOST(
            jsonRequest('http://localhost/api/admin/skills', 'POST', {
              name: 'Figma',
              group: 'Design',
            }),
          )
        ).status,
      ).toBe(201);
      expect((await skillsGET()).status).toBe(200);

      expect(
        (
          await focusAreasPOST(
            jsonRequest('http://localhost/api/admin/focus-areas', 'POST', {
              title: 'Brand',
              description: 'Brand work',
            }),
          )
        ).status,
      ).toBe(201);
      expect((await focusAreasGET()).status).toBe(200);
    });

    it('protects /api/admin/upload/resume, validates PDF magic bytes, and cleans up replaced PDF on profile update', async () => {
      // Unauthenticated -> 401
      const unauthForm = new FormData();
      unauthForm.append('file', new File([PDF_BYTES], 'resume.pdf', { type: 'application/pdf' }));
      const unauthRes = await uploadResumePOST(
        new Request('http://localhost/api/admin/upload/resume', {
          method: 'POST',
          body: unauthForm,
        }),
      );
      expect(unauthRes.status).toBe(401);

      await loginAsAdmin();

      // Disguised PNG/SVG -> 400
      const fakePdfForm = new FormData();
      fakePdfForm.append('file', new File([PNG_BYTES], 'fake.pdf', { type: 'application/pdf' }));
      const fakeRes = await uploadResumePOST(
        new Request('http://localhost/api/admin/upload/resume', {
          method: 'POST',
          body: fakePdfForm,
        }),
      );
      expect(fakeRes.status).toBe(400);

      // Valid PDF #1 -> 201
      const validForm1 = new FormData();
      validForm1.append('file', new File([PDF_BYTES], 'resume-1.pdf', { type: 'application/pdf' }));
      const res1 = await uploadResumePOST(
        new Request('http://localhost/api/admin/upload/resume', {
          method: 'POST',
          body: validForm1,
        }),
      );
      expect(res1.status).toBe(201);
      const uploaded1 = (await res1.json()) as { url: string; storageKey: string };
      expect(uploaded1.storageKey).toMatch(/\.pdf$/);
      expect(uploaded1.url).toBe(`/api/media/${uploaded1.storageKey}`);
      const file1Path = path.join(tempUploadsDir, uploaded1.storageKey);
      expect(fs.existsSync(file1Path)).toBe(true);

      // Save resumeUrl and enable showResume
      const put1 = await profilePUT(
        jsonRequest('http://localhost/api/admin/profile', 'PUT', {
          resumeUrl: uploaded1.url,
          showResume: true,
        }),
      );
      expect(put1.status).toBe(200);
      const profile1 = await put1.json();
      expect(profile1.resumeUrl).toBe(uploaded1.url);
      expect(profile1.showResume).toBe(true);

      // Upload PDF #2 and replace -> old PDF #1 is deleted
      const validForm2 = new FormData();
      validForm2.append('file', new File([PDF_BYTES], 'resume-2.pdf', { type: 'application/pdf' }));
      const res2 = await uploadResumePOST(
        new Request('http://localhost/api/admin/upload/resume', {
          method: 'POST',
          body: validForm2,
        }),
      );
      expect(res2.status).toBe(201);
      const uploaded2 = (await res2.json()) as { url: string; storageKey: string };
      const file2Path = path.join(tempUploadsDir, uploaded2.storageKey);

      const put2 = await profilePUT(
        jsonRequest('http://localhost/api/admin/profile', 'PUT', {
          resumeUrl: uploaded2.url,
          showResume: false,
        }),
      );
      expect(put2.status).toBe(200);
      const profile2 = await put2.json();
      expect(profile2.resumeUrl).toBe(uploaded2.url);
      expect(profile2.showResume).toBe(false);
      expect(fs.existsSync(file1Path)).toBe(false);
      expect(fs.existsSync(file2Path)).toBe(true);

      // Clear resumeUrl -> PDF #2 is deleted
      const putClear = await profilePUT(
        jsonRequest('http://localhost/api/admin/profile', 'PUT', {
          resumeUrl: null,
        }),
      );
      expect(putClear.status).toBe(200);
      expect((await putClear.json()).resumeUrl).toBeNull();
      expect(fs.existsSync(file2Path)).toBe(false);
    });

    it('validates, persists, updates, and clears Project.videoUrl', async () => {
      await loginAsAdmin();

      // Rejects unsupported video URL -> 400
      const badRes = await projectsPOST(
        jsonRequest('http://localhost/api/admin/projects', 'POST', {
          title: 'Bad Video',
          slug: 'bad-video',
          summary: 'Summary',
          videoUrl: 'https://vimeo.com/123456',
        }),
      );
      expect(badRes.status).toBe(400);

      // Creates project with valid YouTube URL -> 201
      const ytUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
      const createRes = await projectsPOST(
        jsonRequest('http://localhost/api/admin/projects', 'POST', {
          title: 'Video Project',
          slug: 'video-project',
          summary: 'Has a YouTube demo',
          videoUrl: ytUrl,
        }),
      );
      expect(createRes.status).toBe(201);
      const created = await createRes.json();
      expect(created.videoUrl).toBe(ytUrl);

      // Updates to TikTok URL -> 200
      const ttUrl = 'https://www.tiktok.com/@dewvx/video/7401234567890123456';
      const updateRes = await projectPUT(
        jsonRequest(`http://localhost/api/admin/projects/${created.id}`, 'PUT', {
          videoUrl: ttUrl,
        }),
        makeParams({ id: created.id }),
      );
      expect(updateRes.status).toBe(200);
      expect((await updateRes.json()).videoUrl).toBe(ttUrl);

      // Clears videoUrl to null -> 200
      const clearRes = await projectPUT(
        jsonRequest(`http://localhost/api/admin/projects/${created.id}`, 'PUT', {
          videoUrl: null,
        }),
        makeParams({ id: created.id }),
      );
      expect(clearRes.status).toBe(200);
      expect((await clearRes.json()).videoUrl).toBeNull();
    });
  });

  describe('showcase & category previewImages routes', () => {
    it('enforces auth (401), validates payloads (400), and supports full showcase CRUD + reorder', async () => {
      // Unauthenticated -> 401
      expect((await showcaseGET()).status).toBe(401);
      expect(
        (
          await showcasePOST(
            jsonRequest('http://localhost/api/admin/showcase', 'POST', {
              title: 'Unauth',
              imageUrl: '/api/media/a.png',
            }),
          )
        ).status,
      ).toBe(401);

      await loginAsAdmin();

      // Rejects unsafe URLs -> 400
      const badRes = await showcasePOST(
        jsonRequest('http://localhost/api/admin/showcase', 'POST', {
          title: 'Bad Slide',
          imageUrl: 'javascript:alert(1)',
        }),
      );
      expect(badRes.status).toBe(400);

      // Creates two slides -> 201
      const c1 = await showcasePOST(
        jsonRequest('http://localhost/api/admin/showcase', 'POST', {
          title: 'Slide One',
          subtitle: 'Sub',
          imageUrl: '/api/media/slide-1.png',
          linkUrl: '/works/demo',
        }),
      );
      expect(c1.status).toBe(201);
      const slide1 = await c1.json();

      const c2 = await showcasePOST(
        jsonRequest('http://localhost/api/admin/showcase', 'POST', {
          title: 'Slide Two',
          imageUrl: '/api/media/slide-2.png',
        }),
      );
      expect(c2.status).toBe(201);
      const slide2 = await c2.json();

      // Update -> 200
      const u1 = await showcasePUT(
        jsonRequest(`http://localhost/api/admin/showcase/${slide1.id}`, 'PUT', {
          title: 'Slide One Updated',
          isVisible: false,
        }),
        makeParams({ id: slide1.id }),
      );
      expect(u1.status).toBe(200);
      expect((await u1.json()).title).toBe('Slide One Updated');

      // Reorder -> 200
      const r = await showcaseReorderPOST(
        jsonRequest('http://localhost/api/admin/showcase/reorder', 'POST', {
          orderedIds: [slide2.id, slide1.id],
        }),
      );
      expect(r.status).toBe(200);

      const listRes = await showcaseGET();
      expect(listRes.status).toBe(200);
      const listed = (await listRes.json()) as { id: string }[];
      expect(listed.map((s) => s.id)).toEqual([slide2.id, slide1.id]);

      // Delete -> 200
      const d1 = await showcaseDELETE(
        jsonRequest(`http://localhost/api/admin/showcase/${slide1.id}`, 'DELETE'),
        makeParams({ id: slide1.id }),
      );
      expect(d1.status).toBe(200);
    });

    it('validates previewImages on categories and allFolderPreviewImages on profile', async () => {
      await loginAsAdmin();

      const badCat = await categoriesPOST(
        jsonRequest('http://localhost/api/admin/categories', 'POST', {
          name: 'Bad Cat',
          slug: 'bad-cat',
          previewImages: ['javascript:alert(1)'],
        }),
      );
      expect(badCat.status).toBe(400);

      const goodCat = await categoriesPOST(
        jsonRequest('http://localhost/api/admin/categories', 'POST', {
          name: 'Travel',
          slug: 'travel',
          previewImages: ['/api/media/t1.png', '/api/media/t2.png'],
        }),
      );
      expect(goodCat.status).toBe(201);

      const profileRes = await profilePUT(
        jsonRequest('http://localhost/api/admin/profile', 'PUT', {
          showShowcase: true,
          showcaseDefaultLayout: 'tunnel',
          showcaseUseProjectsFallback: false,
          allFolderPreviewImages: ['/api/media/all-1.png'],
        }),
      );
      expect(profileRes.status).toBe(200);
      const updatedProfile = await profileRes.json();
      expect(updatedProfile.showcaseDefaultLayout).toBe('tunnel');
      expect(updatedProfile.showcaseUseProjectsFallback).toBe(false);
      expect(updatedProfile.allFolderPreviewImages).toEqual(['/api/media/all-1.png']);
    });
  });
});
