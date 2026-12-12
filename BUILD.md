# NaukriQ: Next.js build and deploy

The site is a Next.js 15 App Router project (TypeScript + Tailwind CSS v4) exported to plain static HTML.
Every page is prerendered at build time, so the site is fast and works without JavaScript for reading.
There is no server and no database.

## Build

```bash
npm install
npm run build      # next build, then scripts/postbuild.mjs
```

Output goes to `out/`:

- one real HTML file per URL (622 pages), same URLs as before, trailing slashes kept
- `sitemap.xml`, `robots.txt`, `ads.txt`, `feed.xml` (written by `scripts/postbuild.mjs`)
- `vercel.json` copied in, so a zip deploy carries the 301 redirects and the /admin noindex header
- `out/admin/index.html` - the dashboard (static, `noindex`, not in the sitemap)

## Data

- `data/data.json` - the launch rows, refreshed by the daily pipeline (a repo that keeps them under `site/` also works)
- `data/apis.json` - the free API directory
- `site/manual.json` - entries posted from the admin dashboard. Read at build time from `site/manual.json`,
  falling back to `content/manual.json` or `data/manual.json`. Editor entries carry no platform score and are
  labelled "listed by the editors, no platform score".

## Deploy (Vercel)

`vercel.json` sets `buildCommand: npm run build` and `outputDirectory: out`. A push to the repo builds and publishes.

## Admin dashboard: `/admin/`

Static page, no backend, no environment variables, no password.

1. The owner makes a **fine-grained GitHub token**: one repository (`RaviYadav761/naukariq`), permission
   **Contents: Read and write**. Nothing else.
2. They open `/admin/`, paste the token once. It is kept in that browser's `localStorage` and sent only to GitHub.
3. Publish / Edit / Delete commit `site/manual.json` through the GitHub Contents API. The commit triggers the
   Vercel rebuild, and the new launch appears at `/site/<slug>/` plus the directory, category, month, week and
   latest pages and the sitemap.

The GitHub layer lives in `public/admin/github.js` and is covered by `node scripts/test-admin.mjs`
(runs against a mock Contents API: add, edit, dedupe by URL, sha-conflict retry, delete, bad token, broken JSON).

Retired: the old password/session admin (`api/admin/*.js`, scrypt hash, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`,
`GH_TOKEN`). None of that is needed any more.

## Legacy generator

`legacy/gen_static.py` is the previous Python generator, kept for reference only. `npm run build` is the build.
