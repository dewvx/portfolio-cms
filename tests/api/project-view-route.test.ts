import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const sessionMock = vi.hoisted(() => ({
  adminSession: null as { id: string; email: string } | null,
}));

vi.mock('@/server/auth/session', () => ({
  getAdminSession: async () => sessionMock.adminSession,
}));

function makeViewRequest(slug: string, ip = '203.0.113.50'): Request {
  return new Request(`http://localhost/api/projects/${slug}/view`, {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
  });
}

describe('POST /api/projects/[slug]/view', () => {
  let tempDir: string;
  let db: PrismaClient;
  let POST: typeof import('@/app/api/projects/[slug]/view/route').POST;
  let projectViewLimiter: typeof import('@/server/lib/view-tracker').projectViewLimiter;

  beforeAll(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-view-test-'));
    const tempDbPath = path.join(tempDir, 'test.db');
    const dbUrl = `file:${tempDbPath.replace(/\\/g, '/')}`;
    process.env.DATABASE_URL = dbUrl;

    const prismaCli = path.resolve(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js');
    execFileSync(process.execPath, [prismaCli, 'db', 'push', '--skip-generate'], {
      env: { ...process.env, DATABASE_URL: dbUrl },
      stdio: 'pipe',
    });

    vi.resetModules();
    const prismaModule = await import('@/server/db/prisma');
    db = prismaModule.prisma;
    ({ projectViewLimiter } = await import('@/server/lib/view-tracker'));
    ({ POST } = await import('@/app/api/projects/[slug]/view/route'));
  });

  beforeEach(async () => {
    sessionMock.adminSession = null;
    projectViewLimiter.reset();
    await db.project.deleteMany();
  });

  afterAll(async () => {
    if (db) {
      await db.$disconnect();
    }
    if (tempDir) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('increments viewCount for published projects, deduplicates per IP, and skips admin views', async () => {
    const published = await db.project.create({
      data: {
        title: 'Published Work',
        slug: 'published-work',
        summary: 'Visible',
        isPublished: true,
      },
    });
    await db.project.create({
      data: {
        title: 'Draft Work',
        slug: 'draft-work',
        summary: 'Hidden',
        isPublished: false,
      },
    });

    // First visitor view increments
    const res1 = await POST(makeViewRequest('published-work', '198.51.100.1'), {
      params: Promise.resolve({ slug: 'published-work' }),
    });
    expect(res1.status).toBe(200);
    expect(await res1.json()).toEqual({ counted: true });

    // Same IP within dedup window does not increment
    const resDup = await POST(makeViewRequest('published-work', '198.51.100.1'), {
      params: Promise.resolve({ slug: 'published-work' }),
    });
    expect(resDup.status).toBe(200);
    expect(await resDup.json()).toEqual({ counted: false });

    // Admin session does not increment
    sessionMock.adminSession = { id: 'admin-1', email: 'admin@example.com' };
    const resAdmin = await POST(makeViewRequest('published-work', '198.51.100.2'), {
      params: Promise.resolve({ slug: 'published-work' }),
    });
    expect(resAdmin.status).toBe(200);
    expect(await resAdmin.json()).toEqual({ counted: false });
    sessionMock.adminSession = null;

    // Different visitor IP increments again
    const res2 = await POST(makeViewRequest('published-work', '198.51.100.3'), {
      params: Promise.resolve({ slug: 'published-work' }),
    });
    expect(res2.status).toBe(200);
    expect(await res2.json()).toEqual({ counted: true });

    const updated = await db.project.findUnique({ where: { id: published.id } });
    expect(updated?.viewCount).toBe(2);

    // Draft and missing projects return 404
    const resDraft = await POST(makeViewRequest('draft-work', '198.51.100.4'), {
      params: Promise.resolve({ slug: 'draft-work' }),
    });
    expect(resDraft.status).toBe(404);

    const resMissing = await POST(makeViewRequest('does-not-exist', '198.51.100.4'), {
      params: Promise.resolve({ slug: 'does-not-exist' }),
    });
    expect(resMissing.status).toBe(404);
  });
});
