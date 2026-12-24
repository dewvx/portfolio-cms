import { randomBytes, scryptSync } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { PrismaClient } from '@prisma/client';

type Rgb = readonly [number, number, number];

const PALETTE = {
  royalBlue: [0x15, 0x57, 0xd6] as Rgb,
  cobalt: [0x0f, 0x52, 0xe8] as Rgb,
  deepNavy: [0x07, 0x1a, 0x42] as Rgb,
  navyMid: [0x0d, 0x34, 0x8c] as Rgb,
  warmPaper: [0xff, 0xfd, 0xf9] as Rgb,
  softPaper: [0xf6, 0xf8, 0xfc] as Rgb,
  kraft: [0xd8, 0xb4, 0x86] as Rgb,
  yellow: [0xff, 0xd2, 0x3f] as Rgb,
  pink: [0xff, 0x4f, 0xa3] as Rgb,
  gridLight: [0xdc, 0xe6, 0xf8] as Rgb,
  gridDark: [0x1e, 0x42, 0x94] as Rgb,
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([length, typeAndData, crc]);
}

class Canvas {
  readonly width: number;
  readonly height: number;
  private readonly stride: number;
  private readonly data: Buffer;

  constructor(width: number, height: number, bg: Rgb) {
    this.width = width;
    this.height = height;
    this.stride = 1 + width * 3;
    this.data = Buffer.alloc(this.stride * height);
    for (let y = 0; y < height; y += 1) {
      const rowOffset = y * this.stride;
      this.data[rowOffset] = 0; // filter type None
      for (let x = 0; x < width; x += 1) {
        const px = rowOffset + 1 + x * 3;
        this.data[px] = bg[0];
        this.data[px + 1] = bg[1];
        this.data[px + 2] = bg[2];
      }
    }
  }

  fillRect(x: number, y: number, w: number, h: number, color: Rgb): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.floor(x + w));
    const y1 = Math.min(this.height, Math.floor(y + h));
    for (let py = y0; py < y1; py += 1) {
      const rowOffset = py * this.stride + 1;
      for (let px = x0; px < x1; px += 1) {
        const idx = rowOffset + px * 3;
        this.data[idx] = color[0];
        this.data[idx + 1] = color[1];
        this.data[idx + 2] = color[2];
      }
    }
  }

  strokeRect(x: number, y: number, w: number, h: number, thickness: number, color: Rgb): void {
    this.fillRect(x, y, w, thickness, color);
    this.fillRect(x, y + h - thickness, w, thickness, color);
    this.fillRect(x, y, thickness, h, color);
    this.fillRect(x + w - thickness, y, thickness, h, color);
  }

  fillCircle(cx: number, cy: number, r: number, color: Rgb): void {
    const r2 = r * r;
    const x0 = Math.max(0, Math.floor(cx - r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const x1 = Math.min(this.width, Math.ceil(cx + r));
    const y1 = Math.min(this.height, Math.ceil(cy + r));
    for (let py = y0; py < y1; py += 1) {
      const dy = py - cy;
      const rowOffset = py * this.stride + 1;
      for (let px = x0; px < x1; px += 1) {
        const dx = px - cx;
        if (dx * dx + dy * dy <= r2) {
          const idx = rowOffset + px * 3;
          this.data[idx] = color[0];
          this.data[idx + 1] = color[1];
          this.data[idx + 2] = color[2];
        }
      }
    }
  }

  drawGrid(step: number, lineColor: Rgb): void {
    for (let x = 0; x < this.width; x += step) {
      this.fillRect(x, 0, 1, this.height, lineColor);
    }
    for (let y = 0; y < this.height; y += step) {
      this.fillRect(0, y, this.width, 1, lineColor);
    }
  }

  toPng(): Buffer {
    const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.width, 0);
    ihdr.writeUInt32BE(this.height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 2; // RGB
    ihdr[10] = 0; // compression
    ihdr[11] = 0; // filter
    ihdr[12] = 0; // interlace
    const idat = deflateSync(this.data, { level: 1 });
    return Buffer.concat([
      signature,
      pngChunk('IHDR', ihdr),
      pngChunk('IDAT', idat),
      pngChunk('IEND', Buffer.alloc(0)),
    ]);
  }
}

function drawQrFinder(canvas: Canvas, x: number, y: number, moduleSize: number, fg: Rgb, bg: Rgb): void {
  canvas.fillRect(x, y, moduleSize * 7, moduleSize * 7, fg);
  canvas.fillRect(x + moduleSize, y + moduleSize, moduleSize * 5, moduleSize * 5, bg);
  canvas.fillRect(x + moduleSize * 2, y + moduleSize * 2, moduleSize * 3, moduleSize * 3, fg);
}

function createQrArtwork(): Buffer {
  const size = 600;
  const canvas = new Canvas(size, size, PALETTE.warmPaper);
  canvas.strokeRect(20, 20, size - 40, size - 40, 12, PALETTE.royalBlue);
  canvas.fillRect(46, 46, size - 92, size - 92, PALETTE.softPaper);

  const cells = 21;
  const moduleSize = 20;
  const origin = Math.floor((size - cells * moduleSize) / 2);

  drawQrFinder(canvas, origin, origin, moduleSize, PALETTE.deepNavy, PALETTE.warmPaper);
  drawQrFinder(
    canvas,
    origin + (cells - 7) * moduleSize,
    origin,
    moduleSize,
    PALETTE.deepNavy,
    PALETTE.warmPaper,
  );
  drawQrFinder(
    canvas,
    origin,
    origin + (cells - 7) * moduleSize,
    moduleSize,
    PALETTE.deepNavy,
    PALETTE.warmPaper,
  );

  for (let row = 0; row < cells; row += 1) {
    for (let col = 0; col < cells; col += 1) {
      const inTopLeft = row < 8 && col < 8;
      const inTopRight = row < 8 && col >= cells - 8;
      const inBottomLeft = row >= cells - 8 && col < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      if (row === 6 || col === 6) {
        if ((row + col) % 2 === 0) {
          canvas.fillRect(origin + col * moduleSize, origin + row * moduleSize, moduleSize - 1, moduleSize - 1, PALETTE.royalBlue);
        }
        continue;
      }
      const hash = (row * 31 + col * 17 + row * col) % 7;
      if (hash === 0 || hash === 2 || hash === 4) {
        const color = hash === 4 ? PALETTE.royalBlue : PALETTE.deepNavy;
        canvas.fillRect(
          origin + col * moduleSize,
          origin + row * moduleSize,
          moduleSize - 1,
          moduleSize - 1,
          color,
        );
      }
    }
  }

  // Center badge accent
  canvas.fillRect(size / 2 - 36, size / 2 - 36, 72, 72, PALETTE.warmPaper);
  canvas.strokeRect(size / 2 - 32, size / 2 - 32, 64, 64, 6, PALETTE.pink);
  canvas.fillCircle(size / 2, size / 2, 16, PALETTE.yellow);

  return canvas.toPng();
}

function createProfileArtwork(): Buffer {
  const size = 600;
  const canvas = new Canvas(size, size, PALETTE.softPaper);
  canvas.drawGrid(40, PALETTE.gridLight);

  // Blueprint frame & desk tape accents
  canvas.fillRect(48, 48, 504, 504, PALETTE.royalBlue);
  canvas.fillRect(72, 72, 456, 456, PALETTE.warmPaper);
  canvas.drawGrid(48, PALETTE.gridLight);
  canvas.strokeRect(72, 72, 456, 456, 8, PALETTE.deepNavy);

  // Stylized geometric portrait silhouette
  canvas.fillCircle(300, 260, 145, PALETTE.cobalt);
  canvas.fillCircle(300, 232, 62, PALETTE.warmPaper);
  canvas.fillRect(216, 308, 168, 92, PALETTE.warmPaper);
  canvas.fillCircle(300, 308, 84, PALETTE.warmPaper);
  // Hair/collar accent
  canvas.fillRect(236, 392, 128, 36, PALETTE.deepNavy);
  canvas.fillRect(268, 364, 64, 28, PALETTE.yellow);

  // Top pink clip + sticker corner
  canvas.fillRect(245, 32, 110, 42, PALETTE.pink);
  canvas.strokeRect(245, 32, 110, 42, 4, PALETTE.deepNavy);
  canvas.fillCircle(448, 444, 34, PALETTE.yellow);
  canvas.strokeRect(108, 446, 170, 34, 4, PALETTE.deepNavy);
  canvas.fillRect(112, 450, 162, 26, PALETTE.kraft);

  return canvas.toPng();
}

function createCardArtwork(config: {
  bg: Rgb;
  grid: Rgb;
  primary: Rgb;
  secondary: Rgb;
  accent: Rgb;
  variant: number;
}): Buffer {
  const width = 1200;
  const height = 800;
  const canvas = new Canvas(width, height, config.bg);
  canvas.drawGrid(60, config.grid);

  // Outer blueprint border & header bar
  canvas.strokeRect(48, 48, width - 96, height - 96, 8, config.primary);
  canvas.fillRect(48, 48, width - 96, 68, config.primary);
  canvas.fillCircle(94, 82, 12, PALETTE.yellow);
  canvas.fillCircle(132, 82, 12, PALETTE.pink);
  canvas.fillCircle(170, 82, 12, PALETTE.warmPaper);
  canvas.fillRect(width - 280, 72, 190, 20, PALETTE.warmPaper);

  if (config.variant % 4 === 0) {
    // Stacked poster cards layout
    canvas.fillRect(110, 180, 520, 480, PALETTE.deepNavy);
    canvas.fillRect(130, 200, 480, 440, PALETTE.warmPaper);
    canvas.fillRect(164, 234, 412, 230, config.secondary);
    canvas.fillCircle(370, 349, 78, config.accent);
    canvas.fillRect(164, 498, 280, 28, PALETTE.deepNavy);
    canvas.fillRect(164, 544, 380, 18, PALETTE.kraft);
    canvas.fillRect(164, 576, 310, 18, config.grid);

    canvas.fillRect(690, 210, 390, 200, config.accent);
    canvas.strokeRect(690, 210, 390, 200, 6, PALETTE.deepNavy);
    canvas.fillRect(690, 450, 390, 210, PALETTE.warmPaper);
    canvas.strokeRect(690, 450, 390, 210, 6, PALETTE.deepNavy);
    canvas.fillRect(726, 490, 220, 26, config.primary);
    canvas.fillRect(726, 536, 310, 18, PALETTE.deepNavy);
    canvas.fillRect(726, 572, 250, 18, config.secondary);
  } else if (config.variant % 4 === 1) {
    // UI browser mockup composition
    canvas.fillRect(120, 175, 960, 515, PALETTE.deepNavy);
    canvas.fillRect(136, 191, 928, 483, PALETTE.warmPaper);
    canvas.fillRect(136, 191, 240, 483, config.secondary);
    canvas.fillRect(172, 235, 168, 30, PALETTE.warmPaper);
    canvas.fillRect(172, 290, 140, 18, config.accent);
    canvas.fillRect(172, 330, 155, 18, PALETTE.warmPaper);
    canvas.fillRect(172, 370, 125, 18, PALETTE.warmPaper);

    canvas.fillRect(416, 235, 608, 175, config.primary);
    canvas.fillCircle(910, 322, 58, config.accent);
    canvas.fillRect(452, 280, 320, 32, PALETTE.warmPaper);
    canvas.fillRect(452, 330, 220, 20, PALETTE.kraft);

    for (let i = 0; i < 3; i += 1) {
      const cx = 416 + i * 210;
      canvas.fillRect(cx, 446, 188, 188, i === 1 ? config.accent : PALETTE.softPaper);
      canvas.strokeRect(cx, 446, 188, 188, 5, PALETTE.deepNavy);
      canvas.fillRect(cx + 22, 474, 144, 70, i === 0 ? config.primary : PALETTE.navyMid);
      canvas.fillRect(cx + 22, 566, 120, 18, PALETTE.deepNavy);
      canvas.fillRect(cx + 22, 594, 88, 14, config.secondary);
    }
  } else if (config.variant % 4 === 2) {
    // Editorial diagonal/geometric grid poster
    canvas.fillRect(120, 180, 440, 500, config.primary);
    canvas.fillCircle(340, 400, 140, PALETTE.warmPaper);
    canvas.fillCircle(340, 400, 74, config.accent);
    canvas.fillRect(170, 580, 340, 32, PALETTE.deepNavy);

    canvas.fillRect(610, 180, 470, 230, PALETTE.kraft);
    canvas.strokeRect(610, 180, 470, 230, 6, PALETTE.deepNavy);
    canvas.fillRect(650, 220, 280, 32, PALETTE.deepNavy);
    canvas.fillRect(650, 272, 380, 20, PALETTE.warmPaper);
    canvas.fillRect(650, 310, 310, 20, PALETTE.warmPaper);

    canvas.fillRect(610, 450, 220, 230, config.secondary);
    canvas.fillRect(860, 450, 220, 230, PALETTE.deepNavy);
    canvas.fillCircle(720, 565, 58, PALETTE.warmPaper);
    canvas.fillRect(910, 515, 120, 100, config.accent);
  } else {
    // Blueprint specimen & color swatch deck
    const swatches: Rgb[] = [PALETTE.royalBlue, PALETTE.deepNavy, PALETTE.yellow, PALETTE.pink, PALETTE.kraft];
    for (let i = 0; i < swatches.length; i += 1) {
      const sx = 110 + i * 200;
      canvas.fillRect(sx, 190, 170, 250, swatches[i]);
      canvas.strokeRect(sx, 190, 170, 250, 6, PALETTE.deepNavy);
      canvas.fillRect(sx + 18, 376, 134, 42, PALETTE.warmPaper);
    }

    canvas.fillRect(110, 488, 970, 192, PALETTE.warmPaper);
    canvas.strokeRect(110, 488, 970, 192, 6, PALETTE.deepNavy);
    canvas.fillRect(156, 534, 340, 34, config.primary);
    canvas.fillRect(156, 588, 520, 22, PALETTE.deepNavy);
    canvas.fillRect(156, 624, 410, 18, config.secondary);
    canvas.fillCircle(940, 584, 58, config.accent);
    canvas.fillCircle(940, 584, 24, PALETTE.deepNavy);
  }

  return canvas.toPng();
}

function writeSeedAssets(uploadsDir: string): void {
  fs.mkdirSync(uploadsDir, { recursive: true });

  const assets: Array<{ filename: string; content: () => Buffer }> = [
    { filename: 'seed-profile.png', content: createProfileArtwork },
    { filename: 'seed-qr.png', content: createQrArtwork },
    {
      filename: 'seed-focus-1.png',
      content: () =>
        createCardArtwork({
          bg: PALETTE.softPaper,
          grid: PALETTE.gridLight,
          primary: PALETTE.royalBlue,
          secondary: PALETTE.cobalt,
          accent: PALETTE.yellow,
          variant: 0,
        }),
    },
    {
      filename: 'seed-focus-2.png',
      content: () =>
        createCardArtwork({
          bg: PALETTE.deepNavy,
          grid: PALETTE.gridDark,
          primary: PALETTE.cobalt,
          secondary: PALETTE.navyMid,
          accent: PALETTE.pink,
          variant: 1,
        }),
    },
    {
      filename: 'seed-focus-3.png',
      content: () =>
        createCardArtwork({
          bg: PALETTE.warmPaper,
          grid: PALETTE.gridLight,
          primary: PALETTE.deepNavy,
          secondary: PALETTE.pink,
          accent: PALETTE.yellow,
          variant: 2,
        }),
    },
    {
      filename: 'seed-focus-4.png',
      content: () =>
        createCardArtwork({
          bg: PALETTE.softPaper,
          grid: PALETTE.gridLight,
          primary: PALETTE.royalBlue,
          secondary: PALETTE.pink,
          accent: PALETTE.kraft,
          variant: 3,
        }),
    },
    {
      filename: 'seed-project-1.png',
      content: () =>
        createCardArtwork({
          bg: PALETTE.deepNavy,
          grid: PALETTE.gridDark,
          primary: PALETTE.royalBlue,
          secondary: PALETTE.cobalt,
          accent: PALETTE.yellow,
          variant: 0,
        }),
    },
    {
      filename: 'seed-project-2.png',
      content: () =>
        createCardArtwork({
          bg: PALETTE.softPaper,
          grid: PALETTE.gridLight,
          primary: PALETTE.royalBlue,
          secondary: PALETTE.navyMid,
          accent: PALETTE.pink,
          variant: 1,
        }),
    },
    {
      filename: 'seed-project-3.png',
      content: () =>
        createCardArtwork({
          bg: PALETTE.warmPaper,
          grid: PALETTE.gridLight,
          primary: PALETTE.cobalt,
          secondary: PALETTE.pink,
          accent: PALETTE.yellow,
          variant: 2,
        }),
    },
    {
      filename: 'seed-project-4.png',
      content: () =>
        createCardArtwork({
          bg: PALETTE.deepNavy,
          grid: PALETTE.gridDark,
          primary: PALETTE.royalBlue,
          secondary: PALETTE.pink,
          accent: PALETTE.kraft,
          variant: 3,
        }),
    },
    {
      filename: 'seed-gallery-1.png',
      content: () =>
        createCardArtwork({
          bg: PALETTE.warmPaper,
          grid: PALETTE.gridLight,
          primary: PALETTE.deepNavy,
          secondary: PALETTE.royalBlue,
          accent: PALETTE.yellow,
          variant: 1,
        }),
    },
    {
      filename: 'seed-gallery-2.png',
      content: () =>
        createCardArtwork({
          bg: PALETTE.softPaper,
          grid: PALETTE.gridLight,
          primary: PALETTE.navyMid,
          secondary: PALETTE.pink,
          accent: PALETTE.yellow,
          variant: 3,
        }),
    },
  ];

  for (const asset of assets) {
    fs.writeFileSync(path.join(uploadsDir, asset.filename), asset.content());
  }
}

function hashPassword(plain: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(plain, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export async function seedDatabase(
  client: PrismaClient,
  uploadsDir: string,
  env: { adminEmail?: string; adminPassword?: string } = {},
): Promise<void> {
  const adminEmail = (env.adminEmail || process.env.ADMIN_EMAIL || 'admin@portfolio.local')
    .trim()
    .toLowerCase();
  const adminPassword = env.adminPassword || process.env.ADMIN_PASSWORD || 'admin1234';

  writeSeedAssets(uploadsDir);

  await client.adminUser.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      passwordHash: hashPassword(adminPassword),
      isDefaultPassword: true,
    },
    update: {},
  });

  await client.siteProfile.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      siteName: 'Korn Blueprint Studio',
      metaDescription:
        'Portfolio ของนักออกแบบ Brand Identity, UI/UX และ Visual Campaign ที่เปลี่ยนไอเดียซับซ้อนให้กลายเป็นงานออกแบบที่ชัดเจนและใช้งานได้จริง',
      ogImageUrl: '/api/media/seed-project-1.png',
      heroTitle: 'Design with Blueprint Clarity',
      heroSubtitle: 'Brand Identity • UI/UX Web • Creative Direction',
      heroBadge: 'Available for 2026–2027 Projects',
      heroIntro:
        'สวัสดีครับ ผมกรณ์ — นักออกแบบสื่อดิจิทัลและระบบอัตลักษณ์แบรนด์ที่หลงใหลในงานโครงสร้างกริด ฟอนต์ที่อ่านง่าย และรายละเอียดที่ทำให้แบรนด์มีชีวิต',
      heroPrimaryCta: 'ดูผลงานทั้งหมด',
      heroSecondaryCta: 'ติดต่อร่วมงาน',
      aboutBio:
        'ทำงานออกแบบแบบครบวงจรตั้งแต่การวางกลยุทธ์แบรนด์ ออกแบบระบบ Design System สำหรับเว็บแอป ไปจนถึงอาร์ตไดเรกชันของแคมเปญสื่อสารทั้งออนไลน์และสิ่งพิมพ์ โดยยึดหลักคิดแบบสถาปัตยกรรมที่เน้นโครงสร้างชัดเจนและความยืดหยุ่นต่อการใช้งานจริง',
      profileImageUrl: '/api/media/seed-profile.png',
      profileMetaJson: JSON.stringify([
        { label: 'Location', value: 'Bangkok, Thailand' },
        { label: 'Focus', value: 'Brand & Digital Product Design' },
        { label: 'Languages', value: 'Thai / English' },
      ]),
      contactEmail: 'hello@kornblueprint.local',
      contactQrImageUrl: '/api/media/seed-qr.png',
      contactLinksJson: JSON.stringify([
        { label: 'Behance', url: 'https://www.behance.net/' },
        { label: 'LinkedIn', url: 'https://www.linkedin.com/' },
        { label: 'Instagram', url: 'https://www.instagram.com/' },
      ]),
      showAbout: true,
      showFocusAreas: true,
      showWorks: true,
      showContact: true,
    },
    update: {},
  });

  if ((await client.experienceItem.count()) === 0) {
    await client.experienceItem.createMany({
      data: [
        {
          period: '2024 — Present',
          title: 'Senior Product & Brand Designer',
          organization: 'Blueprint Collective Studio',
          description:
            'ดูแลการออกแบบระบบ Design System, หน้า Landing Page และอัตลักษณ์แบรนด์ให้กับลูกค้าสายเทคโนโลยีและรีเทลในประเทศไทย',
          sortOrder: 1,
        },
        {
          period: '2022 — 2024',
          title: 'UI/UX & Graphic Designer',
          organization: 'Klang Digital Lab',
          description:
            'ออกแบบเว็บไซต์อีคอมเมิร์ซ โมบายล์แอป และชุดกราฟิกแคมเปญประจำไตรมาส พร้อมทำงานใกล้ชิดกับทีมพัฒนา Frontend',
          sortOrder: 2,
        },
        {
          period: '2020 — 2022',
          title: 'Visual Designer (Internship → Junior)',
          organization: 'Siam Craft House',
          description:
            'ออกแบบสื่อสิ่งพิมพ์ โปสเตอร์นิทรรศการ และบรรจุภัณฑ์สำหรับแบรนด์งานคราฟต์และคาเฟ่ท้องถิ่น',
          sortOrder: 3,
        },
      ],
    });
  }

  if ((await client.skillItem.count()) === 0) {
    await client.skillItem.createMany({
      data: [
        { name: 'Figma & Design Systems', group: 'Design', sortOrder: 1 },
        { name: 'Brand Identity & Typography', group: 'Design', sortOrder: 2 },
        { name: 'Editorial & Print Layout', group: 'Design', sortOrder: 3 },
        { name: 'HTML / CSS / Tailwind', group: 'Frontend', sortOrder: 4 },
        { name: 'React & Next.js Basics', group: 'Frontend', sortOrder: 5 },
        { name: 'Interactive Prototyping', group: 'Frontend', sortOrder: 6 },
        { name: 'Adobe Illustrator', group: 'Tools', sortOrder: 7 },
        { name: 'Adobe Photoshop', group: 'Tools', sortOrder: 8 },
        { name: 'Motion & After Effects', group: 'Tools', sortOrder: 9 },
      ],
    });
  }

  if ((await client.focusArea.count()) === 0) {
    await client.focusArea.createMany({
      data: [
        {
          title: 'Brand Identity Systems',
          description: 'สร้างโลโก้ ระบบสี ฟอนต์ และ Brand Guideline ที่ขยายต่อได้ง่ายทั้งออนไลน์และออฟไลน์',
          imageUrl: '/api/media/seed-focus-1.png',
          sortOrder: 1,
          isVisible: true,
        },
        {
          title: 'UI/UX & Web Design',
          description: 'ออกแบบประสบการณ์ผู้ใช้ โครงสร้างข้อมูล และหน้าตาเว็บแอปที่อ่านง่ายและรองรับทุกหน้าจอ',
          imageUrl: '/api/media/seed-focus-2.png',
          sortOrder: 2,
          isVisible: true,
        },
        {
          title: 'Campaign & Graphic Posters',
          description: 'อาร์ตไดเรกชัน โปสเตอร์เปิดตัว และ Key Visual ที่ดึงดูดสายตาและสื่อสารสาระได้ชัดเจน',
          imageUrl: '/api/media/seed-focus-3.png',
          sortOrder: 3,
          isVisible: true,
        },
        {
          title: 'Design Token & Handoff',
          description: 'จัดระเบียบ Component Library และคู่มือส่งต่อให้ทีมพัฒนาทำงานได้อย่างรวดเร็วและแม่นยำ',
          imageUrl: '/api/media/seed-focus-4.png',
          sortOrder: 4,
          isVisible: true,
        },
      ],
    });
  }

  const brandCategory = await client.category.upsert({
    where: { slug: 'brand-identity' },
    create: {
      name: 'Brand Identity',
      slug: 'brand-identity',
      description: 'งานออกแบบอัตลักษณ์แบรนด์ โลโก้ และระบบภาพรวมสำหรับองค์กรและสตาร์ทอัป',
      sortOrder: 1,
    },
    update: {},
  });

  const uiUxCategory = await client.category.upsert({
    where: { slug: 'ui-ux-web' },
    create: {
      name: 'UI/UX & Web',
      slug: 'ui-ux-web',
      description: 'งานออกแบบเว็บไซต์ แอปพลิเคชัน และ Design System',
      sortOrder: 2,
    },
    update: {},
  });

  const campaignCategory = await client.category.upsert({
    where: { slug: 'graphic-campaign' },
    create: {
      name: 'Graphic Campaign',
      slug: 'graphic-campaign',
      description: 'โปสเตอร์ งานพิมพ์ และแคมเปญสื่อสารออนไลน์',
      sortOrder: 3,
    },
    update: {},
  });

  const projectSeeds = [
    {
      slug: 'northgrid-identity-system',
      title: 'NorthGrid Identity System',
      summary: 'ออกแบบอัตลักษณ์แบรนด์ใหม่และคู่มือการใช้งานแบบ Blueprint Grid สำหรับแพลตฟอร์มพลังงานสะอาด',
      contentMarkdown: [
        '## โจทย์โครงการ',
        'NorthGrid ต้องการปรับภาพลักษณ์จากบริษัทวิศวกรรมแบบเดิมให้กลายเป็นแบรนด์เทคโนโลยีพลังงานที่เข้าถึงง่าย ชัดเจน และน่าเชื่อถือสำหรับลูกค้าองค์กร',
        '',
        '## แนวคิดการออกแบบ',
        '- ใช้โครงสร้างกริดแบบพิมพ์เขียว (Blueprint Royal Blue `#1557D6`) ตัดกับสีกระดาษอุ่น `#FFFDF9`',
        '- กำหนดคู่ฟอนต์ `Space Grotesk` และ `Noto Sans Thai` เพื่อให้อ่านสบายทั้งไทยและอังกฤษ',
        '- สร้างชุดไอคอนและโมดูลกราฟิกที่สามารถนำไปประกอบเป็นสไลด์ โปสเตอร์ และหน้าเว็บได้ทันที',
        '',
        '## ผลลัพธ์',
        'ลดระยะเวลาในการจัดทำสื่อนำเสนอใหม่ลง 40% และทำให้การสื่อสารของทุกทีมมีทิศทางเดียวกัน',
      ].join('\n'),
      coverImageUrl: '/api/media/seed-project-1.png',
      categoryId: brandCategory.id,
      year: '2026',
      role: 'Lead Brand Designer',
      client: 'NorthGrid Energy',
      tagsJson: JSON.stringify(['Branding', 'Guideline', 'Typography']),
      linksJson: JSON.stringify([{ label: 'Case Study', url: 'https://example.com/northgrid' }]),
      isFeatured: true,
      isPublished: true,
      sortOrder: 1,
      gallery: [
        {
          imageUrl: '/api/media/seed-gallery-1.png',
          storageKey: 'seed-gallery-1.png',
          caption: 'ตัวอย่างระบบ UI Grid และคอมโพเนนต์หลักของแบรนด์',
          sortOrder: 1,
        },
        {
          imageUrl: '/api/media/seed-gallery-2.png',
          storageKey: 'seed-gallery-2.png',
          caption: 'ชุดสี Blueprint Palette และการนำไปใช้กับสื่อสิ่งพิมพ์',
          sortOrder: 2,
        },
      ],
    },
    {
      slug: 'baan-craft-web-platform',
      title: 'Baan Craft Web Platform',
      summary: 'ออกแบบ UI/UX เว็บไซต์และระบบจัดการแคตตาล็อกสินค้าสำหรับคอมมูนิตี้งานคราฟต์ไทย',
      contentMarkdown: [
        '## ปัญหาที่พบ',
        'ผู้ใช้งานเดิมค้นหาสินค้าและรายละเอียดผู้ผลิตได้ยาก เนื่องจากโครงสร้างหน้าเว็บซับซ้อนและไม่รองรับหน้าจอมือถือ',
        '',
        '## สิ่งที่ส่งมอบ',
        '- ปรับสถาปัตยกรรมข้อมูล (Information Architecture) ใหม่ให้เลือกดูตามหมวดหมู่ได้ใน 2 คลิก',
        '- ออกแบบหน้า Showcase ที่เน้นภาพถ่ายขนาดใหญ่และรายละเอียดวัสดุอย่างครบถ้วน',
        '- สร้าง Design Token และคอมโพเนนต์ใน Figma พร้อมส่งต่อให้ทีมพัฒนา Next.js',
      ].join('\n'),
      coverImageUrl: '/api/media/seed-project-2.png',
      categoryId: uiUxCategory.id,
      year: '2025',
      role: 'UI/UX Designer',
      client: 'Baan Craft Collective',
      tagsJson: JSON.stringify(['UI/UX', 'Web App', 'Design System']),
      linksJson: JSON.stringify([{ label: 'Live Demo', url: 'https://example.com/baancraft' }]),
      isFeatured: true,
      isPublished: true,
      sortOrder: 2,
      gallery: [
        {
          imageUrl: '/api/media/seed-gallery-1.png',
          storageKey: 'seed-gallery-1.png',
          caption: 'หน้าจอจัดการข้อมูลและระบบกรองหมวดหมู่บนเดสก์ท็อป',
          sortOrder: 1,
        },
      ],
    },
    {
      slug: 'bangkok-design-week-posters',
      title: 'Bangkok Print & Grid Festival',
      summary: 'ชุดโปสเตอร์และ Key Visual สำหรับนิทรรศการงานออกแบบตัวอักษรและสิ่งพิมพ์ร่วมสมัย',
      contentMarkdown: [
        '## แนวคิดสร้างสรรค์',
        'ผสมผสานอารมณ์ของบอร์ดตัดแปะบนโต๊ะทำงานกับเรขาคณิตแบบโมเดิร์น ใช้สีเหลืองสติกเกอร์และชมพูคลิปเป็นจุดนำสายตา',
        '',
        '## ชิ้นงานที่ผลิต',
        '- โปสเตอร์หลักขนาด A1 จำนวน 4 แบบ',
        '- ชุดป้ายบอกทางและบัตรเชิญเข้างาน',
        '- เทมเพลตโซเชียลมีเดียสำหรับโปรโมตตารางเสวนา',
      ].join('\n'),
      coverImageUrl: '/api/media/seed-project-3.png',
      categoryId: campaignCategory.id,
      year: '2025',
      role: 'Art Director & Graphic Designer',
      client: 'Print & Grid Festival',
      tagsJson: JSON.stringify(['Poster', 'Editorial', 'Campaign']),
      linksJson: JSON.stringify([]),
      isFeatured: false,
      isPublished: true,
      sortOrder: 3,
      gallery: [
        {
          imageUrl: '/api/media/seed-gallery-2.png',
          storageKey: 'seed-gallery-2.png',
          caption: 'ชุดตัวอย่างคู่สีและองค์ประกอบกราฟิกในแคมเปญ',
          sortOrder: 1,
        },
      ],
    },
    {
      slug: 'mono-studio-color-deck',
      title: 'Mono Studio Packaging & Deck',
      summary: 'ระบบสี โครงสร้างฉลากสินค้า และชุดสไลด์นำเสนอสำหรับแบรนด์เครื่องเขียนดีไซน์',
      contentMarkdown: [
        '## ขอบเขตงาน',
        'สร้างระบบสีแยกตามกลุ่มสินค้า (Color Coding) เพื่อให้ลูกค้าเลือกซื้อได้รวดเร็วทั้งบนชั้นวางและในร้านค้าออนไลน์',
        '',
        '## รายละเอียดสำคัญ',
        '- ใช้สติกเกอร์ระบุรุ่นและกระดาษคราฟต์เพื่อสื่อถึงความอบอุ่นและงานทำมือ',
        '- จัดทำไฟล์ Artwork พร้อมพิมพ์และเทมเพลตแคตตาล็อกประจำฤดูกาล',
      ].join('\n'),
      coverImageUrl: '/api/media/seed-project-4.png',
      categoryId: brandCategory.id,
      year: '2024',
      role: 'Brand & Packaging Designer',
      client: 'Mono Stationery Studio',
      tagsJson: JSON.stringify(['Packaging', 'Color System', 'Print']),
      linksJson: JSON.stringify([]),
      isFeatured: false,
      isPublished: true,
      sortOrder: 4,
      gallery: [],
    },
  ];

  for (const item of projectSeeds) {
    const { gallery, ...projectData } = item;
    const project = await client.project.upsert({
      where: { slug: projectData.slug },
      create: projectData,
      update: {},
    });

    const existingImages = await client.projectImage.count({
      where: { projectId: project.id },
    });

    if (existingImages === 0 && gallery.length > 0) {
      await client.projectImage.createMany({
        data: gallery.map((img) => ({
          projectId: project.id,
          imageUrl: img.imageUrl,
          storageKey: img.storageKey,
          caption: img.caption,
          sortOrder: img.sortOrder,
        })),
      });
    }
  }
}

function isDirectExecution(): boolean {
  const invokedPath = process.argv[1];
  if (!invokedPath) return false;
  const resolvedInvoked = path.resolve(invokedPath);
  const resolvedCurrent = path.resolve(fileURLToPath(import.meta.url));
  if (process.platform === 'win32') {
    return resolvedInvoked.toLowerCase() === resolvedCurrent.toLowerCase();
  }
  return resolvedInvoked === resolvedCurrent;
}

if (isDirectExecution()) {
  const client = new PrismaClient();
  const uploadsDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || './data/uploads');
  seedDatabase(client, uploadsDir, {
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD,
  })
    .then(() => {
      console.log(`Seed complete. Uploads directory: ${uploadsDir}`);
    })
    .catch((error: unknown) => {
      console.error('Seed failed:', error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await client.$disconnect();
    });
}
