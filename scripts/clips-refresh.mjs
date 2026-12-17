// Build-time refresh for the clips feed.
//
// Runs inside the Vercel build (prebuild), so the page keeps updating with no GitHub token, no
// commit and no Actions job: the build fetches today's clips, writes them into data/clips.json
// and public/clips/thumbs, and the static export bakes them in.
//
// It is self-throttling: builds happen many times a day (other work pushes constantly), so it only
// refreshes when the committed feed is older than CLIPS_REFRESH_AFTER_HOURS (default 20h). A failed
// or empty refresh never fails the build - the committed feed stays on the page.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const HOURS = Number(process.env.CLIPS_REFRESH_AFTER_HOURS || 20);
const FORCE = process.env.CLIPS_REFRESH === '1';
const slug = String(process.env.CLIPS_SLUG || '').trim();
if (!slug) {
  console.log('CLIPS_SLUG not set, skipping clips refresh');
  process.exit(0);
}

let updated = 0;
try {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'clips.json'), 'utf8'));
  updated = new Date(raw.updated || 0).getTime() || 0;
} catch {
  updated = 0;
}

const ageHours = (Date.now() - updated) / 3600e3;
if (!FORCE && ageHours < HOURS) {
  console.log(`clips-refresh: feed is ${ageHours.toFixed(1)}h old, nothing to do`);
  process.exit(0);
}

// Without a commit there is no record of what was already published, so the live page is the
// memory: read the clips that are on it now and tell the publish step to skip those URLs.
const liveUrl = `https://naukriq.me/${slug}/`;
const seenFile = '/tmp/clips-seen.json';
try {
  const res = await fetch(liveUrl, { headers: { 'user-agent': 'naukriq-clips-refresh' } });
  const html = await res.text();
  const urls = new Set();
  for (const m of html.matchAll(/href="(https:\/\/(?:x\.com|twitter\.com|www\.youtube\.com|youtu\.be|www\.instagram\.com)\/[^"]+)"/g)) {
    urls.add(m[1]);
  }
  fs.writeFileSync(seenFile, JSON.stringify([...urls]));
  console.log(`clips-refresh: ${urls.size} clips already live on ${liveUrl}`);
} catch (e) {
  console.log(`clips-refresh: could not read the live page (${e.message}); publishing without a seen list`);
}

console.log(`clips-refresh: feed is ${ageHours.toFixed(1)}h old, refreshing inside the build`);
const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'clips-cron.mjs')], {
  stdio: 'inherit',
  timeout: 12 * 60 * 1000,
  env: { ...process.env, CLIPS_NO_PUSH: '1', CLIPS_SEEN_FILE: seenFile },
});
if (r.status !== 0) {
  console.log(`clips-refresh: refresh exited ${r.status === null ? 'timeout' : r.status}, keeping the committed feed`);
}
process.exit(0);
