#!/usr/bin/env node
/**
 * clips-sync.mjs - fills https://naukriq.me/clips/ with the day's viral clips.
 *
 * The page is a preview index, not a mirror: it keeps a small thumbnail frame, the title, the
 * source account and the link. No video file is downloaded, re-encoded, uploaded or hosted here,
 * so nothing copyrighted sits on naukriq.me (and AdSense has nothing to object to).
 *
 * What it does, in order:
 *   1. reads the queue (data/clips-queue.json, filled by scripts/clips-cron.mjs)
 *   2. asks yt-dlp for each post's metadata only (--skip-download): title, duration, thumbnail
 *   3. skips anything that is not a real video (no duration, or under 3 seconds - a photo post
 *      or a text post is not a clip)
 *   4. saves a 480px-wide JPEG frame as public/clips/thumbs/<date>-<id>.jpg
 *   5. appends the row to data/clips.json and drops anything older than KEEP_DAYS
 *
 * A run that adds nothing exits 0 with a note: the page keeps whatever it already has.
 *
 *   node scripts/clips-sync.mjs --dry-run --limit=1
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const CLIPS_PATH = path.join(ROOT, 'data', 'clips.json');
const QUEUE_PATH = path.join(ROOT, 'data', 'clips-queue.json');
const THUMB_DIR = path.join(ROOT, 'public', 'clips', 'thumbs');

const MAX_PER_RUN = 8;
// candidates are tried until LIMIT clips are added: a queue of photo posts used to eat a
// whole run and leave the page without a new clip
const MAX_ATTEMPTS = Number(process.env.CLIPS_MAX_ATTEMPTS || 10);
const KEEP_DAYS = 7;
const MIN_SECONDS = 3;

const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const LIMIT = Number((args.find((a) => a.startsWith('--limit=')) || '').split('=')[1] || MAX_PER_RUN);

const log = (...m) => console.log('[clips]', ...m);
const istDate = (d) => new Date(new Date(d).getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

/* ------------------------------------------------------------- metadata */

function have(cmd) {
  return spawnSync(cmd, ['--version'], { stdio: 'ignore' }).status === 0;
}

// yt-dlp -J reads the post without downloading the video.
function meta(url) {
  if (!have('yt-dlp')) return null;
  const r = spawnSync('yt-dlp', ['-J', '--no-warnings', '--no-playlist', '--socket-timeout', '20', url], {
    encoding: 'utf8',
    timeout: 90000,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (r.status !== 0 || !r.stdout) {
    const last = String(r.stderr || '').split('\n').filter(Boolean).slice(-1)[0] || 'no output';
    log(`metadata failed: ${last.slice(0, 120)}`);
    // a photo or text post will never become a clip, so it should leave the queue instead of
    // being retried every run; a network error is worth another try
    const permanent = /no video could be found|unsupported url|not a video|is private|has been removed|no longer available/i.test(last);
    return { ok: false, permanent };
  }
  try {
    const j = JSON.parse(r.stdout);
    return {
      ok: true,
      title: j.title || j.description || '',
      duration: Number(j.duration || 0),
      thumb: j.thumbnail || (Array.isArray(j.thumbnails) ? (j.thumbnails.slice(-1)[0] || {}).url : '') || '',
      width: j.width || 0,
      height: j.height || 0,
      ext: j.ext || '',
    };
  } catch {
    log('metadata was not JSON');
    return { ok: false, permanent: false };
  }
}

async function saveThumb(url, out) {
  if (!url) return false;
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 naukriq-clips' }, redirect: 'follow' });
    if (!res.ok) { log(`thumb fetch ${res.status}`); return false; }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1000) return false;
    const tmp = `/tmp/thumb-${Date.now()}`;
    fs.writeFileSync(tmp, buf);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', tmp, '-frames:v', '1',
      '-vf', "scale=w='min(480,iw)':h=-2", '-q:v', '4', out], { stdio: 'pipe', timeout: 60000 });
    fs.rmSync(tmp, { force: true });
    if (r.status !== 0 || !fs.existsSync(out)) { log('thumb convert failed'); return false; }
    return true;
  } catch (err) {
    log(`thumb failed: ${err.message}`);
    return false;
  }
}

/* ------------------------------------------------------------------ main */

async function main() {
  const clips = readJson(CLIPS_PATH, { updated: '', items: [] });
  clips.items = Array.isArray(clips.items) ? clips.items : [];
  const seen = new Set(clips.items.flatMap((c) => [c.id, c.source_url]));

  const queue = readJson(QUEUE_PATH, { queue: [] }).queue || [];
  const candidates = queue
    .filter((q) => q && q.url && !seen.has(q.url))
    .map((q) => ({
      id: 'q-' + (q.url.split('/').filter(Boolean).slice(-1)[0] || Date.now()),
      title: q.title || q.url,
      published: q.published || new Date().toISOString(),
      source: q.source || 'queue',
      url: q.url,
    }));

  const run = candidates.slice(0, MAX_ATTEMPTS);
  if (!run.length) {
    log('nothing queued; the page keeps its current clips');
    return { added: 0, note: 'nothing queued' };
  }

  const added = [];
  const dead = new Set();
  for (const c of run) {
    if (added.length >= LIMIT) break;
    const m = meta(c.url);
    if (!m.ok) { if (m.permanent) dead.add(c.url); continue; }
    if (!m.duration || m.duration < MIN_SECONDS) { log(`skipped (not a video): ${c.title}`); dead.add(c.url); continue; }

    const base = `${istDate(c.published)}-${c.id}`;
    const thumbName = `${base}.jpg`;
    const thumbOut = path.join(THUMB_DIR, thumbName);
    const thumbOk = DRY ? true : await saveThumb(m.thumb, thumbOut);
    if (!thumbOk) { log(`skipped (no thumbnail): ${c.title}`); continue; }

    added.push({
      id: c.id,
      date: istDate(c.published),
      // the queue's title is the curated Hinglish line; the post's own text is only a fallback
      title: (c.title || m.title).replace(/\s*#shorts\s*$/i, '').trim().slice(0, 160),
      source: c.source,
      source_url: c.url,
      duration: Math.round(m.duration),
      thumb: `/clips/thumbs/${thumbName}`,
      added: new Date().toISOString(),
      via: 'yt-dlp-metadata',
    });
    log(`added: ${(m.title || c.title).slice(0, 60)} (${Math.round(m.duration)}s)`);
  }

  if (dead.size && !DRY) {
    writeJson(QUEUE_PATH, { queue: queue.filter((q) => q && q.url && !dead.has(q.url)) });
    log(`queue: ${dead.size} post(s) dropped (no video in them)`);
  }

  if (!added.length) {
    log('no post in the queue had a usable video; the page keeps its current clips');
    console.log('::warning::clips-sync: nothing usable this run, the page keeps its current clips');
    return { added: 0, note: 'nothing usable' };
  }

  if (!DRY) {
    const done = new Set([...added.map((a) => a.source_url), ...dead]);
    writeJson(QUEUE_PATH, { queue: queue.filter((q) => q && q.url && !done.has(q.url)) });
  }

  clips.items = [...added, ...clips.items].sort((a, b) => (a.added < b.added ? 1 : -1));

  // keep the last KEEP_DAYS of clips, and the thumbnail files of the ones that stay
  const keepFrom = istDate(Date.now() - (KEEP_DAYS - 1) * 86400000);
  const kept = [];
  for (const item of clips.items) {
    if (item.date >= keepFrom) { kept.push(item); continue; }
    if (item.thumb) fs.rmSync(path.join(ROOT, 'public', item.thumb.replace(/^\//, '')), { force: true });
    log(`pruned: ${item.title}`);
  }
  clips.items = kept;
  clips.updated = new Date().toISOString();

  if (!DRY) writeJson(CLIPS_PATH, clips);
  log(`done: ${added.length} added, ${clips.items.length} on the page`);
  return { added: added.length, items: clips.items.length };
}

main()
  .then((r) => { console.log('RESULT ' + JSON.stringify(r)); process.exit(0); })
  .catch((err) => { console.error('RESULT ' + JSON.stringify({ error: err.message })); process.exit(1); });
