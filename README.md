# Portfolio CMS & Showcase

A full-stack portfolio website and content management system built with **Next.js 15 (App Router)**, **React 19**, **Tailwind CSS v4**, **Prisma**, and **SQLite**, with local disk media storage and HMAC-SHA256 cookie authentication.

---

## Prerequisites

- **Node.js `v22+`** (verified on `v22.23.4`)
- **npm `10+`** (verified on `10.9.9`)

> **Windows PowerShell note:** If PowerShell's script execution policy blocks bare `npm` or `npx` (`*.ps1` scripts), invoke `npm.cmd` and `npx.cmd` explicitly (as shown throughout this guide).

---

## Quick Start

1. **Install dependencies**

   ```powershell
   npm.cmd install
   ```

2. **Create `.env` from `.env.example`**

   ```powershell
   Copy-Item .env.example .env
   ```

   Generate a random 64-character hex string for `SESSION_SECRET` (minimum 16 characters required; 64 hex chars recommended) and set it in `.env`:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Keep `.env` out of version control (already listed in `.gitignore`). Example variables in `.env.example`:

   - `DATABASE_URL="file:../data/portfolio.db"`
   - `ADMIN_EMAIL="admin@portfolio.local"`
   - `ADMIN_PASSWORD="admin1234"`
   - `SESSION_SECRET="replace-with-64-char-random-hex"`
   - `UPLOAD_DIR="./data/uploads"`
   - `NEXT_PUBLIC_SITE_URL="http://localhost:3000"` (used for `metadataBase` so Open Graph URLs resolve to absolute URLs)
   - `LINE_CHANNEL_ACCESS_TOKEN=""` (optional: LINE Messaging API channel access token for contact form alerts)
   - `LINE_USER_ID=""` (optional: destination LINE user ID receiving contact form push notifications)

3. **Push the Prisma schema to SQLite**

   ```powershell
   npx.cmd prisma db push
   ```

4. **Seed initial content & default media**

   ```powershell
   npx.cmd tsx prisma/seed.ts
   ```

   > **Note on `.env` values during seeding:** `prisma/seed.ts` reads `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `UPLOAD_DIR` from `process.env` and falls back to `admin@portfolio.local`, `admin1234`, and `./data/uploads` when unset. Because `tsx prisma/seed.ts` (and `npm.cmd run db:seed`) does not automatically load `.env` into `process.env`, pass `--env-file=.env` when seeding with custom values:
   >
   > ```powershell
   > npx.cmd tsx --env-file=.env prisma/seed.ts
   > ```
   >
   > (Prisma CLI commands like `prisma db push` load `.env` automatically.)

5. **Start the development server**

   ```powershell
   npm.cmd run dev
   ```

   Open `http://localhost:3000`.

---

## Default Admin Credentials

If seeded with the default values from `.env.example`:

- **Login URL:** `/admin/login`
- **Email:** `admin@portfolio.local`
- **Password:** `admin1234`

> **Security reminder:** Log in immediately and change the default password in **`/admin/settings`**. The seeded user starts with `isDefaultPassword = true`, which displays a warning banner in the admin dashboard until updated.

---

## Feature & Route Overview

### Public Routes
- **`/`** — Portfolio landing page featuring Hero banner, About (bio, profile metadata, Experience timeline, Skills), Focus Areas, Works showcase (with category folder filtering, live search, and Tech Stack/Tag chips synced to URL query params), and Contact section (email, links, QR image, and contact form forwarding to LINE OA via `POST /api/contact`). Includes a **TH / EN** UI language switcher (stored in the `portfolio_locale` cookie) and admin-configurable section visibility.
- **`/works/[slug]`** — Case study detail page with Markdown rendering (`react-markdown` + `remark-gfm`), project metadata (year, role, client, category, tags, external links), optional embedded video (`YouTube`, `YouTube Shorts`, `TikTok`, `Instagram Reels`), an interactive image gallery lightbox, privacy-friendly view counter (`POST /api/projects/[slug]/view`), and dynamic Open Graph metadata (`og:image`, title, summary).
- **`POST /api/contact`** — Public contact form endpoint with Zod validation, honeypot field, per-IP in-memory rate limiting (5 requests / 10 min), and LINE Messaging API push notification (`LINE_CHANNEL_ACCESS_TOKEN` + `LINE_USER_ID`).
- **`POST /api/projects/[slug]/view`** — Privacy-friendly view counter that increments `Project.viewCount` without storing personal data, skips admin sessions, and deduplicates per IP/slug in memory (30 min window) plus `sessionStorage` client-side.
- **`/api/media/[filename]`** — Serves uploaded and seeded image assets (`jpg`, `jpeg`, `png`, `webp`, `gif`) and Resume PDFs (`pdf`) from `StorageAdapter` with strict filename regex validation (`SAFE_MEDIA_FILENAME_REGEX`), `X-Content-Type-Options: nosniff`, and immutable caching headers. PDFs are served `inline; filename="resume.pdf"` by default (or `attachment; filename="resume.pdf"` with `?download=1`).

### Admin & Auth Routes
All `/admin/*` pages (except `/admin/login`) are guarded by `src/middleware.ts`, and all `/api/admin/*` endpoints verify the signed `portfolio_admin_session` HTTP-only cookie via `requireAdmin()`.

- **`/admin/login`** — Admin sign-in page (`POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`).
- **`/admin`** — Dashboard overview with project/category/focus-area counts, total views KPI, top-viewed project analytics bars, quick actions, and default-password reminder.
- **`/admin/profile`** — Edit site profile, Hero copy & CTAs, About bio & profile image/meta, Resume PDF upload & visibility toggle (`showResume`), Experience items, Skills, Focus Areas, Contact details & QR image, and section visibility toggles (`/api/admin/profile`, `/api/admin/experiences*`, `/api/admin/skills*`, `/api/admin/focus-areas*`).
- **`/admin/projects`** — Manage portfolio projects: list, drag-and-drop or button reorder, view counts, toggle published/featured state, or delete (`/api/admin/projects*`).
- **`/admin/projects/new`** — Create a new project.
- **`/admin/projects/[id]`** — Edit project details, Markdown case study content, cover image, video embed URL, and gallery images with drag-and-drop reordering (`/api/admin/projects/[id]/images*`).
- **`/admin/categories`** — Create, update, reorder, and delete project categories (`/api/admin/categories*`).
- **`/admin/settings`** — Manage site-wide SEO metadata (`siteName`, `metaDescription`, `ogImageUrl`) and update the admin password (`/api/admin/settings`, `/api/admin/settings/password`).
- **`/api/admin/upload`** — Authenticated image upload endpoint (`MAX_UPLOAD_BYTES = 10 MB`, magic-byte validation).
- **`/api/admin/upload/resume`** — Authenticated Resume PDF upload endpoint (`MAX_UPLOAD_BYTES = 10 MB`, `application/pdf` MIME + `%PDF-` magic-byte validation).

---

## Architecture & Folder Map

```text
prisma/
  schema.prisma            # SQLite Prisma schema (AdminUser, SiteProfile, ExperienceItem,
                           #   SkillItem, FocusArea, Category, Project, ProjectImage)
  seed.ts                  # Idempotent seeder + procedural PNG generator for sample media
src/
  middleware.ts            # Edge/request guard redirecting unauthenticated /admin/* requests
  app/
    page.tsx               # Public portfolio showcase
    works/[slug]/page.tsx  # Project case study page + Open Graph metadata
    admin/
      login/page.tsx       # Admin login screen
      (dashboard)/         # Authenticated dashboard pages (overview, profile, projects, categories, settings)
    api/
      auth/                # login, logout, me
      admin/               # Protected CMS CRUD, upload, reorder, and settings endpoints
      media/[filename]/    # Safe media streaming endpoint
  components/
    public/                # Hero, About, FocusAreas, Works, Contact, Markdown, Lightbox, Ornaments
    admin/                 # Sidebar, ProfileManager, ProjectsManager, ProjectEditorForm, CategoriesManager, SettingsManager, ImageUploadField, ConfirmDialog
  server/
    db/prisma.ts           # Singleton PrismaClient
    auth/                  # Password hashing (scrypt), HMAC-SHA256 session tokens, cookie helpers
    storage/               # StorageAdapter contract, LocalDiskStorage, image validation, orphan cleanup
    services/              # Domain services (profile, project, category, shared helpers)
    lib/                   # Typed errors, HTTP response helpers, JSON field parsers, slugify, cache revalidation
tests/                     # Vitest unit and service/storage/auth/route tests
```

---

## Testing, Typechecking, & Production Commands

| Purpose | Command |
| --- | --- |
| Run unit & integration tests (Vitest) | `npm.cmd test` |
| Type-check with TypeScript | `npm.cmd run typecheck` (or `npx.cmd tsc --noEmit`) |
| Build for production | `npm.cmd run build` |
| Start production server | `npm.cmd start` (or `npx.cmd next start -p 3000`) |
| Push schema changes | `npm.cmd run db:push` |
| Regenerate Prisma Client | `npm.cmd run db:generate` |

### Local HTTP Production Smoke-Test Note

In production mode (`NODE_ENV=production`), `src/server/auth/session.ts` marks the session cookie `Secure: true` by default so browsers only send it over HTTPS.

If you run a **local plain-HTTP** production smoke test (`http://localhost:...`) with `next start`, set `COOKIE_SECURE=false` **for that local test process only**:

```powershell
$env:COOKIE_SECURE = "false"
npx.cmd next start -p 3105
```

> **Warning:** **Never** set `COOKIE_SECURE=false` in a real production HTTPS deployment. Always serve real production traffic over HTTPS with secure cookies enabled.

---

## Future Cloud Migration Guide

This codebase is structured to run locally with zero external cloud dependencies while keeping database and file storage cleanly replaceable.

### 1. Database: SQLite → PostgreSQL or Turso (libSQL)

1. Update `datasource db` in `prisma/schema.prisma`:
   - **PostgreSQL (Neon, Supabase, RDS, etc.):** Change `provider = "sqlite"` to `provider = "postgresql"` and set `DATABASE_URL` to your Postgres connection string.
   - **Turso (libSQL):** Configure the Prisma libSQL driver adapter (`@prisma/adapter-libsql`) in `src/server/db/prisma.ts` and point `DATABASE_URL` to your `libsql://` URL with auth token.
2. Regenerate the client and apply migrations (`npx.cmd prisma generate` and `npx.cmd prisma migrate deploy` or `prisma db push`).
3. Verify `prisma/seed.ts` against the new database before deploying.

### 2. Media Storage: `LocalDiskStorage` → Cloudflare R2 / AWS S3 / Cloudinary

All media operations go through the `StorageAdapter` interface in `src/server/storage/types.ts`:

```ts
export type StorageAdapter = {
  save(buffer: Buffer, ext: AllowedMediaExt): Promise<StoredFile>;
  read(storageKey: string): Promise<Buffer | null>;
  delete(storageKey: string): Promise<void>;
};
```

To migrate uploads to object storage:

1. Implement a new adapter (e.g., `src/server/storage/s3-r2.ts` or `src/server/storage/cloudinary.ts`) satisfying `StorageAdapter`.
2. Return either a public CDN URL (e.g., `https://cdn.example.com/<storageKey>`) or keep `/api/media/<storageKey>` if you want the app route to proxy `storage.read(storageKey)`.
   - Note: `src/app/api/media/[filename]/route.ts` and `src/server/storage/cleanup.ts` rely on `SAFE_MEDIA_FILENAME_REGEX` (`/^[a-z0-9][a-z0-9-]*\.(jpg|jpeg|png|webp|gif|pdf)$/`). Keep generated `storageKey` values matching that format if proxying through `/api/media/[filename]`, or update `cleanup.ts` to match your adapter's URL/key format.
3. Export the new adapter as `storage` from `src/server/storage/local-disk.ts` (or a central `src/server/storage/index.ts` factory selected by env vars) so upload routes, media serving, and orphan cleanup swap seamlessly without touching UI or service logic.
