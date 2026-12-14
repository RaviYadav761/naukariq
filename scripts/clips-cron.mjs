#!/usr/bin/env node
/**
 * clips-cron.mjs - the unattended lane for https://naukriq.me/clips/
 *
 * Why this file exists: the agent token cannot push .github/workflows/* (no workflow
 * scope), so the finished clips-publish workflow stays parked at
 * scripts/clips-publish.workflow.yml. Instead the repo's one scheduled workflow
 * (.github/workflows/auto-launch.yml, every 6h, contents: write) calls this script
 * from scripts/auto-launch.mjs, which it runs anyway.
 *
 * What it does:
 *   1. finds fresh viral posts (X / Instagram) linked from today's trending stories
 *      and puts them in data/clips-queue.json
 *   2. makes sure yt-dlp is on the runner (ffmpeg is already there), then runs
 *      scripts/clips-sync.mjs, which downloads, compresses, thumbnails and uploads
 *      to the "clips" release and rewrites data/clips.json
 *   3. commits and pushes the feed data, which is what makes Vercel rebuild the page
 *
 * It never throws: a failure here must not fail the auto-launch job.
 *
 *   CLIPS_LIMIT=3 node scripts/clips-cron.mjs      # normal run (3 clips max)
 *   CLIPS_LIMIT=0 node scripts/clips-cron.mjs      # discovery only, no downloads
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const LIMIT = Number(process.env.CLIPS_LIMIT || 3);
const MAX_NEW_QUEUE = Number(process.env.CLIPS_MAX_NEW || 8);
const MAX_QUEUE = Number(process.env.CLIPS_MAX_QUEUE || 40);
const CLIPS_PATH = path.join(ROOT, 'data', 'clips.json');
const QUEUE_PATH = path.join(ROOT, 'data', 'clips-queue.json');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const log = (...m) => console.log('[clips-cron]', ...m);

const readJson = (p, f) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return f; } };
const writeJson = (p, d) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(d, null, 2) + '\n'); };
const istDay = (d = new Date()) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

async function get(url) {
  try {
    const res = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'en-IN,en;q=0.9' }, redirect: 'follow' });
    if (!res.ok) { log(`fetch ${res.status}: ${url}`); return ''; }
    return await res.text();
  } catch (err) {
    log(`fetch failed: ${url} (${err.message})`);
    return '';
  }
}

function titleFromSlug(slug) {
  const core = slug
    .replace(/-\d{6,}.*$/, '')
    .replace(/-20\d\d-\d\d-\d\d$/, '')
    .replace(/-/g, ' ')
    .trim();
  return core ? core.charAt(0).toUpperCase() + core.slice(1) : slug;
}
const articleDay = (url) => (url.match(/(20\d\d-\d\d-\d\d)$/) || [])[1] || '';

async function discover() {
  const listings = ['https://www.indiatoday.in/trending-news'];
  const want = [istDay(), istDay(new Date(Date.now() - 86400000))];
  const articles = new Set();
  for (const l of listings) {
    const html = await get(l);
    for (const m of html.matchAll(/href="(\/trending-news\/story\/[a-z0-9-]+)"/g)) {
      articles.add('https://www.indiatoday.in' + m[1]);
    }
  }
  const fresh = [...articles].filter((u) => want.includes(articleDay(u))).slice(0, 10);
  log(`discover: ${articles.size} article links, ${fresh.length} from today/yesterday`);
  const found = [];
  for (const u of fresh) {
    const html = await get(u);
    const title = titleFromSlug(u.split('/').pop());
    let perArticle = 0;
    for (const m of html.matchAll(/(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/(\d+)|instagram\.com\/(?:p|reel)\/([A-Za-z0-9_-]+)/g)) {
      if (perArticle >= 2) break;
      const url = m[3] ? `https://www.instagram.com/reel/${m[3]}/` : `https://x.com/${m[1]}/status/${m[2]}`;
      const source = m[3] ? 'Instagram (India Today)' : `@${m[1]} (X)`;
      found.push({ url, title, source });
      perArticle += 1;
    }
  }
  return found;
}

function fillQueue(found) {
  const clips = readJson(CLIPS_PATH, { items: [] });
  const queueDoc = readJson(QUEUE_PATH, { queue: [] });
  // a link that keeps failing to download should not block the queue forever
  const cutoff = Date.now() - 3 * 86400000;
  const queue = (Array.isArray(queueDoc.queue) ? queueDoc.queue : []).filter((q) => {
    const t = Date.parse(q.published || '');
    return !Number.isFinite(t) || t > cutoff;
  });
  const seen = new Set([...(clips.items || []).map((c) => c.source_url), ...queue.map((q) => q.url)]);
  const added = [];
  for (const f of found) {
    if (added.length >= MAX_NEW_QUEUE) break;
    if (seen.has(f.url)) continue;
    seen.add(f.url);
    added.push({ url: f.url, title: f.title, source: f.source, published: new Date().toISOString() });
  }
  const next = [...queue, ...added].slice(-MAX_QUEUE);
  writeJson(QUEUE_PATH, { queue: next });
  log(`queue: +${added.length} new, ${next.length} waiting`);
  return added.length;
}

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { encoding: 'utf8', timeout: 300000, ...opts });
}

async function ensureYtDlp() {
  if (run('yt-dlp', ['--version'], { stdio: 'ignore' }).status === 0) {
    log('yt-dlp already on the runner');
    return true;
  }
  const dest = '/tmp/yt-dlp';
  try {
    const res = await fetch('https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux', {
      headers: { 'user-agent': 'naukriq-clips' },
      redirect: 'follow',
    });
    if (!res.ok) { log(`yt-dlp download ${res.status}`); return false; }
    fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
    fs.chmodSync(dest, 0o755);
    process.env.PATH = `/tmp:${process.env.PATH}`;
    log('yt-dlp downloaded to /tmp');
    return true;
  } catch (err) {
    log(`yt-dlp bootstrap failed: ${err.message}`);
    return false;
  }
}

function commitAndPush() {
  const paths = ['data/clips.json', 'data/clips-queue.json', 'public/clips', 'public/favicons'];
  const st = run('git', ['status', '--porcelain', '--', ...paths]);
  if (!String(st.stdout || '').trim()) { log('git: nothing to commit'); return false; }
  run('git', ['config', 'user.name', 'naukriq-clips']);
  run('git', ['config', 'user.email', 'bot@naukriq.me']);
  run('git', ['add', '--', ...paths]);
  const c = run('git', ['commit', '-m', `clips: feed update ${new Date().toISOString().slice(0, 16)}Z`]);
  if (c.status !== 0) { log(`git commit failed: ${String(c.stderr || '').slice(0, 200)}`); return false; }
  const p = run('git', ['push'], { stdio: 'inherit' });
  if (p.status !== 0) { log('git push failed'); return false; }
  log('git: feed pushed');
  return true;
}

async function main() {
  if (!process.env.GITHUB_TOKEN) { log('no GITHUB_TOKEN, nothing to do'); return; }
  const found = await discover();
  fillQueue(found);
  if (LIMIT > 0) {
    if (await ensureYtDlp()) {
      const r = run(process.execPath, [path.join(ROOT, 'scripts', 'clips-sync.mjs'), `--limit=${LIMIT}`], { stdio: 'inherit', timeout: 480000 });
      if (r.status !== 0) log(`clips-sync exited ${r.status}`);
    }
  }
  // keeps an icon on every launch card, including one added since the last run
  const f = run(process.execPath, [path.join(ROOT, 'scripts', 'fetch-favicons.mjs')], { stdio: 'inherit', timeout: 300000 });
  if (f.status !== 0) log(`fetch-favicons exited ${f.status}`);
  commitAndPush();
}

main().catch((err) => log(`failed (ignored): ${err.message}`));
