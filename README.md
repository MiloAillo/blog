# Milo's Notes

Personal blog built with Next.js, MDX, and Tailwind CSS. Self-hosted in Docker.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- MDX content with frontmatter
- Tiptap WYSIWYG editor for writing posts
- Docker containerized

## Admin panel

Password-protected admin area for drafting, editing, and publishing posts from any device. Drafts never appear on the public site.

## Content

Posts live as MDX files with frontmatter:

```mdx
---
title: "Post title"
date: "2026-12-13"
categories: [tech]
summary: "Short summary."
draft: false
---
```

## Getting started

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Docker

```bash
docker compose build
docker compose up -d
```

Create a `.env` file with the required secrets before running — never commit it.

## License

Private.
