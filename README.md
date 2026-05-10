# Amitendu's Log

> A magazine-style editorial blog built with **Angular 21** and **Appwrite**, designed as a personal publishing platform with a full admin dashboard.

---

## ✨ Features

### Public Site
- **Hero Landing Page** — Dynamic hero section with configurable title, tagline, and an "Available for Work" badge.
- **Blog Index** — Paginated card grid with cover images, tags, excerpts, and read-time estimates.
- **Article Reader** — Full-width editorial layout with floating social share sidebar, author byline, and custom title typography via Google Fonts.
- **Syntax Highlighting** — Automatic code block highlighting (12+ languages) with one-click copy buttons, powered by highlight.js.
- **Math Rendering** — LaTeX formula support via KaTeX for technical articles.
- **About Page** — Author biography with social media links (GitHub, LinkedIn, Twitter, Instagram, YouTube, Peerlist).
- **SEO** — Dynamic document titles via a custom `TitleStrategy`, semantic HTML, and meta tags.

### Admin Dashboard
- **Post Management** — Create, edit, and delete posts with a Quill WYSIWYG editor supporting rich text, code blocks, formulas, images, and video embeds.
- **Site Configuration** — Edit hero section, about text, author tagline, contact info, and the "Available for Work" badge — all from the browser.
- **Avatar Cropper** — Interactive circular crop tool with drag, zoom, and touch support for profile pictures.
- **Image Compression** — Automatic client-side image optimisation (target ≤ 50 KB) before upload.
- **Security Settings** — MFA toggle, TOTP authenticator app setup with QR code, and password management.
- **Profile Management** — Update display name, email, and phone number.
- **Analytics** — Per-post view counts via the Abacus counting API.
- **Responsive Design** — Card-based post list on mobile, table view on desktop.

### Authentication
- **Email/Password Login** — Hidden admin portal at an obscure URL, excluded from search indexing.
- **Multi-Factor Authentication** — TOTP (authenticator app) and email-based MFA challenges.
- **Route Guards** — Protected dashboard routes with session-aware guards.

---

## 🏗️ Architecture

```
src/app/
├── core/                          # Singleton services, guards, models
│   ├── guards/
│   │   └── auth.guard.ts          # Route protection
│   ├── models/
│   │   ├── blog-post.interface.ts # Post view-model & payloads
│   │   ├── environment.interface.ts
│   │   ├── image-compression.interface.ts
│   │   ├── site-config.interface.ts
│   │   ├── storage.interface.ts
│   │   └── index.ts               # Barrel export
│   └── services/
│       ├── appwrite.service.ts    # Appwrite SDK gateway
│       ├── auth.service.ts        # Authentication & MFA
│       ├── blog-facade.service.ts # High-level blog operations (facade)
│       ├── post-repository.service.ts  # Raw DB CRUD
│       ├── post-mapper.service.ts      # Document → view-model mapping
│       ├── storage.service.ts          # File upload/delete
│       ├── image-compression.service.ts # Client-side image processing
│       ├── site-config.service.ts      # Site configuration CRUD
│       ├── view-counter.ts             # Abacus view counting API
│       └── custom-title-strategy.service.ts # Page title formatting
├── shared/                        # Reusable UI components
│   └── components/
│       ├── button/                # Variant/size button system
│       ├── form-field/            # CVA-compatible form input
│       ├── header/                # Global nav with mobile menu
│       ├── footer/                # Site footer
│       ├── image-cropper/         # Circular avatar crop modal
│       └── page/                  # Editorial article layout
├── pages/                         # Route-level page components
│   ├── home/                      # Landing page with recent posts
│   ├── blog/                      # Paginated blog index
│   ├── blog-post/                 # Individual article reader
│   ├── about/                     # Author bio & social links
│   ├── login/                     # Admin login with MFA
│   ├── dashboard/                 # Admin hub (4 tabs)
│   ├── post-editor/               # Quill WYSIWYG editor
│   └── not-found/                 # 404 page
├── app.ts                         # Root component
├── app.config.ts                  # Providers & DI setup
└── app.routes.ts                  # Route table
```

### Design Principles

| Principle | Implementation |
|-----------|---------------|
| **Layered Architecture** | `Component → Facade → Repository/Service → Appwrite SDK` |
| **Single Responsibility** | Each service handles exactly one concern (mapping, storage, compression, etc.) |
| **Reactive State** | Angular Signals for all UI state; no manual change detection |
| **Type Safety** | Strict TypeScript interfaces for all data contracts (`IBlogPost`, `ISiteConfig`, etc.) |
| **Caching** | In-memory post cache in `BlogFacade` with explicit invalidation on mutations |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Angular 21 (standalone components, signals) |
| **Styling** | Tailwind CSS 4 with Typography plugin |
| **Backend** | Appwrite Cloud (Auth, Databases, Storage) |
| **Rich Text Editor** | Quill 2 via ngx-quill |
| **Code Highlighting** | highlight.js (tree-shaken, 12 languages) |
| **Math Rendering** | KaTeX |
| **Icons** | ng-icons (Bootstrap Icons, Heroicons, Simple Icons) |
| **QR Codes** | qrcode (browser-native) |
| **View Analytics** | Abacus Counting API |
| **Build Tool** | Angular CLI / esbuild |
| **Testing** | Vitest |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 20
- **npm** ≥ 10
- An **Appwrite** project (Cloud or self-hosted)

### Installation

```bash
git clone https://github.com/ShadowAmitendu/blog-abd.git
cd blog-abd
npm install
```

### Environment Setup

Edit `src/environments/environment.ts` with your Appwrite credentials:

```typescript
export const environment: IEnvironment = {
  appwriteEndpoint: 'https://your-appwrite-endpoint/v1',
  appwriteProjectId: 'your-project-id',
  siteName: "Your Site Name",
  databaseId: 'your-database-id',
  postsCollectionId: 'your-collection-id',
  bucketId: 'your-bucket-id',
  userId: 'your-user-id',
  // ...
};
```

### Appwrite Setup

Create the following resources in your Appwrite project:

1. **Database** with the ID from your environment config
2. **Collection** `blog_db` with these attributes:
   - `slug` (string, required, unique)
   - `title` (string, required)
   - `date` (datetime, required)
   - `tag` (string, required)
   - `tagClass` (string, required)
   - `excerpt` (string, required)
   - `body` (string array, required)
   - `authorName` (string)
   - `coverImage` (string / URL)
   - `titleFont` (string)
   - `readTime` (string)
3. **Collection** `site_config` with a document `global_config` containing:
   - `heroTitle`, `heroSubtitle`, `aboutText` (strings)
   - `availableForWork` (boolean)
   - `authorAvatarUrl`, `authorTagline`, `contactEmail`, `contactNote` (strings)
4. **Storage Bucket** for image uploads

### Development Server

```bash
ng serve
```

Navigate to `http://localhost:4200/`. The app hot-reloads on file changes.

### Production Build

```bash
ng build
```

Build artifacts are output to `dist/amitendus-log/`.

---

## 📁 Key Files

| File | Purpose |
|------|---------|
| `app.routes.ts` | All route definitions with guards |
| `core/services/auth.service.ts` | Full auth lifecycle (login, MFA, session management) |
| `core/services/blog-facade.service.ts` | Central API for all blog operations |
| `core/models/index.ts` | Barrel export for all interfaces |
| `shared/components/page/page.ts` | Article layout with syntax highlighting & KaTeX |
| `pages/dashboard/dashboard.ts` | Admin dashboard (4-tab hub) |
| `pages/post-editor/post-editor.ts` | Quill WYSIWYG editor |

---

## 🔒 Security Notes

- **Passwords** are sent as plaintext to Appwrite's SDK, which handles hashing server-side over HTTPS. No client-side hashing.
- **Admin login URL** is intentionally obscure (`/gatekeeper-access-798x`) and tagged `noindex, nofollow`.
- **MFA** supports both TOTP (authenticator apps) and email-based verification.
- **Route guards** use `waitForSession()` to avoid race conditions during session checks.

---

## 📄 License

This project is private. All rights reserved.

---

<p align="center">
  <sub>Built with ☕ by <a href="https://github.com/ShadowAmitendu">Amitendu</a></sub>
</p>
