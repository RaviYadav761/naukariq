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

## Clips feed (`/clips/`)

A private page for the site owner: every day's viral clips with a direct mp4 download. It is
`noindex` (page metadata, `X-Robots-Tag` in `vercel.json`, `Disallow: /clips/` in robots.txt),
kept out of the sitemap, and never linked from the site navigation. The owner keeps the URL.

- `data/clips.json` - the feed. One row per clip: `id, date (IST), title, source, source_url,
  duration, video, thumb, size_mb, added, asset_id`.
- `data/clips-sources.json` - the watched feeds (YouTube channel RSS, newest N per source).
- `data/clips-queue.json` - clips dropped in by URL (X, Instagram, TikTok, Facebook, YouTube).
  The next run downloads them first and empties the queue.
- `scripts/clips-sync.mjs` - fetches the feeds, downloads each new clip (yt-dlp, then the
  savedock.pro API), compresses to a small mp4, uploads it as an asset on the `clips` GitHub
  release, appends the row, and deletes anything older than 7 days (asset + thumbnail + row).
  A run that downloads nothing exits 0, so the page keeps its current clips.
- `scripts/clips-publish.workflow.yml` - the cron job (21:00 and 08:30 IST) plus manual dispatch.
  It commits `data/clips.json` and `public/clips/thumbs/`, which is what triggers the Vercel rebuild.
  It is kept out of `.github/workflows/` because the fine-grained token used to push here does not
  carry the **Workflows** permission; copy it to `.github/workflows/clips-publish.yml` once a token
  with Workflows: Read and write is available. Until then the feed is refreshed by a daily run that
  executes `scripts/clips-sync.mjs` and commits the result.

Video files are release assets, not repo files, so the repo and the deployment stay small. The one
exception is the first seed clip under `public/clips/videos/`, committed by hand so the page was not
empty on day one; everything after it is a release asset.
