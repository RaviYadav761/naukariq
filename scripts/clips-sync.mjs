#!/usr/bin/env node
/**
 * clips-sync.mjs - fills https://naukriq.me/clips/ with the day's viral clips.
 *
 * What it does, in order:
 *   1. reads the watched sources (data/clips-sources.json) and fetches each feed
 *   2. keeps the newest entries that are not on the page yet
 *   3. downloads each one (yt-dlp first, then the savedock.pro API as a fallback)
 *   4. compresses it to a small vertical/horizontal mp4, grabs a thumbnail frame
 *   5. uploads the mp4 to the "clips" GitHub release, appends it to data/clips.json
 *   6. drops anything older than KEEP_DAYS (release asset + thumbnail + row)
 *
 * Runs with no arguments inside GitHub Actions (GITHUB_TOKEN + GITHUB_REPOSITORY set).
 * Local use: node scripts/clips-sync.mjs --dry-run --limit 1
 *            node scripts/clips-sync.mjs --local-videos      (files go to public/clips/, no release)
 *
 * A run that downloads nothing exits 0 with a note: the page keeps whatever it already has.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const CLIPS_PATH = path.join(ROOT, 'data', 'clips.json');
const SOURCES_PATH = path.join(ROOT, 'data', 'clips-sources.json');
const THUMB_DIR = path.join(ROOT, 'public', 'clips', 'thumbs');
const VIDEO_DIR = path.join(ROOT, 'public', 'clips', 'videos');

const REPO = process.env.GITHUB_REPOSITORY || 'RaviYadav761/naukariq';
const TOKEN = process.env.GITHUB_TOKEN || '';
const RELEASE_TAG = 'clips';

const LOOKBACK_HOURS = 40;
const MAX_PER_RUN = 8;
const KEEP_DAYS = 7;
const MAX_SECONDS = 60;
const MAX_HEIGHT = 1280;

const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const LOCAL_VIDEOS = args.includes('--local-videos') || !TOKEN;
const LIMIT = Number((args.find((a) => a.startsWith('--limit=')) || '').split('=')[1] || MAX_PER_RUN);
const ONLY_SOURCE = (args.find((a) => a.startsWith('--source=')) || '').split('=')[1] || '';

const log = (...m) => console.log('[clips]', ...m);
const istDate = (d) => new Date(new Date(d).getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
const today = istDate(Date.now());
const unescape = (s) =>
  String(s || '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

/* ------------------------------------------------------------------ feeds */

function parseFeed(xml) {
  const out = [];
  const entries = xml.split('<entry>').slice(1);
  for (const raw of entries) {
    const entry = raw.split('</entry>')[0];
    const id = (entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1];
    const title = (entry.match(/<title>([\s\S]*?)<\/title>/) || [])[1];
    const published = (entry.match(/<published>([^<]+)<\/published>/) || [])[1];
    if (!id || !title) continue;
    out.push({ id, title: unescape(title), published });
  }
  return out;
}

async function fetchFeed(source) {
  const res = await fetch(source.feed, { headers: { 'user-agent': 'naukriq-clips/1.0' } });
  if (!res.ok) throw new Error(`feed ${res.status}`);
  return parseFeed(await res.text());
}

/* -------------------------------------------------------------- downloads */

function have(cmd) {
  return spawnSync(cmd, ['--version'], { stdio: 'ignore' }).status === 0;
}

function tryYtDlp(url, dest) {
  if (!have('yt-dlp')) return false;
  const r = spawnSync(
    'yt-dlp',
    ['-f', 'bv*[height<=1280]+ba/b[height<=1280]/b', '--no-playlist', '--no-warnings',
      '--retries', '3', '--socket-timeout', '20', '-o', dest, url],
    { stdio: 'pipe', timeout: 240000 },
  );
  const ok = r.status === 0 && fs.existsSync(dest);
  if (!ok) log('yt-dlp failed:', String(r.stderr || '').split('\n').filter(Boolean).slice(-1)[0] || 'unknown');
  return ok;
}

const SD = 'https://savedock.pro';
const jar = {};
function cookieHeader() {
  return Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
}
function absorb(res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  for (const line of list) {
    const pair = line.split(';')[0];
    const i = pair.indexOf('=');
    if (i > 0) jar[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
  }
}
async function sdFetch(url, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (Object.keys(jar).length) headers.cookie = cookieHeader();
  const res = await fetch(url, { ...opts, headers, redirect: 'follow' });
  absorb(res);
  return res;
}

function findUrl(obj, depth = 0) {
  if (depth > 6 || obj == null) return null;
  if (typeof obj === 'string') return /^https?:\/\/\S+\.mp4(\?\S*)?$/i.test(obj) ? obj : null;
  if (Array.isArray(obj)) {
    for (const v of obj) { const hit = findUrl(v, depth + 1); if (hit) return hit; }
    return null;
  }
  if (typeof obj === 'object') {
    for (const k of ['download_url', 'url', 'file', 'src', 'link', 'files']) {
      if (k in obj) { const hit = findUrl(obj[k], depth + 1); if (hit) return hit; }
    }
    for (const v of Object.values(obj)) { const hit = findUrl(v, depth + 1); if (hit) return hit; }
  }
  return null;
}

async function trySavedock(url, dest) {
  try {
    await sdFetch(SD + '/');
    const csrf = jar.csrftoken;
    if (!csrf) return false;
    const base = { 'content-type': 'application/json', 'x-csrftoken': csrf, origin: SD, referer: SD + '/' };
    const wtRes = await sdFetch(SD + '/api/widget-token/', { method: 'POST', headers: base, body: '{}' });
    const wt = (await wtRes.json().catch(() => ({}))).token;
    if (!wt) return false;
    const H = { ...base, 'x-vd-token': wt };

    const infoRes = await sdFetch(SD + '/api/fetch-info/', { method: 'POST', headers: H, body: JSON.stringify({ url }) });
    const info = await infoRes.json().catch(() => ({}));
    if (!infoRes.ok || info.error) { log('savedock info:', info.error || infoRes.status); return false; }
    log('savedock info keys:', Object.keys(info).join(','));

    const formats = (info.formats || []).filter((f) => (f.kind || 'video') === 'video');
    const pick = formats.find((f) => /720/.test(f.label || '')) || formats.find((f) => /480/.test(f.label || '')) || formats[0];
    if (!pick) { log('savedock: no video format offered'); return false; }

    const startRes = await sdFetch(SD + '/api/start-download/', {
      method: 'POST', headers: H,
      body: JSON.stringify({ url, format_id: pick.format_id || pick.id, is_playlist: false }),
    });
    const start = await startRes.json().catch(() => ({}));
    const jobId = start.job_id || start.id;
    if (!startRes.ok || !jobId) { log('savedock start:', start.error || startRes.status); return false; }

    let fileUrl = null;
    for (let i = 0; i < 40 && !fileUrl; i++) {
      await new Promise((r) => setTimeout(r, 4000));
      const stRes = await sdFetch(`${SD}/api/job-status/${jobId}/?token=${encodeURIComponent(start.token || '')}`);
      const st = await stRes.json().catch(() => ({}));
      if (st.error_message) { log('savedock status:', st.error_message); break; }
      if (st.status === 'done' && st.download_url) {
        fileUrl = st.download_url.startsWith('http') ? st.download_url : SD + st.download_url;
      } else if (/error|failed/i.test(st.status || '')) { log('savedock job:', st.status); break; }
    }
    if (!fileUrl) { log('savedock: no file url'); return false; }

    const dl = await sdFetch(fileUrl, { headers: { 'user-agent': 'naukriq-clips/1.0', referer: SD + '/' } });
    if (!dl.ok) { log('savedock file fetch:', dl.status); return false; }
    const buf = Buffer.from(await dl.arrayBuffer());
    if (buf.length < 50000) return false;
    fs.writeFileSync(dest, buf);
    return true;
  } catch (err) {
    log('savedock error:', err.message);
    return false;
  }
}

async function download(url, dest) {
  if (tryYtDlp(url, dest)) return 'yt-dlp';
  if (await trySavedock(url, dest)) return 'savedock';
  return null;
}

/* ---------------------------------------------------------------- ffmpeg */

function probe(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=width,height,duration:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  if (r.status === 0) {
    try {
      const j = JSON.parse(r.stdout);
      const s = (j.streams || [])[0] || {};
      return { w: s.width || 0, h: s.height || 0, dur: Number(s.duration || (j.format || {}).duration || 0) };
    } catch { /* fall through */ }
  }
  const alt = spawnSync('ffmpeg', ['-i', file], { encoding: 'utf8' });
  const text = String(alt.stderr || '');
  const m = text.match(/Duration: (\d+):(\d+):(\d+\.?\d*)/);
  const dim = text.match(/(\d{2,5})x(\d{2,5})/);
  return {
    w: dim ? Number(dim[1]) : 0,
    h: dim ? Number(dim[2]) : 0,
    dur: m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0,
  };
}

function compress(src, out, meta) {
  const vertical = meta.h >= meta.w;
  const scale = vertical ? `scale=w='min(720,iw)':h=-2` : `scale=w=-2:h='min(720,ih)'`;
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-t', String(MAX_SECONDS),
    '-vf', scale, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-maxrate', '1600k', '-bufsize', '3200k',
    '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out], { stdio: 'pipe', timeout: 300000 });
  if (r.status !== 0 || !fs.existsSync(out)) {
    log('ffmpeg failed:', String(r.stderr || '').slice(0, 200));
    return false;
  }
  return true;
}

function makeThumb(src, out, dur = 0) {
  // a frame from the middle of the clip shows the moment, not the first second
  const at = dur > 4 ? Math.min(dur * 0.4, dur - 1) : 1;
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-ss', at.toFixed(2), '-i', src, '-frames:v', '1',
    '-vf', "scale=w='min(480,iw)':h=-2", '-q:v', '4', out], { stdio: 'pipe', timeout: 120000 });
  return r.status === 0 && fs.existsSync(out);
}

/* ------------------------------------------------------------ github api */

async function gh(method, apiPath, body) {
  const res = await fetch(`https://api.github.com${apiPath}`, {
    method,
    headers: {
      authorization: `Bearer ${TOKEN}`,
      accept: 'application/vnd.github+json',
      'user-agent': 'naukriq-clips',
      ...(body && !(body instanceof Buffer) ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? (Buffer.isBuffer(body) ? body : JSON.stringify(body)) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* ignore */ }
  return { ok: res.ok, status: res.status, json };
}

async function ensureRelease() {
  const got = await gh('GET', `/repos/${REPO}/releases/tags/${RELEASE_TAG}`);
  if (got.ok && got.json) return got.json.id;
  const made = await gh('POST', `/repos/${REPO}/releases`, {
    tag_name: RELEASE_TAG,
    name: 'Daily clips',
    body: 'Video files for the naukriq.me/clips feed. Auto-published; the last 7 days are kept.',
    draft: false,
    prerelease: false,
  });
  if (!made.ok) throw new Error(`release create ${made.status} ${JSON.stringify(made.json).slice(0, 200)}`);
  return made.json.id;
}

async function uploadAsset(releaseId, name, file) {
  const buf = fs.readFileSync(file);
  const res = await fetch(`https://uploads.github.com/repos/${REPO}/releases/${releaseId}/assets?name=${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${TOKEN}`,
      'content-type': 'video/mp4',
      'content-length': String(buf.length),
      'user-agent': 'naukriq-clips',
    },
    body: buf,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`asset upload ${res.status} ${JSON.stringify(json).slice(0, 200)}`);
  return {
    asset_id: json.id,
    url: `https://github.com/${REPO}/releases/download/${RELEASE_TAG}/${name}`,
  };
}

/* ------------------------------------------------------------------ main */

async function main() {
  const sources = readJson(SOURCES_PATH, { sources: [] }).sources || [];
  const clips = readJson(CLIPS_PATH, { updated: '', items: [] });
  clips.items = Array.isArray(clips.items) ? clips.items : [];
  const seen = new Set(clips.items.flatMap((c) => [c.id, c.source_url]));
  const cutoff = Date.now() - LOOKBACK_HOURS * 3600 * 1000;

  const candidates = [];

  // clips someone dropped in by URL (data/clips-queue.json) go first
  const queuePath = path.join(ROOT, 'data', 'clips-queue.json');
  const queue = readJson(queuePath, { queue: [] }).queue || [];
  const leftInQueue = [];
  for (const q of queue) {
    if (!q || !q.url) continue;
    if (seen.has(q.url)) continue;
    candidates.push({
      id: 'q-' + (q.url.split('/').filter(Boolean).slice(-1)[0] || Date.now()),
      title: q.title || q.url,
      published: q.published || new Date().toISOString(),
      source: q.source || 'queue',
      url: q.url,
      fromQueue: true,
    });
  }
  for (const source of sources) {
    if (ONLY_SOURCE && source.name !== ONLY_SOURCE) continue;
    let entries = [];
    try {
      entries = await fetchFeed(source);
    } catch (err) {
      log(`feed failed (${source.name}):`, err.message);
      continue;
    }
    const fresh = entries.filter((e) => !seen.has(e.id) && !seen.has(`https://www.youtube.com/shorts/${e.id}`)
      && new Date(e.published).getTime() > cutoff);
    log(`${source.name}: ${entries.length} in feed, ${fresh.length} new`);
    for (const e of fresh.slice(0, source.per_run || 3)) {
      candidates.push({ ...e, source: source.name, url: `https://www.youtube.com/shorts/${e.id}` });
    }
  }

  const run = candidates.slice(0, LIMIT);
  if (!run.length) {
    log('nothing new to fetch; page keeps its current clips');
    return { downloaded: 0, note: 'nothing new' };
  }

  const releaseId = !DRY && !LOCAL_VIDEOS ? await ensureRelease() : null;
  const added = [];

  for (const c of run) {
    const base = `${istDate(c.published)}-${c.id}`;
    const raw = path.join('/tmp', `raw-${c.id}.mp4`);
    const small = path.join('/tmp', `small-${c.id}.mp4`);
    const via = await download(c.url, raw);
    if (!via) { log(`skipped (no download route): ${c.title}`); continue; }

    const meta = probe(raw);
    if (!meta.dur || meta.dur < 3) { log(`skipped (unreadable video): ${c.title}`); continue; }
    if (!compress(raw, small, meta)) { log(`skipped (compress failed): ${c.title}`); continue; }

    const sizeMb = +(fs.statSync(small).size / 1048576).toFixed(2);
    // a still image or a broken stream can pass the duration check and land as a 10 KB "clip"
    if (sizeMb < 0.3 || !meta.w || !meta.h) { log(`skipped (not a real video, ${sizeMb} MB): ${c.title}`); fs.rmSync(raw, { force: true }); continue; }
    const thumbName = `${base}.jpg`;
    const thumbOut = path.join(THUMB_DIR, thumbName);
    fs.mkdirSync(THUMB_DIR, { recursive: true });
    const thumbOk = makeThumb(small, thumbOut, meta.dur);

    let video;
    let assetId = null;
    if (DRY) {
      video = `(dry-run) ${base}.mp4`;
    } else if (LOCAL_VIDEOS) {
      fs.mkdirSync(VIDEO_DIR, { recursive: true });
      fs.copyFileSync(small, path.join(VIDEO_DIR, `${base}.mp4`));
      video = `/clips/videos/${base}.mp4`;
    } else {
      const up = await uploadAsset(releaseId, `${base}.mp4`, small);
      video = up.url;
      assetId = up.asset_id;
    }

    added.push({
      id: c.id,
      date: istDate(c.published),
      title: c.title.replace(/\s*#shorts\s*$/i, '').trim(),
      source: c.source,
      source_url: c.url,
      duration: Math.round(meta.dur),
      video,
      thumb: thumbOk ? `/clips/thumbs/${thumbName}` : '',
      size_mb: sizeMb,
      added: new Date().toISOString(),
      via,
      ...(assetId ? { asset_id: assetId } : {}),
    });
    log(`added: ${c.title} (${sizeMb} MB via ${via})`);
    fs.rmSync(raw, { force: true });
    fs.rmSync(small, { force: true });
  }

  if (!added.length) {
    log('no clip could be downloaded this run; page keeps its current clips');
    console.log('::warning::clips-sync: no download route worked this run, the page keeps its current clips');
    return { downloaded: 0, note: 'all downloads failed' };
  }

  // queue entries that were published leave the queue; the rest stay for the next run
  if (!DRY) {
    const done = new Set(added.map((a) => a.source_url));
    writeJson(queuePath, { queue: queue.filter((q) => q && q.url && !done.has(q.url)) });
  }

  // newest first, then drop anything past KEEP_DAYS
  clips.items = [...added, ...clips.items]
    .sort((a, b) => (a.added < b.added ? 1 : -1));

  const keepFrom = istDate(Date.now() - (KEEP_DAYS - 1) * 86400000);
  const kept = [];
  for (const item of clips.items) {
    if (item.date >= keepFrom) { kept.push(item); continue; }
    if (!DRY && item.asset_id && TOKEN) await gh('DELETE', `/repos/${REPO}/releases/assets/${item.asset_id}`);
    if (item.thumb) fs.rmSync(path.join(ROOT, 'public', item.thumb.replace(/^\//, '')), { force: true });
    log(`pruned: ${item.title}`);
  }
  clips.items = kept;
  clips.updated = new Date().toISOString();

  if (!DRY) writeJson(CLIPS_PATH, clips);
  log(`done: ${added.length} added, ${clips.items.length} on the page`);
  return { downloaded: added.length, items: clips.items.length, added: added.map((a) => a.title) };
}

main()
  .then((r) => { console.log('RESULT ' + JSON.stringify(r)); process.exit(0); })
  .catch((err) => { console.error('RESULT ' + JSON.stringify({ error: err.message })); process.exit(1); });
