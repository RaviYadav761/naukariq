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
import { cleanTitle } from './clips-title.mjs';
import { readFileSync } from 'node:fs';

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

const PLACEHOLDER = path.join(THUMB_DIR, '_placeholder.jpg');

function copyPlaceholder(out) {
  try {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.copyFileSync(PLACEHOLDER, out);
    return fs.existsSync(out);
  } catch (err) {
    log(`placeholder copy failed: ${err.message}`);
    return false;
  }
}

// a youtube link's last path segment is "watch?v=ID", which is not a filename; use the video id
function slugOf(url) {
  const yt = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(url || '');
  if (yt) return yt[1];
  return (String(url || '').split('/').filter(Boolean).slice(-1)[0] || String(Date.now())).replace(/[^A-Za-z0-9_-]/g, '');
}

function ytThumb(url) {
  const m = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(url || '');
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : '';
}

async function saveThumb(url, out) {
  if (!url) { log('thumb: no url, placeholder used'); return copyPlaceholder(out); }
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 naukriq-clips' }, redirect: 'follow' });
    if (!res.ok) { log(`thumb fetch ${res.status}, placeholder used`); return copyPlaceholder(out); }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1000) { log('thumb too small, placeholder used'); return copyPlaceholder(out); }
    const tmp = `/tmp/thumb-${Date.now()}`;
    fs.writeFileSync(tmp, buf);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', tmp, '-frames:v', '1',
      '-vf', "scale=w='min(480,iw)':h=-2", '-q:v', '4', out], { stdio: 'pipe', timeout: 60000 });
    if (r.status !== 0 || !fs.existsSync(out)) {
      const err = (r.stderr ? r.stderr.toString().trim().split('\n').slice(-2).join(' / ') : 'no stderr');
      log(`thumb convert failed (ffmpeg ${r.status === null ? 'missing/timeout' : 'exit ' + r.status}): ${err.slice(0, 160)}`);
      // the fetched frame is usually already a jpeg; a preview only needs to look right
      const head = buf.subarray(0, 3).toString('hex');
      if (head === 'ffd8ff' && buf.length < 400000) {
        fs.writeFileSync(out, buf);
        log('thumb: used the fetched jpeg as-is');
        fs.rmSync(tmp, { force: true });
        return true;
      }
      fs.rmSync(tmp, { force: true });
      log('thumb: placeholder used');
      return copyPlaceholder(out);
    }
    fs.rmSync(tmp, { force: true });
    return true;
  } catch (err) {
    log(`thumb failed: ${err.message}, placeholder used`);
    return copyPlaceholder(out);
  }
}

// Two posts about the same moment ("Rajinikanth at Dakshineswar" from two accounts) must not
// become two cards. Cheap token-overlap check, no model needed.
function titleTokens(t) {
  return new Set(
    String(t || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2),
  );
}

function tooSimilar(a, b) {
  const A = titleTokens(a);
  const B = titleTokens(b);
  if (!A.size || !B.size) return false;
  let shared = 0;
  for (const w of A) if (B.has(w)) shared += 1;
  return shared / (A.size + B.size - shared) >= 0.6;
}

/* ------------------------------------------------------------------ main */

async function main() {
  const clips = readJson(CLIPS_PATH, { updated: '', items: [] });
  clips.items = Array.isArray(clips.items) ? clips.items : [];
  const seen = new Set(clips.items.flatMap((c) => [c.id, c.source_url]));
  // A build-time refresh starts from the committed feed, which lags behind what is actually live.
  // The live page is the real memory of what was already published, so the build passes its URLs in.
  if (process.env.CLIPS_SEEN_FILE) {
    try {
      const extra = JSON.parse(readFileSync(process.env.CLIPS_SEEN_FILE, 'utf8'));
      if (Array.isArray(extra)) {
        for (const u of extra) if (u) seen.add(u);
        log(`seen: ${extra.length} urls from the live page`);
      }
    } catch (e) {
      log(`seen: could not read ${process.env.CLIPS_SEEN_FILE} (${e.message})`);
    }
  }

  const queue = readJson(QUEUE_PATH, { queue: [] }).queue || [];
  const candidates = queue
    .filter((q) => q && q.url && !seen.has(q.url))
    .map((q) => ({
      id: 'q-' + slugOf(q.url),
      title: q.title || q.url,
      published: q.published || new Date().toISOString(),
      source: q.source || 'queue',
      url: q.url,
      // discovery can hand over a thumbnail and a duration it already knows (youtube listings),
      // which keeps yt-dlp out of the picture for those rows. Older queue rows get the youtube
      // thumbnail derived from the video id, because yt-dlp is blocked on server IPs.
      thumb: q.thumb || ytThumb(q.url),
      duration: Number(q.duration || 0),
      kind: q.kind || (/youtube\.com|youtu\.be/i.test(q.url) ? 'youtube' : ''),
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
    let m;
    if (c.thumb) {
      // the listing already gave us everything a preview row needs
      m = { ok: true, title: c.title, duration: c.duration || 0, thumb: c.thumb };
    } else {
      m = meta(c.url);
      if (!m.ok) { if (m.permanent) dead.add(c.url); continue; }
    }
    const youtubeRow = c.kind === 'youtube' || /youtube\.com|youtu\.be/i.test(c.url);
    if (!youtubeRow && (!m.duration || m.duration < MIN_SECONDS)) { log(`skipped (not a video): ${c.title}`); dead.add(c.url); continue; }

    const title = cleanTitle(c.title || m.title);
    const twin = [...clips.items, ...added].find((x) => tooSimilar(x.title, title));
    if (twin) {
      log(`skipped (same moment as "${String(twin.title).slice(0, 40)}")`);
      dead.add(c.url);
      continue;
    }

    const base = `${istDate(c.published)}-${c.id}`;
    const thumbName = `${base}.jpg`;
    const thumbOut = path.join(THUMB_DIR, thumbName);
    if (!DRY) await saveThumb(m.thumb, thumbOut);

    added.push({
      id: c.id,
      date: istDate(c.published),
      // the queue's title is the curated Hinglish line; the post's own text is only a fallback
      title,
      source: c.source,
      source_url: c.url,
      duration: Math.round(m.duration || 0),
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
