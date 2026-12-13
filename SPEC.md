# Blog Web Spec (Next.js + MDX)

## Objective
Build a separate blog site (Next.js) for the milo.web.id ecosystem. Static MDX content, category filter, clean SEO. No CMS.

## In Scope
- Next.js App Router + TypeScript + Tailwind
- MDX blog posts from local files
- Blog index with category filter
- Post detail pages
- Basic SEO metadata
- Responsive layout matching landing-page aesthetic (simple, not 3D-heavy)

## Out of Scope
- CMS/admin UI
- Comments
- Search (beyond category filter)
- Auth
- Analytics integration
- i18n
- Contentlayer
- `@next/mdx` file-routing for posts

---

## Inputs (Authoring Contract)

### Content location
`content/blog/*.mdx`

### Frontmatter schema (required)
```yaml
---
title: "My First Post"
date: "2026-12-12"          # ISO date string, YYYY-MM-DD
categories: ["tech", "life"] # string[], min 1
summary: "Short preview text" # string, 1-2 lines
draft: false                 # optional, default false
---
```

### Content body
- Markdown/MDX body after frontmatter
- Images referenced as static public paths:
  ```md
  ![alt text](/images/blog/my-image.png)
  ```
- Image files live in: `public/images/blog/`

### Example post
`content/blog/hello-world.mdx`
```mdx
---
title: "Hello World"
date: "2026-12-12"
categories: ["personal"]
summary: "First post on the new blog."
draft: false
---

# Hello

This is my first post.
```

---

## Outputs (Runtime/Build Behavior)

### Routes
- `/` → blog index (post list + category filter)
- `/blog/[slug]` → post detail page
- `/rss.xml` optional (not required for MVP)

### Index page (`/`)
- Lists non-draft posts, sorted by `date` desc
- Shows per post: title, date, summary, categories, link to detail
- Shows category filter controls derived from all non-draft posts
- Filter behavior:
  - `/` = all posts
  - `/?category=tech` = only posts containing `tech`
  - Unknown category = empty state message (not crash)
- Filter UI: links/buttons; URL query is source of truth (`searchParams.category`)
- Keep post list server-rendered; client component only if needed for interaction (prefer no client JS)

### Post page (`/blog/[slug]`)
- Renders frontmatter title/date/categories + MDX body
- Static generation via `generateStaticParams()`
- Unknown slug → `notFound()`
- Draft posts not generated/listed

### Metadata
- Root layout: site title/description
- Post page: `generateMetadata()` uses title + summary
- OG basics: title, description, type/article

---

## Tech Constraints

- Next.js (latest stable), App Router
- TypeScript strict
- Tailwind CSS
- Package manager: npm (or match repo default if scaffolded differently)
- Deps allowed for MVP:
  - `gray-matter`
  - `next-mdx-remote`
- No other content frameworks

---

## File Structure

```text
blog/
├── content/
│   └── blog/
│       └── hello-world.mdx
├── public/
│   └── images/
│       └── blog/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx              # blog index
│   │   ├── globals.css
│   │   └── blog/
│   │       └── [slug]/
│   │           └── page.tsx      # post detail
│   ├── components/
│   │   ├── post-card.tsx
│   │   └── category-filter.tsx   # optional; can inline if simple
│   └── lib/
│       └── blog.ts               # content loader/parsing
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.ts
```

(If scaffold uses `app/` without `src/`, keep consistent; prefer `src/`.)

---

## Data Layer Contract (`src/lib/blog.ts`)

```ts
export type PostMeta = {
  slug: string;
  title: string;
  date: string;        // YYYY-MM-DD
  categories: string[];
  summary: string;
  draft?: boolean;
};

export function getAllPosts(): PostMeta[]; // excludes drafts, sorted desc by date
export function getAllCategories(): string[]; // unique, sorted asc
export function getPostBySlug(slug: string): { meta: PostMeta; content: string } | null;
```

Rules:
- Read from `process.cwd()/content/blog`
- Only `.mdx` files
- Slug = filename without `.mdx`
- Parse with `gray-matter`
- Validate required fields minimally; throw clear error on invalid frontmatter (include filename)
- Never expose draft posts

---

## Rendering Contract

### Post detail
Use `next-mdx-remote/rsc`:

```tsx
import { MDXRemote } from "next-mdx-remote/rsc";
```

- Render MDX body from `getPostBySlug()`
- Map basic elements for styling (h1/h2/p/a/ul/ol/code/pre/img/blockquote)
- Images: default `<img>` works for MVP. Optional enhancement: MDX `img` component mapped to `next/image` for local images.

### Styling
- Match landing-page aesthetic:
  - light background `#F7F7F7`, dark text `#2C2C2C`
  - clean, minimal, lots of whitespace
  - font feel: geometric/sans (use `next/font`; pick close, readable)
- No parallax/3D/heavy animation
- Mobile responsive
- Readable prose width (`max-w-3xl` ish)

---

## UX Details

- Index header: blog title + short subtitle
- Category filter: “All” + each category; active state visible
- Post card clickable whole area
- Date formatted human-readable (e.g. `Dec 12, 2026`) but keep ISO in data
- Empty state: “No posts in this category yet.”
- 404 for missing post

---

## Commands / Verification

```bash
npm install
npm run dev
npm run build
npm run lint
```

Build must pass with at least 1 sample post.

---

## Acceptance Criteria (Definition of Done)

1. `npm run build` succeeds.
2. `npm run lint` succeeds (or no lint errors).
3. `/` shows sample post(s), sorted newest first.
4. Clicking category filters list via `?category=...`.
5. `/blog/hello-world` renders MDX content.
6. Unknown slug returns 404.
7. Draft post (`draft: true`) hidden from index and not statically generated.
8. Adding a new `.mdx` file with valid frontmatter makes it appear after rebuild/dev refresh.
9. Markdown image `![alt](/images/blog/x.png)` renders when file exists in `public/images/blog/`.
10. No unused CMS/contentlayer/complex abstractions.

## Handoff Note to Agent
Implement MVP only. Prefer boring, explicit code. No extra features beyond spec unless required for build correctness. Put any assumption in a short `README.md`.
