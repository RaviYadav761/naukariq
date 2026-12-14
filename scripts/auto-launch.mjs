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
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max).split(' ').slice(0, -1).join(' ')}…`;
}

function guessCategory(text) {
  const t = String(text || '').toLowerCase();
  const rules = [
    ['video', ['video', 'ffmpeg', 'subtitle', 'stream', 'codec', 'film', 'footage']],
    ['design', ['design', 'figma', 'ui ', 'ux', 'font', 'typography', 'icon', 'color palette', 'mockup']],
    ['dev', ['cli', 'compiler', 'library', 'sdk', 'api', 'debugger', 'terminal', 'database', 'rust', 'golang', 'python package', 'framework', 'git ']],
    ['security', ['security', 'encrypt', 'cve', 'vulnerab', 'malware', 'auth', 'password', 'privacy']],
    ['productivity', ['note', 'todo', 'task', 'calendar', 'habit', 'spreadsheet', 'inbox', 'planner']],
    ['ai', ['llm', 'gpt', 'model', 'neural', 'ai ', 'agent', 'embedding', 'transformer', 'diffusion', 'inference']],
  ];
  for (const [cat, words] of rules) if (words.some((w) => t.includes(w))) return cat;
  return 'other';
}

const slug = (name) => String(name || '')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 60).replace(/-+$/, '') || 'launch';

const newId = () => `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

async function getJson(url, headers = {}) {
  const res = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'naukriq-auto-launch', ...headers } });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

// ---------- sources ----------
async function fromHackerNews() {
  const since = Math.floor(Date.now() / 1000) - HOURS * 3600;
  const url = `https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&numericFilters=created_at_i%3E${since},points%3E9&hitsPerPage=50`;
  const data = await getJson(url);
  return (data.hits || []).map((h) => {
    const target = h.url || `https://news.ycombinator.com/item?id=${h.objectID}`;
    const title = String(h.title || '').replace(/^Show HN:\s*/i, '');
    return {
      name: clean(title, 90),
      url: target,
      date: String(h.created_at || '').slice(0, 10),
      category: guessCategory(`${title} ${h.story_text || ''}`),
      pricing: 'unknown',
      source: 'auto: hacker news',
      source_url: `https://news.ycombinator.com/item?id=${h.objectID}`,
      desc: clean(h.story_text || title, 200),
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
  const u = String(c.url || '').trim().replace(/\/$/, '');
  const d = host(u);
  if (!u || !d || !/^https?:\/\//.test(u)) continue;
  if (knownUrls.has(u.toLowerCase()) || knownDomains.has(d) || isShared(d)) continue;
  if (seenThisRun.has(u.toLowerCase()) || seenThisRun.has(d)) continue;
  if (!c.name || c.name.length < 3) continue;
  if (!(c.score > 0)) continue;
  seenThisRun.add(u.toLowerCase());
  seenThisRun.add(d);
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
