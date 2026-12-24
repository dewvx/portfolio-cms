import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedDatabase } from '../../prisma/seed';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const EXPECTED_SEED_FILES = [
  'seed-profile.png',
  'seed-qr.png',
  'seed-focus-1.png',
  'seed-focus-2.png',
  'seed-focus-3.png',
  'seed-focus-4.png',
  'seed-project-1.png',
  'seed-project-2.png',
  'seed-project-3.png',
  'seed-project-4.png',
  'seed-gallery-1.png',
  'seed-gallery-2.png',
];

describe('seedDatabase', () => {
  let tempDir: string;
  let tempUploadsDir: string;
  let dbUrl: string;
  let db: PrismaClient;

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-seed-test-'));
    tempUploadsDir = path.join(tempDir, 'uploads');
    const tempDbPath = path.join(tempDir, 'test.db');
    dbUrl = `file:${tempDbPath.replace(/\\/g, '/')}`;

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

  afterAll(async () => {
    if (db) {
      await db.$disconnect();
    }
    if (tempDir) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('seeds starter data and PNG assets idempotently across repeated runs', async () => {
    const seedEnv = {
      adminEmail: 'admin@portfolio.local',
      adminPassword: 'admin1234',
    };

    await seedDatabase(db, tempUploadsDir, seedEnv);
    const firstAdmin = await db.adminUser.findUnique({
      where: { email: seedEnv.adminEmail },
    });
    const firstImageCount = await db.projectImage.count();

    await seedDatabase(db, tempUploadsDir, seedEnv);

    expect(await db.adminUser.count()).toBe(1);
    const admin = await db.adminUser.findUnique({
      where: { email: seedEnv.adminEmail },
    });
    expect(admin).not.toBeNull();
    expect(admin?.isDefaultPassword).toBe(true);
    expect(admin?.passwordHash).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(admin?.passwordHash).toBe(firstAdmin?.passwordHash);

    const profile = await db.siteProfile.findUnique({ where: { id: 1 } });
    expect(profile).not.toBeNull();
    expect(profile?.profileImageUrl).toBe('/api/media/seed-profile.png');
    expect(profile?.contactQrImageUrl).toBe('/api/media/seed-qr.png');

    expect(await db.experienceItem.count()).toBe(3);
    expect(await db.skillItem.count()).toBe(9);
    expect(await db.focusArea.count()).toBe(4);
    expect(await db.category.count()).toBe(3);
    expect(await db.project.count({ where: { isPublished: true } })).toBe(4);
    expect(await db.project.count({ where: { isFeatured: true } })).toBe(2);
    expect(await db.projectImage.count()).toBe(firstImageCount);
    expect(firstImageCount).toBeGreaterThanOrEqual(2);

    for (const filename of EXPECTED_SEED_FILES) {
      const filePath = path.join(tempUploadsDir, filename);
      expect(fs.existsSync(filePath), `Expected ${filename} to exist`).toBe(true);
      const header = fs.readFileSync(filePath).subarray(0, 8);
      expect(header.equals(PNG_MAGIC), `Expected ${filename} to have PNG magic bytes`).toBe(true);
    }
  });
});
