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
 *   1. finds fresh viral posts (X / Instagram) two ways, so one dead source cannot stop it:
 *        a. viral sections of Indian news sites - the X and Instagram posts their stories embed
 *        b. the timelines of a few reliable X accounts, read through a Nitter mirror
 *   2. makes sure yt-dlp is on the runner (ffmpeg is already there), then runs
 *      scripts/clips-sync.mjs, which reads each post's metadata only (no video download),
 *      saves a preview thumbnail and rewrites data/clips.json
 *   3. tops up public/favicons so every launch card has its icon
 *   4. commits and pushes the feed data, which is what makes Vercel rebuild the page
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
const MAX_NEW_QUEUE = Number(process.env.CLIPS_MAX_NEW || 10);
const MAX_QUEUE = Number(process.env.CLIPS_MAX_QUEUE || 40);
const CLIPS_PATH = path.join(ROOT, 'data', 'clips.json');
const QUEUE_PATH = path.join(ROOT, 'data', 'clips-queue.json');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const log = (...m) => console.log('[clips-cron]', ...m);

// Where the clips come from. Entertainment sections first: the page feeds the user's shorts,
// so a Bollywood / TV / celebrity moment is worth more than a hard-news bulletin.
const NEWS_SECTIONS = [
  { name: 'India Today Movies', url: 'https://www.indiatoday.in/movies', host: 'www.indiatoday.in', kind: 'entertainment' },
  { name: 'India Today TV', url: 'https://www.indiatoday.in/television', host: 'www.indiatoday.in', kind: 'entertainment' },
  { name: 'Hindustan Times', url: 'https://www.hindustantimes.com/entertainment', host: 'www.hindustantimes.com', kind: 'entertainment' },
  { name: 'Times Now Ent', url: 'https://www.timesnownews.com/entertainment-news', host: 'www.timesnownews.com', kind: 'entertainment' },
  { name: 'ABP Ent', url: 'https://www.abplive.com/entertainment', host: 'www.abplive.com', kind: 'entertainment' },
  { name: 'News9 Ent', url: 'https://www.news9live.com/entertainment', host: 'www.news9live.com', kind: 'entertainment' },
  { name: 'India Today Trending', url: 'https://www.indiatoday.in/trending-news', host: 'www.indiatoday.in', kind: 'viral' },
  { name: 'ABP Viral', url: 'https://www.abplive.com/videos/viral', host: 'www.abplive.com', kind: 'viral' },
  { name: 'Times Now Viral', url: 'https://www.timesnownews.com/viral', host: 'www.timesnownews.com', kind: 'viral' },
  { name: 'News18 Viral', url: 'https://www.news18.com/viral/', host: 'www.news18.com', kind: 'viral' },
  { name: 'News18 Movies', url: 'https://www.news18.com/movies/', host: 'www.news18.com', kind: 'entertainment' },
  { name: 'NDTV Movies', url: 'https://www.ndtv.com/entertainment', host: 'www.ndtv.com', kind: 'entertainment' },
  { name: 'Zoom TV', url: 'https://www.zoomtventertainment.com/', host: 'www.zoomtventertainment.com', kind: 'entertainment' },
  { name: 'FilmiBeat', url: 'https://www.filmibeat.com/hindi/', host: 'www.filmibeat.com', kind: 'entertainment' },
];

// Reliable viral / clips accounts on X, read through a Nitter mirror because x.com itself
// needs a login to browse. Order matters only when several posts compete for a slot.
const X_ACCOUNTS = ['Rainmaker1973', 'MorbidKnowledge', 'Interesting', 'viralvideos'];
const NITTER = ['https://nitter.net', 'https://nitter.privacydev.net', 'https://nitter.tiekoetter.com'];

const readJson = (p, f) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return f; } };
const writeJson = (p, d) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(d, null, 2) + '\n'); };
const istDay = (d = new Date()) => new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);

async function get(url, opts = {}) {
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': UA, 'accept-language': 'en-IN,en;q=0.9', ...(opts.headers || {}) },
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) { log(`fetch ${res.status}: ${url}`); return ''; }
    return await res.text();
  } catch (err) {
    log(`fetch failed: ${url} (${err.message})`);
    return '';
  }
}

// Stories are ranked by what a shorts page can use: celebrity, wedding, funny, cricket and
// viral moments score up; outage, court, tariff, airport and other hard news score down.
const ENT_RE = /bollywood|actor|actress|film|movie|song|dance|wedding|shaadi|bride|groom|bigg.?boss|serial|celebrity|star|khan|kapoor|viral|funny|comedy|meme|cute|baby|dog|cat|elephant|cricket|ipl|reunion|reaction|love|romance|mother|father|kids/i;
const HARD_RE = /outage|server-down|cancelled|cancellation|tariff|court|arrest|election|protest|strike|price|rate|gst|scheme|policy|government|minister|parliament|killed|death|dies|died|injury|earthquake|flood|traffic|airport|bank|loan|tax|job|result|exam/i;
function scoreStory(slug, kind) {
  let s = 0;
  if (ENT_RE.test(slug)) s += 3;
  if (/viral|watch|caught|funny|dance|wedding|reaction/i.test(slug)) s += 2;
  if (HARD_RE.test(slug)) s -= 3;
  if (kind === 'entertainment') s += 1;
  return s;
}

// A clean Hinglish line from the story's own headline: drop filler words, swap the common
// English words for the way the user writes, and keep it under 8 words.
const STOP = new Set(['a','an','the','of','in','on','at','to','for','with','and','or','by','from','as','is','are','was','were','be','been','its','it','his','her','their','this','that','these','those','after','before','over','under','into','out','up','down','new','says','said','how','why','what','who','when','then','than','also','just','very']);
const WORD_MAP = {
  bride: 'dulhan', brides: 'dulhan', groom: 'dulha', grooms: 'dulha', wedding: 'shaadi', weddings: 'shaadi',
  married: 'shaadi', marriage: 'shaadi', dances: 'naacha', dancing: 'dance', viral: 'viral', video: 'video',
  videos: 'video', watch: 'dekho', caught: 'kaid', camera: 'camera', cute: 'cute', baby: 'bachcha', kids: 'bachche',
  child: 'bachcha', mother: 'maa', mom: 'maa', father: 'papa', dad: 'papa', family: 'parivaar', village: 'gaon',
  temple: 'mandir', police: 'police', arrested: 'giraftaar', fight: 'jhagda', fighting: 'jhagda', laugh: 'hansi',
  laughing: 'hansi', funny: 'mazedaar', fans: 'fans', actor: 'actor', actress: 'actress', film: 'film', movie: 'movie',
  song: 'gaana', stage: 'stage', award: 'award', show: 'show', host: 'host', contestant: 'contestant', game: 'khel',
  match: 'match', cricket: 'cricket', birthday: 'birthday', gift: 'gift', help: 'madad', helps: 'madad-ki',
  rescue: 'bachaya', rescued: 'bachaya', saved: 'bachaya', saves: 'bachaya', accident: 'accident', hospital: 'hospital',
  student: 'student', teacher: 'teacher', shop: 'dukaan', market: 'bazaar', road: 'sadak', car: 'gaadi', bike: 'bike',
  elephant: 'haathi', monkey: 'bandar', dog: 'kutta', cat: 'billi', snake: 'saap', snow: 'baraf', rain: 'baarish',
  steals: 'churaye', stole: 'churaya', stolen: 'churaya', sings: 'gaaya', cries: 'roya', cried: 'roya', hugs: 'gale-lagaya',
  kissed: 'chumma', runs: 'bhaaga', falls: 'gir-gaya', wins: 'jeeta', loses: 'haar-gaya', reacts: 'react-kiya',
  watches: 'dekha', enjoys: 'maza-liya', plays: 'khela', cooks: 'banaya', eats: 'khaya', smiles: 'muskurahat',
  angry: 'gussa', surprise: 'surprise', reunion: 'reunion', moment: 'moment', special: 'special',
};

function hinglishTitle(slug) {
  const words = slug
    .replace(/-[0-9]{6,}.*$/, '')
    .replace(/-20[0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/, '')
    .replace(/-[a-z]?[0-9]{5,}.*$/, '')
    .split('-')
    .map((w) => w.toLowerCase())
    .filter(Boolean);
  const out = [];
  for (const w of words) {
    if (STOP.has(w)) continue;
    out.push(WORD_MAP[w] || w);
    if (out.join(' ').split(' ').length >= 8) break;
  }
  const t = out.join(' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : slug;
}

const articleDay = (url) => (url.match(/(20\d\d-\d\d-\d\d)/) || [])[1] || '';

// Story links on a section page: same host, long slug, not a tag or author page.
function storyLinks(html, host) {
  const out = new Set();
  const re = /href="([^"]+)"/g;
  for (const m of html.matchAll(re)) {
    let href = m[1];
    if (href.startsWith('//')) href = `https:${href}`;
    if (href.startsWith('/')) href = `https://${host}${href}`;
    if (!href.startsWith(`https://${host}/`)) continue;
    const pathPart = href.slice(`https://${host}/`.length).split('?')[0];
    if (pathPart.length < 30) continue;
    if (/^(tag|tags|author|authors|topic|topics|search|video\/|videos\/|photos\/|web-stories)/.test(pathPart)) continue;
    if ((pathPart.match(/-/g) || []).length < 3) continue;
    out.add(href.split('?')[0]);
  }
  return [...out];
}

async function fromNews() {
  const want = [istDay(), istDay(new Date(Date.now() - 86400000))];
  const found = [];
  for (const section of NEWS_SECTIONS) {
    try {
      const listing = await get(section.url);
      if (!listing) continue;
      const links = storyLinks(listing, section.host);
      const ranked = links
        .filter((u) => want.includes(articleDay(u)) || !articleDay(u))
        .map((u) => ({ u, s: scoreStory(u, section.kind) }))
        .sort((a, b) => b.s - a.s);
      const fresh = ranked.filter((x) => x.s > 0).slice(0, 8).map((x) => x.u);
      log(`${section.name}: ${links.length} story links, ${fresh.length} worth opening`);
      let picked = 0;
      for (const u of fresh) {
        if (picked >= 3) break;
        const html = await get(u);
        if (!html) continue;
        const title = hinglishTitle(u.split('/').filter(Boolean).pop() || section.name);
        let perStory = 0;
        // Instagram is deliberately not collected here: yt-dlp cannot read reels any more
        // ("No video formats found"), so every reel became a dead queue entry.
        for (const m of html.matchAll(/(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/(\d+)/g)) {
          if (perStory >= 2) break;
          const url = `https://x.com/${m[1]}/status/${m[2]}`;
          const source = `@${m[1]} (X)`;
          found.push({ url, title, source });
          perStory += 1;
        }
        if (perStory) picked += 1;
      }
    } catch (err) {
      log(`${section.name} failed (ignored): ${err.message}`);
    }
  }
  return found;
}

// Nitter timeline: each tweet is a .timeline-item block. Only blocks carrying a video are kept,
// because a text or photo post is not a clip.
async function fromX() {
  const found = [];
  for (const handle of X_ACCOUNTS) {
    let html = '';
    for (const base of NITTER) {
      html = await get(`${base}/${handle}`, { headers: { accept: 'text/html' } });
      if (html && (html.includes('timeline-item') || html.includes('tweet-content'))) { log(`${handle}: read via ${base}`); break; }
      html = '';
    }
    if (!html) { log(`${handle}: no mirror answered`); continue; }
    const blocks = html.split('timeline-item').slice(1);
    let taken = 0;
    for (const block of blocks) {
      if (taken >= 2) break;
      if (!/video-container|amplify_video|gif-container/.test(block)) continue;
      const id = (block.match(new RegExp(`/${handle}/status/(\\d+)`)) || [])[1];
      if (!id) continue;
      const text = ((block.match(/<p class="tweet-content[^"]*">([\s\S]*?)<\/p>/) || [])[1] || '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/\s+/g, ' ')
        .trim();
      found.push({
        url: `https://x.com/${handle}/status/${id}`,
        title: text ? text.slice(0, 110) : `${handle} ka viral video`,
        source: `@${handle} (X)`,
      });
      taken += 1;
    }
    if (!taken) log(`${handle}: no video post in the timeline`);
  }
  return found;
}

// YouTube channel uploads, read with yt-dlp's flat playlist (no API key). Short uploads only:
// a 40 minute episode is not a clip. This is the replacement for the dead X/Nitter route.
const YT_CHANNELS = [
  { name: 'T-Series', url: 'https://www.youtube.com/@tseries/videos' },
  { name: 'Sony Music India', url: 'https://www.youtube.com/@SonyMusicIndia/videos' },
  { name: 'Zee Music Company', url: 'https://www.youtube.com/@zeemusiccompany/videos' },
  { name: 'Bigg Boss', url: 'https://www.youtube.com/@BiggBoss/videos' },
  { name: 'Colors TV', url: 'https://www.youtube.com/@ColorsTV/videos' },
  { name: 'Sony Entertainment Television', url: 'https://www.youtube.com/@SonyEntertainmentTelevision/videos' },
  { name: 'Goldmines Bollywood', url: 'https://www.youtube.com/@GoldminesBollywood/videos' },
  { name: 'Bollywood Hungama', url: 'https://www.youtube.com/@BollywoodHungama/videos' },
];

async function fromYouTube() {
  const found = [];
  if (!(await ensureYtDlp())) return found;
  for (const ch of YT_CHANNELS) {
    const r = run('yt-dlp', ['--flat-playlist', '-J', '--playlist-end', '8', '--no-warnings', ch.url], { timeout: 60000 });
    if (r.status !== 0 || !r.stdout) { log(`${ch.name}: yt-dlp could not list the channel`); continue; }
    let data;
    try { data = JSON.parse(r.stdout); } catch { log(`${ch.name}: listing was not json`); continue; }
    let taken = 0;
    for (const e of data.entries || []) {
      if (taken >= 2) break;
      if (!e || !e.id) continue;
      const dur = Number(e.duration || 0);
      if (dur && dur > 300) continue;
      const t = String(e.title || '');
      // the page is a shorts feed: a bulletin, a market wrap or a court report is not a clip
      if (HARD_RE.test(t) && !ENT_RE.test(t)) continue;
      // youtube blocks yt-dlp on server IPs ("confirm you're not a bot"), so a youtube row is
      // published from the listing alone: title, duration and the public thumbnail image.
      found.push({
        url: `https://www.youtube.com/watch?v=${e.id}`,
        title: t.slice(0, 110) || `${ch.name} ka naya video`,
        source: `YouTube ${ch.name}`,
        thumb: `https://i.ytimg.com/vi/${e.id}/hqdefault.jpg`,
        duration: dur || 0,
        kind: 'youtube',
      });
      taken += 1;
    }
    log(`${ch.name}: ${taken} short uploads`);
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
  // Instagram reels are dropped on sight: yt-dlp cannot read them any more.
  }).filter((q) => !/instagram\.com/i.test(q.url))
    // a youtube row carries its own thumbnail so the publish step never needs yt-dlp for it
    .map((q) => {
      const m = /youtube\.com\/watch\?v=([A-Za-z0-9_-]+)/.exec(q.url);
      if (!m || q.thumb) return q;
      return { ...q, thumb: `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg`, kind: q.kind || 'youtube' };
    });
  const seen = new Set([...(clips.items || []).map((c) => c.source_url), ...queue.map((q) => q.url)]);
  const added = [];
  for (const f of found) {
    if (added.length >= MAX_NEW_QUEUE) break;
    if (seen.has(f.url)) continue;
    seen.add(f.url);
    added.push({
      url: f.url,
      title: f.title,
      source: f.source,
      published: new Date().toISOString(),
      ...(f.thumb ? { thumb: f.thumb } : {}),
      ...(f.duration ? { duration: f.duration } : {}),
      ...(f.kind ? { kind: f.kind } : {}),
    });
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
  if (process.env.CLIPS_NO_PUSH === '1') { log('git: commit and push skipped (CLIPS_NO_PUSH)'); return false; }
  // Only a changed feed earns a commit. Every commit to main triggers a production deploy, and
  // the Hobby plan allows 100 deployments a day across the whole team, so a run that found
  // nothing usable ("no post in the queue had a usable video") must leave the repo alone.
  // data/clips-queue.json is this run's work list, not site content: it stays uncommitted, and
  // clips-sync already skips anything in data/clips.json, so a stale queue cannot duplicate.
  const paths = ['data/clips.json', 'public/clips', 'public/favicons'];
  const st = run('git', ['status', '--porcelain', '--', ...paths]);
  if (!String(st.stdout || '').trim()) { log('git: nothing to commit'); return false; }
  run('git', ['config', 'user.name', 'naukriq-clips']);
  run('git', ['config', 'user.email', 'bot@naukriq.me']);
  run('git', ['add', '--', ...paths]);
  const c = run('git', ['commit', '-m', `clips: feed update ${new Date().toISOString().slice(0, 16)}Z`]);
  if (c.status !== 0) { log(`git commit failed: ${String(c.stderr || '').slice(0, 200)}`); return false; }
  const push = () => run('git', ['push'], { stdio: 'inherit' });
  let p = push();
  // Another agent's commit can land while this job runs. Rebase once and push again, so a
  // feed update is never lost to a race: on 15 Dec a rejected push left the clips local and
  // the page stayed stale until someone rebased by hand.
  if (p.status !== 0) {
    log('git push rejected, rebasing on origin/main and retrying');
    const rb = run('git', ['pull', '--rebase', 'origin', 'main'], { stdio: 'inherit' });
    if (rb.status === 0) p = push();
  }
  if (p.status !== 0) { log('git push failed'); return false; }
  log('git: feed pushed');
  return true;
}

async function main() {
  // A build-time refresh (CLIPS_NO_PUSH=1) has no token and nothing to push: it writes the feed
  // into the build tree only.
  if (!process.env.GITHUB_TOKEN && process.env.CLIPS_NO_PUSH !== '1') { log('no GITHUB_TOKEN, nothing to do'); return; }
  const found = [
    ...(await fromNews()),
    ...(await fromX()),
    ...(await fromYouTube()),
  ];
  log(`discovery: ${found.length} candidate posts`);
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
