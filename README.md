# Ansyar's Portfolio

> A portfolio website + custom CMS built with TanStack Start, Convex, and an Ubuntu Terminal-inspired design.

**Domain:** [ansyar.dev](https://ansyar.dev)  
**Status:** ✅ Released (v1.0)

---

## ✨ Features

- **Ubuntu Terminal Aesthetic** — Unique, techy design with monospace typography
- **Custom CMS** — Full content management without third-party headless CMS
- **Auto-Generated Resume** — PDF resume dynamically generated from CMS data
- **Real-time Updates** — Convex reactive queries for instant content sync
- **SEO Optimized** — SSR, sitemap, JSON-LD, Open Graph tags
- **Responsive Design** — Mobile-first with dark/light theme support

---

## Tech Stack

| Category | Technology |
|----------|------------|
| **Framework** | TanStack Start (React 19, SSR) |
| **Database** | Convex (self-hosted) |
| **Auth** | Convex Auth (Password provider) |
| **Styling** | Vanilla CSS + CSS Variables |
| **PDF Generation** | @react-pdf/renderer |
| **Rich Text** | Tiptap Editor |
| **Storage** | Convex File Storage (R2 backend) |
| **Deployment** | Docker + Coolify |
| **CI/CD** | GitHub Actions |

---

## Getting Started

### Prerequisites

- Node.js 24
- pnpm 12.4.1 (pinned via `packageManager`; `corepack enable` will honour it)
- Convex backend (self-hosted or cloud)

### Installation

```bash
# Clone the repository
git clone https://github.com/mansyar/portofolio-v2.git
cd portofolio-v2

# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env.local
# Edit .env.local with your Convex URL and credentials

# Deploy Convex schema
npx convex dev --once

# Start development server
pnpm dev
```

The app will be running at [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```
src/
├── components/
│   ├── ui/              # Base primitives (Button, Input, Card, etc.)
│   ├── layout/          # Footer, AdminHeader, AdminSidebar
│   ├── features/        # Domain components (home/, blog/, projects/, etc.)
│   └── editor/          # RichTextEditor
├── routes/
│   ├── index.tsx        # Home page
│   ├── about.tsx        # About page (+ Resume download)
│   ├── resume.tsx       # Public resume page (+ PDF download)
│   ├── skills.tsx       # Skills page
│   ├── projects.*.tsx   # Projects list & detail
│   ├── blog.*.tsx       # Blog list & detail
│   ├── uses.tsx         # Uses page
│   ├── contact.tsx      # Contact page
│   ├── sitemap[.]xml.ts # Dynamic sitemap
│   ├── admin.tsx        # Admin layout (protected)
│   └── admin/           # CMS pages (dashboard, projects, blog, etc.)
├── hooks/               # Custom hooks (use-auth, use-toast-mutation)
├── styles/              # CSS (variables, globals, admin, toast)
└── lib/                 # Utilities and Convex client

convex/
├── schema.ts            # Database schema (15 tables)
├── skills.ts            # Skills queries/mutations
├── projects.ts          # Projects queries/mutations
├── blog.ts              # Blog queries/mutations
├── resume.ts            # Resume queries/mutations
├── contact.ts           # Contact form handling (with rate limiting)
├── newsletter.ts        # Newsletter subscribe (rate limited) + welcome email
├── media.ts             # Media file management
└── lib/auth.ts          # requireAdmin authorization helper
```

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start development server on port 3000 |
| `pnpm build` | Build for production |
| `pnpm preview` | Preview production build |
| `pnpm type-check` | Run TypeScript type checking (`tsc --noEmit`) |
| `pnpm lint` | Lint and format-check with Biome |
| `pnpm format` | Format the codebase with Biome |
| `pnpm test` | Run Vitest tests |
| `pnpm test:coverage` | Run tests with a coverage report |
| `pnpm test:e2e` | Run Playwright browser smoke tests (builds + previews the app; Chromium only; defaults `VITE_CONVEX_URL` to a dummy unreachable URL when unset — public pages degrade gracefully without a backend; an explicit environment value still wins) |

### Quality Check (before commit)

```bash
pnpm type-check && pnpm lint && pnpm format:check && pnpm test && pnpm build
```

---

## Design System

The UI follows an **Ubuntu Terminal** aesthetic:

- **Colors:** Ubuntu Orange (#E95420), Aubergine (#2C001E), Terminal Green (#4E9A06)
- **Typography:** Ubuntu Mono throughout
- **Components:** Terminal-style cards with traffic light dots, `>` prompt inputs, `$` button prefixes
- **Dark mode:** Default theme with light mode support
- **Animations:** Typing effect, cursor blink, smooth transitions

---

## Environment Variables

See `.env.example` for all required variables:

```env
# Convex
VITE_CONVEX_URL=https://your-convex-url
CONVEX_SELF_HOSTED_URL=https://your-convex-url
CONVEX_SELF_HOSTED_ADMIN_KEY=your-admin-key

# Auth
ADMIN_EMAIL=your-email@example.com
JWT_PRIVATE_KEY=your-jwt-private-key
JWKS=your-jwks-json

# App
VITE_APP_URL=https://ansyar.dev
```

---

## Docker

Build and run with Docker:

```bash
# Build image
docker build -f docker/Dockerfile -t portfolio .

# Run container
docker run -p 3000:3000 portfolio
```

Or use Docker Compose:

```bash
docker-compose -f docker/docker-compose.yml up
```

---

## CMS Features

The admin panel (`/admin`) includes:

| Feature | Description |
|---------|-------------|
| **Dashboard** | Quick stats, recent messages, system status |
| **Projects** | CRUD, reorder, featured toggle, rich descriptions |
| **Blog** | Draft/publish workflow, categories, tags, reading time |
| **Skills** | Category management, proficiency sliders, icon picker |
| **Uses** | Hardware/software/tools showcase |
| **Resume** | Profile, work experience, education, certifications |
| **Media** | Upload, preview, delete files (Convex Storage) |
| **Messages** | Contact form submissions, read/unread status |

---

## Content API

A token-authenticated HTTP surface for agent authoring: an assistant can draft, edit,
publish, and unpublish blog posts without a browser session or a repo checkout. Bodies
are authored in markdown and stored as sanitized HTML; new posts are drafts unless
`publish` is true.

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/content/blog` | Create a post (`title`, `bodyMarkdown`, optional `slug`, `excerpt`, `coverImageUrl`, `categorySlug`, `tags`, `publish`) |
| `PATCH` | `/content/blog/:slug` | Change only the fields sent (`title`, `excerpt`, `bodyMarkdown`, `coverImageUrl`, `categorySlug`, `tags`) |
| `POST` | `/content/blog/:slug/publish` | Publish; idempotent |
| `POST` | `/content/blog/:slug/unpublish` | Return to draft; idempotent |
| `GET` | `/content/blog/:slug` | Read one post, drafts included |
| `GET` | `/content/blog?status=&limit=` | List posts, newest first |

Tag slugs are created when they do not exist; an unknown category slug is a `400`. An
explicit `slug` must be lowercase letters, digits, dots, hyphens, or underscores and start
with a letter or digit — anything else is a `400`, because a slug that cannot route is a
post nobody can read. There is no delete route — deletion stays a human action in
`/admin`.

### Setup

```bash
# 1. Generate a token and keep it in .env.local (gitignored)
openssl rand -hex 32

# 2. Set the digest on the Convex deployment, never the token itself
printf '%s' "$CONTENT_API_TOKEN" | openssl dgst -sha256 -r | cut -d' ' -f1
# → CONTENT_API_TOKEN_SHA256=<digest>, then redeploy the functions
```

Without a configured digest every content route answers `401`. Writes are capped at 60
per hour per token and recorded in the activity log as `agent@content-api`.

### Usage

```bash
# The deployment origin, i.e. VITE_CONVEX_URL. HTTP routes sit at its root:
# https://api.ansyar.dev/contact, never .../http/contact.
BASE=https://api.ansyar.dev

curl -X POST "$BASE/content/blog" \
  -H "Authorization: Bearer $CONTENT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Deploying with Convex","bodyMarkdown":"## Steps\n\nRun **deploy**.","tags":["convex"]}'

curl -X POST "$BASE/content/blog/deploying-with-convex/publish" \
  -H "Authorization: Bearer $CONTENT_API_TOKEN"
```

## Documentation

- [PRD.md](./docs/PRD.md) — Product Requirements Document
- [PROGRESS.md](./docs/PROGRESS.md) — Development progress tracking
- [content-api.md](./docs/content-api.md) — Agent guide for posting blog content through the Content API

---

## License

MIT © Muhammad Ansyar Rafi Putra
