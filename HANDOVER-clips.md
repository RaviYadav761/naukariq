# Handover: the /clips/ feed (naukriq.me)

Read this before touching the clips feed. Everything below was verified on 15 Dec 2026.

## What the page is

`https://naukriq.me/clips/` - a private page for the site owner: each day's viral clips, one card
per clip with thumbnail, duration, size, source link and a direct mp4 download. It is `noindex`
in three places (page metadata, `X-Robots-Tag` in `vercel.json`, `Disallow: /clips/` in
`scripts/postbuild.mjs`), kept out of the sitemap by the same postbuild script, and never linked
from the site navigation. The owner keeps the URL.

- Route: `app/clips/page.tsx` (static, server component, reads the JSON at build time).
- Helpers: `lib/clips.ts` (`loadClips`, `groupByDay`, `dayLabel`, `mmss`, `istToday`).
- Data: `data/clips.json`, `data/clips-sources.json`, `data/clips-queue.json`.

## The daily job

```bash
git clone https://github.com/RaviYadav761/naukariq.git && cd naukariq
export GITHUB_TOKEN="$(cat "$VAULT_TOKEN_FILE")"     # see "Token" below
node scripts/clips-sync.mjs                          # the whole job
```

`scripts/clips-sync.mjs` does, in order:

1. Reads `data/clips-sources.json` (`{name, feed, per_run}` per YouTube channel RSS feed) and
   `data/clips-queue.json` (`{url, title?, source?, published?}` - URLs dropped in by hand, taken first).
2. Keeps entries that are new (not already in `data/clips.json` by id or `source_url`) and published
   within the last 40 hours.
3. Downloads each one: **yt-dlp first**, then the **savedock.pro API** as a fallback.
4. Probes with ffprobe, compresses with ffmpeg (`scale` to 720 wide/tall, `libx264 -crf 28`,
   maxrate 1600k, `-t 60`, `+faststart`), so a 40 s vertical clip lands around 3-8 MB.
5. Makes the thumbnail: one frame at **40% of the duration** (not the first second - the opening
   frame is usually setup, not the moment), scaled to 480 wide, JPEG q4, written to
   `public/clips/thumbs/<date>-<id>.jpg`.
6. Uploads the mp4 as an asset on the GitHub release tagged `clips` (created on first use) and
   stores `asset_id` + the public URL in the row.
7. Appends the row to `data/clips.json`, drops anything older than 7 days (release asset via
   `DELETE /repos/.../releases/assets/<id>`, thumbnail file, row).
8. Exits 0 when nothing could be downloaded (prints `::warning::`), so the page keeps its clips.

Useful flags: `--dry-run` (no writes, no uploads), `--limit=N`, `--source="Neon Man Shorts"`,
`--local-videos` (write into `public/clips/videos/` instead of a release; used for the day-one seed).

Then commit and push - **the push is what deploys**:

```bash
git add data/clips.json data/clips-queue.json public/clips
git commit -m "clips: daily feed $(date -u +%Y-%m-%dT%H:%MZ)"
printf '#!/bin/sh\necho "$GITHUB_TOKEN"\n' > /tmp/askpass.sh && chmod +x /tmp/askpass.sh
git -c credential.helper= -c core.askPass=/tmp/askpass.sh \
  push https://x-access-token@github.com/RaviYadav761/naukariq.git HEAD:main
```

Vercel builds `npm run build` on every push to `main` and the page is live 60-90 s later.
Never put the token in the remote URL or in a file inside the repo.

## Token

Vault item **`GitHub token (naukriq clips)`** (fine-grained, repository `RaviYadav761/naukariq`,
Contents: Read and write, Actions: Read and write, 30 days from 15 Dec 2026). Copy it into the
sandbox - the path is per-sandbox, so a fresh task agent must copy it again:

```bash
tools vault write-file --key password --name 'GitHub token (naukriq clips)' --return-channel app_chat
# -> /home/sandbox/.vault/github-token-naukriq-clips-<id>/password  (workspace box, mode 0600)
```

It belongs to the repo owner account (admin on the repo). It does **not** carry the `Workflows`
permission, so pushes that create or edit `.github/workflows/*` are rejected.

## Where the clips come from

- **X / Instagram / TikTok / Facebook URLs work** through yt-dlp with no cookies (public posts).
  This is the reliable route. Put them in `data/clips-queue.json`.
- **YouTube is blocked from datacenter IPs.** Every yt-dlp player client (`web`, `android`, `ios`,
  `tv`, `mweb`, `web_embedded`, `web_safari`, `android_vr`, ...) returns "Sign in to confirm you're
  not a bot", and savedock.pro answers `platform_busy` / `platform_rate_limited` for YouTube for up
  to an hour at a time. The YouTube RSS lane is therefore best-effort: feeds are read fine, the mp4
  only arrives when some route happens to be free. Do not loop retries; one attempt per run.
- Invidious and Piped instances are all dead or 403 from here; Reddit, Instagram's private API,
  TikTok's public API and Dailymotion's CDN are all blocked too. Don't burn an hour re-testing them.
- `data/clips-sources.json` currently watches Neon Man Shorts (`UCg48OIfYWyNrUAIM2CLeWLg`, 3 per run)
  and Neon Man (`UCWZtQWpe1C2AksuJ5_eCMAQ`, 1 per run) - the same topics the trending-shorts work covers.

## Gotchas

- **Release assets, not repo files.** Videos go to the release tagged `clips`; a name can only be
  uploaded once per release, so delete an asset before re-uploading the same name. Public download
  needs no login: `https://github.com/RaviYadav761/naukariq/releases/download/clips/<name>.mp4`
  returns 200 with `Content-Disposition: attachment` (content type is `application/octet-stream`).
  The one committed video (`public/clips/videos/`, day-one seed) has since been moved to the release.
- **`/clips/` is also the route path.** Anything dropped in `public/clips/` lands in the same folder
  as the generated page; that works, but prefer release assets so the repo and the deployment stay small.
- **Thumbnails are cached by filename.** Re-generating a thumbnail under an existing name will not
  refresh for users or for a browser that already loaded it. New clips get new names, so this only
  bites on a manual fix.
- **`date` is the IST date of the source's publish time**, not the date the job ran. A clip found at
  00:30 IST that was posted at 22:00 IST lands under "Kal" - that is intended.
- **X reposts** often carry the original account's burned-in handle or captions, and some accounts
  come back as `Suspended`. Check the frame before shipping anything that looks like a watermark.
- **Local Next build**: the native SWC binding SIGBUSes in this sandbox. `npm i --no-save
  @next/swc-wasm-nodejs`, move `node_modules/@next/swc-linux-x64-gnu` aside, then `npm run build`
  works and writes `out/`. Only needed to preview locally; Vercel builds normally.
- **GitHub Actions cron is parked**: `scripts/clips-publish.workflow.yml` is the finished 2x/day
  workflow, kept outside `.github/workflows/` because the token cannot push there. To activate it,
  copy it to `.github/workflows/clips-publish.yml` with a token that has Workflows: Read and write,
  then delete this note. That is the version that keeps the feed alive without an agent running.
