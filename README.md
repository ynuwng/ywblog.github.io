<div align="center">

<a href="https://ynuwng.com/"><img src="public/favicon.svg" width="72" alt="Yuan Wang’s Blog"></a>

# Yuan Wang’s Blog

**静水流深，和光同尘。**

Personal notes on AI, quantitative research, and signal processing.

[![Blog](https://img.shields.io/badge/blog-ynuwng.com-4AF626?style=flat-square)](https://ynuwng.com/)
[![RSS](https://img.shields.io/badge/RSS-feed-FFA500?style=flat-square&logo=rss&logoColor=white)](https://ynuwng.com/rss.xml)
[![Deploy](https://img.shields.io/github/actions/workflow/status/ynuwng/ywblog.github.io/deploy.yml?branch=main&style=flat-square&label=deploy)](https://github.com/ynuwng/ywblog.github.io/actions/workflows/deploy.yml)
[![License](https://img.shields.io/github/license/ynuwng/ywblog.github.io?style=flat-square)](LICENSE)

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)

</div>

## Local development

Use Node.js 20, matching the deployment workflow.

```bash
npm ci
npm run dev
```

The development server starts at `http://localhost:3000`. To generate the production site:

```bash
npm run build
```

Output goes to `dist/`, which is not committed; GitHub Actions builds it on deploy. Only `dist/rss.xml` is tracked, as the feed fallback. Run `npm run test:security` for focused security regression tests. No linter is configured.

## Writing

Open `/admin` during local development to create, edit, delete, or import articles. The admin panel is excluded from production builds. Saving changes requires the backend admin key, held only in memory until the page reloads.

Articles support Markdown, math, syntax-highlighted code, figures, and footnotes. Import `.md` files with the simple frontmatter format shown in `posts/`.

Adding a file to `posts/` does not publish it automatically. Put local article images in `public/figures/` and reference them with `/figures/filename.svg`.

## Maintenance

The frontend uses React, TypeScript, and Vite. Articles are stored in a Supabase Postgres `posts` table and served through an Edge Function. Failed list requests retain cached content or local fallback posts; a successful empty response clears the list.

Useful places to start:

- `src/hooks/useRouter.ts` — browser navigation.
- `src/components/Article.tsx` — Markdown rendering and article navigation.
- `src/index.css` — typography, layout, and light/dark theme colors.
- `src/lib/blogApi.ts` — article API requests.
- `supabase/functions/make-server-860c354e/index.ts` — deployable backend entry point.
- `scripts/rss.mjs` — feed generation and canonical site URL.

Article links use permanent post IDs. Existing published title links have retained aliases in `src/lib/articleSlugs.ts`.

Backend writes require the server secret `BLOG_ADMIN_KEY` (or the legacy `ADMIN_KEY`). Keep admin credentials out of frontend configuration. Do not hand-edit the generated `src/utils/supabase/info.tsx` file.

Use a randomly generated admin key of at least 32 characters. Set `BLOG_ADMIN_ORIGINS` as a comma-separated list of permitted browser origins; it defaults to `http://localhost:3000,http://127.0.0.1:3000`. Set both values as Supabase Edge Function secrets, never as `VITE_` variables. The public anon key is expected in the browser and is not an admin credential.

See [the security audit](security/AUDIT.md) for findings and deployment steps. Review `security/harden-database.sql` before applying it to an existing database: direct browser database writes are removed; writes continue through the authenticated Edge Function. Backend changes and SQL hardening are not deployed by the GitHub Pages workflow.

## Deployment

GitHub Actions builds and deploys to GitHub Pages on pushes to `main`, manual runs, and an hourly schedule. Backend changes require a separate Supabase Edge Function deployment.

Article changes are read from the API and may take time to appear because of caching. RSS is generated at build time, so feed updates follow the next successful deployment. If the article API is unavailable during a build, the previous `dist/rss.xml` is reused when available; otherwise the build omits the feed and logs a warning.

## License

Site code: [MIT](LICENSE). Articles are presented under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
