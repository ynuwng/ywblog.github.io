<div align="center">

<a href="https://ynuwng.com/"><img src="public/favicon.svg" width="72" alt="Yuan Wang’s Blog"></a>

# Yuan Wang’s Blog

**静水流深，和光同尘。**

Personal notes on AI, quantitative research, and signal processing.

[![Blog](https://img.shields.io/badge/%F0%9F%8F%A0%20Yuan%20Wang%E2%80%99s%20Blog-Read%20Now!-76B900)](https://ynuwng.com/)

[![GitHub](https://img.shields.io/badge/GitHub-ynuwng-7289DA?logo=github&logoColor=white)](https://github.com/ynuwng)
[![X](https://img.shields.io/badge/X-%40ynuwng-7289DA?logo=x&logoColor=white)](https://x.com/ynuwng)
[![RSS](https://img.shields.io/badge/%F0%9F%93%A1%20RSS-Subscribe!-76B900)](https://ynuwng.com/rss.xml)

[![License](https://img.shields.io/github/license/ynuwng/ywblog.github.io?label=License&color=E3C84D)](LICENSE)
[![Deploy](https://img.shields.io/github/actions/workflow/status/ynuwng/ywblog.github.io/deploy.yml?branch=main&label=Deploy)](https://github.com/ynuwng/ywblog.github.io/actions/workflows/deploy.yml)

</div>

## Features

- **Terminal pages.** Writing, tag pages, About and the 404 are terminal sessions that type themselves over a WebGL mesh-gradient background. The background adapts its resolution to the GPU, pauses in hidden tabs and falls back to a still frame or a CSS gradient.
- **Typora-style articles.** Markdown with GFM tables, KaTeX math, syntax-highlighted code blocks, figures with captions, and footnotes rendered as margin notes. Math and highlighting load only for articles that use them.
- **Light and dark themes.** Articles follow the reader's stored theme; terminal pages are always dark.
- **RSS** generated at build time.
- **Fast by default.** Lazy-loaded routes, split vendor chunks, and pre-compressed `.gz` / `.br` assets.

## Stack

<div align="center">

| Layer | Tools |
|:---|:---|
| Frontend | React 18, TypeScript, Vite 6, react-markdown, KaTeX |
| Backend | Supabase Edge Function (Deno + Hono) over a Postgres `posts` table |
| Hosting | GitHub Pages, built and deployed by GitHub Actions |
| Tests | Vitest + jsdom, Node test runner for backend security checks |

</div>

## Project structure

```sh
.
├── src/
│   ├── components/        # Pages and UI: Terminal, Writing, Article, About, …
│   ├── hooks/             # Routing (History API, no React Router) and data fetching
│   ├── lib/               # API client, typing timeline, sidenotes, slugs
│   ├── styles/            # base → chrome → article → terminal
│   └── data/              # Fallback posts shown when the API is unavailable
├── supabase/
│   ├── functions/         # Edge Function: the blog's REST API
│   └── migrations/        # Database migrations
├── scripts/               # RSS, dependency audit, security tests, bundle report
├── security/              # Security audit and database hardening SQL
├── posts/                 # Example Markdown articles with frontmatter
├── public/                # Favicon, Nerd Font subset, figures
├── .github/workflows/     # Build and deploy to GitHub Pages
├── migration.sql          # Creates the posts table for a new database
└── vite.config.ts         # Build, chunking, compression, RSS plugin
```

## Local development

Use Node.js 20, matching the deployment workflow.

```bash
npm ci                   # install dependencies
npm run dev              # dev server at http://localhost:3000

npm run build            # production build to dist/
npm run typecheck        # tsc --noEmit
npm test                 # unit tests (Vitest + jsdom)
npm run test:security    # security regression tests for the backend
npm run bundle:report    # bundle size report
```

`dist/` is not committed; GitHub Actions builds it on deploy. Only `dist/rss.xml` is tracked, as the feed fallback. No linter is configured.

## Writing

Open `/admin` during local development to create, edit, delete or import articles. The admin panel is excluded from production builds. Saving requires the backend admin key, held only in memory until the page reloads.

Import `.md` files with the frontmatter format shown in `posts/`:

```yaml
---
title: Article title
date: 2026-06-07
author: Yuan Wang
category: Quant
tags: options, vol, quant
readTime: 14 min read
excerpt: One-paragraph summary shown in the listing.
---
```

Adding a file to `posts/` does not publish it. Put article images in `public/figures/` and reference them as `/figures/filename.svg`; the alt text becomes the caption.

## Backend

Articles live in a Supabase Postgres `posts` table and are served by the Edge Function in `supabase/functions/`. Browsers can only read; every write goes through the function and needs an admin key.

Set these as **Supabase Edge Function secrets**, never as `VITE_` variables (see `.env.example`):

<div align="center">

| Secret | Purpose |
|:---|:---|
| `BLOG_ADMIN_KEY` | Admin key for writes, randomly generated, at least 32 characters |
| `BLOG_ADMIN_ORIGINS` | Comma-separated browser origins allowed to write; defaults to `http://localhost:3000,http://127.0.0.1:3000` |

</div>

The public anon key in `src/utils/supabase/info.tsx` is meant for the browser and is not an admin credential. That file is generated; don't edit it by hand.

For a new database, run `migration.sql`, which creates the table with row-level security and read-only browser access. Review `security/harden-database.sql` before applying it to an existing one.

Article links use permanent post IDs; earlier title-based URLs keep working through aliases in `src/lib/articleSlugs.ts`.

## Deployment

GitHub Actions deploys to GitHub Pages on pushes to `main`, manual runs and an hourly schedule. Each run audits dependencies, runs the security tests, type-checks and runs the unit tests before building.

The Edge Function and database changes are **not** deployed by this workflow; deploy them to Supabase separately.

Articles are read from the API at runtime, so edits appear without a rebuild (subject to caching). The RSS feed is generated at build time and updates with the next deployment. If the API is unavailable during a build, the previous `dist/rss.xml` is reused.

## License

Site code: [MIT](LICENSE). Articles: [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
