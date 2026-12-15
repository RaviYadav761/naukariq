// Finds newly launched sites/tools from free public sources and adds them to site/manual.json.
// No secrets: the GitHub API call uses the workflow's built-in GITHUB_TOKEN when present.
//
//   node scripts/auto-launch.mjs --dry-run     # print what it would add, write nothing
//   node scripts/auto-launch.mjs --write       # append new entries to site/manual.json
//
// Rules: max 20 new entries per run, skip anything already known by URL or domain,
// never invent a score, and do nothing at all when nothing new is found.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const WRITE = args.includes('--write');
const MAX_NEW = 20;
const HOURS = Number(process.env.AUTO_WINDOW_HOURS || 12);

const root = process.cwd();

// Clips feed (naukriq.me/clips/): runs first so the early exits below can never skip it,
// and never fails this job. What it does is in scripts/clips-cron.mjs.
// Re-added 15 Dec: commit 671be33 ("bring main up to the deployed build") overwrote this
// file with a copy that had no hook, which silently stopped the clips feed.
if (WRITE && process.env.GITHUB_TOKEN) {
  const { spawnSync } = await import('node:child_process');
  const clips = spawnSync(process.execPath, [path.join(root, 'scripts', 'clips-cron.mjs')], {
    stdio: 'inherit',
    timeout: 330000,
    env: { ...process.env, CLIPS_LIMIT: process.env.CLIPS_LIMIT || '3' },
  });
  if (clips.status !== 0) console.log(`[auto-launch] clips hook exited ${clips.status}, continuing`);
}
const firstExisting = (candidates) => candidates.map((p) => path.join(root, p)).find((p) => fs.existsSync(p)) || null;
const DATA_PATH = firstExisting(['site/data.json', 'data/data.json']);
const MANUAL_PATH = firstExisting(['site/manual.json', 'content/manual.json', 'data/manual.json']) || path.join(root, 'site/manual.json');

const decodeEntities = (v) =>
  String(v).replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, g) => {
    if (g.startsWith('#')) {
      const code = g[1] === 'x' || g[1] === 'X' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[g] ?? m;
  });

const readJson = (p, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return fallback;
  }
};

const data = DATA_PATH ? readJson(DATA_PATH, { rows: [] }) : { rows: [] };
const manual = readJson(MANUAL_PATH, { entries: [] });
const knownUrls = new Set();
const knownDomains = new Set();
for (const r of [...(data.rows || []), ...(manual.entries || [])]) {
  const u = String(r.url || '').trim().replace(/\/$/, '').toLowerCase();
  if (u) knownUrls.add(u);
  const d = String(r.domain || '').toLowerCase().replace(/^www\./, '');
  if (d) knownDomains.add(d);
}

const host = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
};

const SHARED = ['github.com', 'gitlab.com', 'github.io', 'vercel.app', 'netlify.app', 'npmjs.com', 'youtube.com', 'medium.com', 'substack.com', 'huggingface.co'];
const isShared = (d) => SHARED.some((s) => d === s || d.endsWith(`.${s}`));

function clean(text, max = 180) {
  const t = String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max).split(' ').slice(0, -1).join(' ')}…`;
}

function guessCategory(text) {
  const t = ` ${String(text || '').toLowerCase()} `;
  // Order matters: the specific signal wins over the generic one.
  const rules = [
    ['security', ['vulnerab', 'cve-', 'cve ', 'malware', 'phishing', 'firewall', 'encrypt', 'authenticat', 'zero-day', 'xss', 'exploit', 'security']],
    ['dev', ['cli', 'sdk', 'api', 'library', 'compiler', 'framework', 'database', 'terminal', 'debugger', 'self-hosted', 'mail server', 'smtp', 'regex', 'shell script', 'npm', 'docker', 'linter', 'parser', 'typescript', 'python package']],
    ['ai', ['llm', 'gpt', 'neural', ' ai ', 'ai-', 'agent', 'embedding', 'transformer', 'diffusion', 'inference', 'machine learning']],
    ['design', ['3d', 'render', 'webgl', 'shader', 'graphics', 'typography', 'font', 'illustration', 'photo', 'gallery', 'visuali', 'svg', 'icon set', 'low-poly', 'pixel art', 'figma', 'ui kit', 'design']],
    ['video', ['video', 'ffmpeg', 'subtitle', 'codec', 'film', 'footage', 'cinemat']],
    ['productivity', ['note', 'todo', 'task', 'calendar', 'habit', 'spreadsheet', 'planner', 'inbox', 'productivity', 'workflow', 'bookmark', 'rss']],
  ];
  for (const [cat, words] of rules) if (words.some((w) => t.includes(w))) return cat;
  return 'other';
}

const slug = (name) => String(name || '')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase()
  .slice(0, 60).replace(/-+$/, '').split('-').slice(0, 8).join('-') || 'launch';

const newId = () => `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

async function getJson(url, headers = {}) {
  const res = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'naukriq-auto-launch', ...headers } });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

// ---------- carry forward ----------
// A Vercel build starts from a clean checkout, so the entries collected by earlier
// builds are not in the repo. Without this step every rebuild would only show the
// last AUTO_WINDOW_HOURS of launches and older ones would vanish from the site.
// The previous build publishes its collected entries at /collected.json.
const CARRY_FROM = process.env.CARRY_FROM || 'https://naukriq.me/collected.json';
if (!args.includes('--no-carry')) {
  try {
    const prev = await getJson(CARRY_FROM);
    let carried = 0;
    for (const e of prev.entries || []) {
      const u = String(e.url || '').trim().replace(/\/$/, '').toLowerCase();
      const d = host(u);
      if (!u || knownUrls.has(u) || (d && knownDomains.has(d))) continue;
      manual.entries = manual.entries || [];
      manual.entries.push(e);
      knownUrls.add(u);
      if (d) knownDomains.add(d);
      carried += 1;
    }
    console.log(`carry-forward: ${carried} earlier launches kept from ${CARRY_FROM}`);
  } catch (e) {
    console.log(`carry-forward skipped: ${e.message}`);
  }
}

// A launch's description should say what the thing is, not carry the poster's own
// first-person text. For Hacker News entries we read the site's own meta
// description; if the site has none, we write a short factual line instead.
async function siteMeta(url) {
  try {
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 naukriq-auto-launch' }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return {};
    const html = (await res.text()).slice(0, 120000);
    const titleM = html.match(/<title[^>]*>([^<]{2,200})<\/title>/i);
    const title = titleM ? clean(decodeEntities(titleM[1]), 70).split(/\s+[|·—–-]\s+/)[0].trim() : '';
    const descPatterns = [
      /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']{20,400})["']/i,
      /<meta[^>]+content=["']([^"']{20,400})["'][^>]+property=["']og:description["']/i,
      /<meta[^>]+name=["']description["'][^>]+content=["']([^"']{20,400})["']/i,
      /<meta[^>]+content=["']([^"']{20,400})["'][^>]+name=["']description["']/i,
      /<meta[^>]+name=["']twitter:description["'][^>]+content=["']([^"']{20,400})["']/i,
    ];
    let desc = '';
    for (const re of descPatterns) {
      const m = html.match(re);
      if (m) {
        const t = clean(decodeEntities(m[1]), 240);
        if (t.length >= 20) { desc = t; break; }
      }
    }
    return { title: title.length >= 3 ? title : '', desc };
  } catch {
    return {};
  }
}

const CATWORD = { ai: 'AI', design: 'design', dev: 'developer', video: 'video', productivity: 'productivity', security: 'security', other: '' };
function factualLine(c) {
  const kind = CATWORD[c.category] ? `${CATWORD[c.category]} tool` : 'launch';
  const where = /hacker news/i.test(String(c.source || '')) ? 'Hacker News' : 'its launch platform';
  // no numbers here: the page already shows the platform's own figure, and a second
  // number derived from our 0-100 score would read as a contradiction
  return `A ${kind} announced on ${where}.`;
}

const isSentenceTitle = (t) => /^(i|we|my|our)\b/i.test(String(t || '')) || String(t || '').length > 70;
const isHN = (src) => /hacker news/i.test(String(src || ''));

// ---------- sources ----------
async function fromHackerNews() {
  const since = Math.floor(Date.now() / 1000) - HOURS * 3600;
  const url = `https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&numericFilters=created_at_i%3E${since},points%3E9&hitsPerPage=50`;
  const data = await getJson(url);
  return (data.hits || []).map((h) => {
    const target = h.url || `https://news.ycombinator.com/item?id=${h.objectID}`;
    const title = String(h.title || '').replace(/^Show HN:\s*/i, '');
    return {
      name: clean(decodeEntities(title), 90),
      url: target,
      date: String(h.created_at || '').slice(0, 10),
      category: guessCategory(`${title} ${h.story_text || ''}`),
      pricing: 'unknown',
      source: 'auto: hacker news',
      source_url: `https://news.ycombinator.com/item?id=${h.objectID}`,
      desc: '',
      needs_desc: true,
      score: Number(h.points || 0),
      metric: 'HN points',
    };
  });
}

async function fromGitHub() {
  const since = new Date(Date.now() - HOURS * 3600 * 1000).toISOString().slice(0, 10);
  const url = `https://api.github.com/search/repositories?q=created:%3E${since}+stars:%3E50&sort=stars&order=desc&per_page=30`;
  const headers = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const data = await getJson(url, headers);
  return (data.items || []).map((r) => ({
    name: clean(r.name, 90),
    url: r.homepage && /^https?:\/\//.test(r.homepage) ? r.homepage : r.html_url,
    date: String(r.created_at || '').slice(0, 10),
    category: guessCategory(`${r.name} ${r.description || ''} ${(r.topics || []).join(' ')}`),
    pricing: 'unknown',
    source: 'auto: github',
    source_url: r.html_url,
    desc: clean(r.description || r.name, 200),
    score: Number(r.stargazers_count || 0),
    metric: 'GitHub stars',
  }));
}

async function fromLobsters() {
  const data = await getJson('https://lobste.rs/t/show.json');
  const since = Date.now() - HOURS * 3600 * 1000;
  return (Array.isArray(data) ? data : [])
    .filter((s) => Date.parse(s.created_at || '') > since && Number(s.score || 0) > 4)
    .map((s) => ({
      name: clean(s.title, 90),
      url: s.url || s.short_id_url || `https://lobste.rs/s/${s.short_id}`,
      date: String(s.created_at || '').slice(0, 10),
      category: guessCategory(`${s.title} ${(s.tags || []).join(' ')}`),
      pricing: 'unknown',
      source: 'auto: lobsters',
      source_url: s.comments_url || s.short_id_url || `https://lobste.rs/s/${s.short_id}`,
      desc: clean(s.description || s.title, 200),
      score: Number(s.score || 0),
      metric: 'Lobsters score',
    }));
}


// Links from feeds often carry campaign parameters, and a few sources hand back
// things that are not launches at all (awesome-lists, repo pages with no site,
// research or community pages). Both get filtered here so the directory stays
// a list of real, visitable products.
function cleanUrl(raw) {
  try {
    const p = new URL(String(raw).trim());
    for (const k of [...p.searchParams.keys()]) {
      if (/^(utm_|ref$|source$|fbclid$|gclid$|mc_)/i.test(k)) p.searchParams.delete(k);
    }
    p.hash = '';
    return p.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

// Hosts that never make a real launch: throwaway tunnels, chat links, loopback.
const BLOCK_HOSTS = [
  'trycloudflare.com', 'loca.lt', 'ngrok.io', 'ngrok-free.app', 'ngrok.app',
  't.me', 'telegram.me', 'localhost', '127.0.0.1', '0.0.0.0',
];
// Names that are almost always a bot or a scam rather than a product.
const BLOCK_NAME = /(sniper\s*bot|trading\s*bot|airdrop\s*bot|solana\s*sniper|free\s*crypto|seed\s*phrase)/i;

function isBlockedHost(url) {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return BLOCK_HOSTS.some((b) => h === b || h.endsWith(`.${b}`));
  } catch {
    return false;
  }
}

function isJunk(c) {
  const name = String(c.name || '').toLowerCase();
  const url = String(c.url || '');
  if (/^awesome[- ]/.test(name) || /awesome list/.test(name)) return true;
  if (/awesome-/.test(url)) return true;
  if (/^https?:\/\/(www\.)?github\.com\//i.test(url)) return true;
  if (/\/(research|community|awesome)\//i.test(url)) return true;
  if (isBlockedHost(url)) return true;
  if (BLOCK_NAME.test(String(c.name || ''))) return true;
  return false;
}

// ---------- collect ----------
const results = await Promise.allSettled([fromHackerNews(), fromGitHub(), fromLobsters()]);
const sources = ['hacker news', 'github', 'lobsters'];
const errors = [];
const candidates = [];
results.forEach((res, i) => {
  if (res.status === 'fulfilled') candidates.push(...res.value);
  else errors.push(`${sources[i]}: ${res.reason && res.reason.message ? res.reason.message : res.reason}`);
});

const picked = [];
const seenThisRun = new Set();
for (const c of candidates.sort((a, b) => b.score - a.score)) {
  if (picked.length >= MAX_NEW) break;
  if (isJunk(c)) continue;
  c.url = cleanUrl(c.url);
  const u = String(c.url || '').trim().replace(/\/$/, '');
  const d = host(u);
  if (!u || !d || !/^https?:\/\//.test(u)) continue;
  if (knownUrls.has(u.toLowerCase()) || knownDomains.has(d) || isShared(d)) continue;
  if (seenThisRun.has(u.toLowerCase()) || seenThisRun.has(d)) continue;
  if (!c.name || c.name.length < 3) continue;
  if (!(c.score > 0)) continue;
  seenThisRun.add(u.toLowerCase());
  seenThisRun.add(d);
  // a story headline ("I rebuilt X...") is not a product name: use the site's own title
  if (isSentenceTitle(c.name) || c.needs_desc) {
    const meta = await siteMeta(u);
    if (isSentenceTitle(c.name) && meta.title) {
      c.story_title = c.name;
      c.name = meta.title;
    }
    if (c.needs_desc) c.desc = meta.desc || factualLine({ ...c, name: c.name });
  }
  delete c.needs_desc;
  delete c.story_title;
  picked.push({
    id: newId(),
    name: c.name,
    url: u,
    domain: d,
    date: c.date || new Date().toISOString().slice(0, 10),
    category: c.category,
    pricing: c.pricing,
    source: c.source,
    source_url: c.source_url,
    desc: c.desc,
    score: c.score,
    metric: c.metric,
    slug: slug(c.name),
  });
}

const summary = {
  mode: WRITE ? 'write' : 'dry-run',
  window_hours: HOURS,
  sources_checked: sources,
  source_errors: errors,
  candidates_found: candidates.length,
  new_entries: picked.length,
  entries: picked.map((e) => ({ name: e.name, url: e.url, source: e.source, score: e.score, metric: e.metric, category: e.category, date: e.date })),
};

if (!WRITE) {
  console.log(JSON.stringify(summary, null, 1));
  process.exit(0);
}

if (!picked.length) {
  console.log(JSON.stringify({ ...summary, wrote: false, reason: 'nothing new' }, null, 1));
  process.exit(0);
}

const next = { ...manual, entries: [...(manual.entries || []), ...picked] };
fs.mkdirSync(path.dirname(MANUAL_PATH), { recursive: true });
fs.writeFileSync(MANUAL_PATH, `${JSON.stringify(next, null, 2)}\n`);
console.log(JSON.stringify({ ...summary, wrote: true, path: path.relative(root, MANUAL_PATH) }, null, 1));
