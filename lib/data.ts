import fs from 'node:fs';
import path from 'node:path';

export const DOMAIN = 'https://naukriq.me';
export const BRAND_NAME = 'naukriq';
export const BRAND_TLD = '.me';
export const BRAND_DISPLAY = 'NaukriQ';
export const ADSENSE_PUB = 'ca-pub-7254854401305630';

export type Row = {
  name: string;
  url: string;
  domain: string;
  date: string;
  category: string;
  pricing: string;
  metric: string;
  metric_value: number;
  source: string;
  source_url: string;
  desc: string;
  traffic: number | null;
  prev_traffic: number | null;
  score: number;
  rank_source: string;
  rank_date: string;
  rank_fresh: boolean;
  hosted_on: string | null;
  rank_domain: string;
  pos: number;
  logo: boolean;
  manual?: boolean;
  slug: string;
  trank: number;
};

export type Api = {
  slug: string;
  name: string;
  category: string;
  what: string;
  free: string;
  signup: boolean;
  docs: string;
  verified: boolean;
  status: number;
};

// Data files live in data/ in this project; a repo that keeps them under site/ also works.
const CANDIDATE_DIRS = ['data', 'site'];
const read = (file: string) => {
  for (const dir of CANDIDATE_DIRS) {
    const full = path.join(process.cwd(), dir, file);
    if (fs.existsSync(full)) return JSON.parse(fs.readFileSync(full, 'utf8'));
  }
  throw new Error(`Could not find ${file} in ${CANDIDATE_DIRS.join('/ or ')}/`);
};

export const DATA = read('data.json');
export const APIS = read('apis.json');

export const CATS: [string, string][] = [
  ['ai', 'AI'],
  ['design', 'Design'],
  ['dev', 'Dev tools'],
  ['games', 'Gaming apps'],
  ['video', 'Video'],
  ['productivity', 'Productivity'],
  ['security', 'Security'],
  ['other', 'Other'],
];
export const CATNAME: Record<string, string> = Object.fromEntries(CATS);

export const API_CATS: [string, string][] = [
  ['video', 'Video'],
  ['voice', 'Voice and TTS'],
  ['image', 'Image'],
  ['text', 'Text and LLMs'],
  ['data', 'Data'],
  ['maps', 'Maps and geo'],
  ['dev', 'Dev tools'],
  ['finance', 'Finance'],
  ['news', 'News'],
];
export const API_CATNAME: Record<string, string> = Object.fromEntries(API_CATS);

export const UPDATED: string = DATA.updated || '';

function slugify(s: string): string {
  const ascii = String(s || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x00-\x7F]/g, '');
  const base = ascii
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return base.slice(0, 60).replace(/-+$/, '') || 'launch';
}

// Entries posted from the admin dashboard live in site/manual.json in the repo.
const MANUAL = (() => {
  for (const f of ['site/manual.json', 'content/manual.json', 'data/manual.json']) {
    try {
      return JSON.parse(fs.readFileSync(path.join(process.cwd(), f), 'utf8'));
    } catch {
      /* try the next location */
    }
  }
  return { entries: [] };
})();

const seenUrls = new Set<string>((DATA.rows as Row[]).map((r) => String(r.url || '').replace(/\/$/, '')));
const MANUAL_ROWS: Row[] = [];
for (const e of (MANUAL.entries || []) as Record<string, unknown>[]) {
  const u = String(e.url || '').trim().replace(/\/$/, '');
  if (!u || seenUrls.has(u)) continue;
  let host = '';
  try {
    host = new URL(u).hostname.replace(/^www\./, '');
  } catch {
    host = '';
  }
  if (!host) continue;
  const score = Number(e.score || 0);
  MANUAL_ROWS.push({
    name: String(e.name || host),
    url: u,
    domain: String(e.domain || host),
    date: String(e.date || new Date().toISOString().slice(0, 10)),
    category: String(e.category || 'other'),
    pricing: String(e.pricing || 'unknown'),
    metric: String(e.metric || 'Editor entry'),
    metric_value: score,
    source: String(e.source || 'NaukriQ'),
    source_url: u,
    desc: String(e.desc || ''),
    traffic: null,
    prev_traffic: null,
    score,
    rank_source: '',
    rank_date: '',
    rank_fresh: false,
    hosted_on: null,
    rank_domain: '',
    pos: 0,
    logo: false,
    manual: true,
    slug: '',
    trank: 0,
  });
  seenUrls.add(u);
}

// Hand-written description overrides live in data/overrides.json and win over the scraped
// desc for the same slug, so a re-scrape never wipes curated copy.
function loadDescOverrides(): Record<string, string> {
  for (const dir of ['data', 'site', '.']) {
    const file = path.join(process.cwd(), dir, 'overrides.json');
    if (!fs.existsSync(file)) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      const d = raw && raw.descriptions;
      if (d && typeof d === 'object') return d as Record<string, string>;
    } catch {
      // fall through to the next location
    }
  }
  return {};
}
const DESC_OVERRIDES = loadDescOverrides();

// A launch whose name or domain says it is a game belongs in Games, whatever it was tagged
// with upstream. New launches are classified the same way, so the section stays current.
const GAME_RE = /\b(games?|gaming|puzzle|arcade|quiz|trivia|cricket|karaoke|chess)\b/i;

// Slugs and traction order must match the previous build exactly, or URLs break.
const used = new Map<string, string>();
export const ROWS: Row[] = [...(DATA.rows as Row[]), ...MANUAL_ROWS].map((r) => {
  let base = slugify(r.name);
  if (base.length < 4 || used.has(base)) base = slugify(r.domain);
  let s = base;
  let n = 2;
  while (used.has(s)) {
    s = `${base}-${n}`;
    n += 1;
  }
  used.set(s, r.domain);
  const curated = DESC_OVERRIDES[s];
  return {
    ...r,
    slug: s,
    trank: 0,
    desc: curated ? curated : r.desc,
    category: GAME_RE.test(`${r.name} ${r.domain}`) ? 'games' : r.category,
  };
});

// Traction order: score desc, then the earlier launch date first on ties (matches the previous build exactly).
const byTraction = [...ROWS].sort((a, b) => b.score - a.score || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
byTraction.forEach((r, i) => {
  r.trank = i + 1;
});
export const ORDER: Row[] = byTraction;

export const NAME_COUNT: Record<string, number> = {};
for (const r of ROWS) NAME_COUNT[r.name] = (NAME_COUNT[r.name] || 0) + 1;

const dayCount: Record<string, number> = {};
for (const r of ROWS) dayCount[r.date] = (dayCount[r.date] || 0) + 1;
export const DAY_SET = new Set(Object.keys(dayCount).filter((d) => dayCount[d] >= 3));

export const API_ROWS: Api[] = (APIS.entries as Api[]) || [];
export const API_BY_CAT: Record<string, Api[]> = {};
for (const a of API_ROWS) (API_BY_CAT[a.category] ||= []).push(a);
for (const k of Object.keys(API_BY_CAT)) API_BY_CAT[k].sort((x, y) => x.name.toLowerCase().localeCompare(y.name.toLowerCase()));

export const API_SIGNUP = API_ROWS.filter((a) => a.signup).length;
export const API_NOSIGNUP = API_ROWS.length - API_SIGNUP;

export function tierOf(r: Row): string {
  const pct = (r.trank - 1) / Math.max(1, ROWS.length);
  if (pct < 0.03) return 'S';
  if (pct < 0.1) return 'A';
  if (pct < 0.25) return 'B';
  if (pct < 0.5) return 'C';
  return 'D';
}

export function metricLabel(r: Row): string {
  const m = r.metric || '';
  if (m === 'Editor entry' || !r.metric_value) return 'listed by the editors, no platform score';
  const v = r.metric_value || 0;
  if (m === 'HN points') return `${v.toLocaleString('en-US')} Hacker News points`;
  if (m === 'GitHub stars') return `${v.toLocaleString('en-US')} GitHub stars`;
  if (m === 'X Buzz Score') return `${v}/100 toolhype buzz score`;
  if (m === 'Lobsters score') return `${v} Lobsters score`;
  return `${v} ${m}`.trim();
}

export function rankLine(r: Row): string {
  if (r.hosted_on) return `no rank of its own: the launch is a page on ${r.hosted_on}`;
  if (r.traffic) {
    const own = r.rank_domain ? ` (${r.rank_domain}'s own rank)` : '';
    return `Tranco domain popularity rank #${r.traffic.toLocaleString('en-US')}${own}, checked ${r.rank_date} via ${r.rank_source || 'Tranco'}`;
  }
  return 'no Tranco domain popularity rank yet';
}

export function shortDesc(r: Row, limit = 150): string {
  const d = (r.desc || '').trim().replace(/^(Show HN|Launch HN):\s*/, '');
  if (!d) return r.name;
  if (d.length <= limit && /[.!?]$/.test(d)) return d;
  const cut = d.slice(0, limit).split(' ').slice(0, -1).join(' ').replace(/[,;:·-]+$/, '');
  return `${cut}…`;
}

export function prettyDate(d: string): string {
  const dt = new Date(`${d}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function monthName(ym: string): string {
  const dt = new Date(`${ym}-01T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return ym;
  return dt.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export const SRC_SLUG: Record<string, string> = {
  'Show HN': 'show-hn',
  'Launch HN': 'launch-hn',
  Lobsters: 'lobsters',
  'toolhype.dev': 'toolhype',
  GitHub: 'github',
};

export const PRICING: Record<string, string> = { free: 'Free', paid: 'Paid', freemium: 'Freemium' };

export function alternatives(r: Row, n = 6): Row[] {
  const pool = ORDER.filter((x) => x.category === r.category && x.slug !== r.slug);
  pool.sort((a, b) => Math.abs(a.trank - r.trank) - Math.abs(b.trank - r.trank) || a.trank - b.trank);
  let out = pool.slice(0, n);
  if (out.length < n) {
    const extra = ORDER.filter((x) => x.slug !== r.slug && !out.includes(x) && x.source === r.source);
    out = out.concat(extra).slice(0, n);
  }
  return out;
}

export const TODAY = new Date().toISOString().slice(0, 10);
export const WEEK_START = new Date(Date.parse(`${TODAY}T00:00:00Z`) - 6 * 864e5).toISOString().slice(0, 10);

// ---------- collections shared by the long-tail pages ----------
export const MONTHS: string[] = [...new Set(ROWS.map((r) => r.date.slice(0, 7)))].sort().reverse();
export const BY_MONTH: Record<string, Row[]> = {};
for (const r of ROWS) (BY_MONTH[r.date.slice(0, 7)] ||= []).push(r);

export const SRC_LABEL: Record<string, string> = {
  'show-hn': 'Show HN',
  'launch-hn': 'Launch HN',
  lobsters: 'Lobsters',
  toolhype: 'toolhype.dev',
  github: 'GitHub',
};
export const BY_SOURCE: Record<string, Row[]> = {};
for (const r of ROWS) (BY_SOURCE[SRC_SLUG[r.source] || 'other'] ||= []).push(r);

export const FREE_ROWS: Row[] = ROWS.filter((r) => r.pricing === 'free');
export const FREE_CATS: string[] = CATS.map(([c]) => c).filter((c) => FREE_ROWS.filter((r) => r.category === c).length >= 3);

export type CmpPair = { c: string; n: string; a: Row; b: Row };
export const CMP_PAIRS: CmpPair[] = [];
export const CMP_BY_SLUG: Record<string, { path: string; name: string }[]> = {};
for (const [c, n] of CATS) {
  const top = ROWS.filter((r) => r.category === c).sort((x, y) => x.trank - y.trank).slice(0, 4);
  for (let i = 0; i < top.length; i += 1) {
    for (let j = i + 1; j < top.length; j += 1) {
      const a = top[i];
      const b = top[j];
      const path = `/compare/${a.slug}-vs-${b.slug}/`;
      CMP_PAIRS.push({ c, n, a, b });
      (CMP_BY_SLUG[a.slug] ||= []).push({ path, name: b.name });
      (CMP_BY_SLUG[b.slug] ||= []).push({ path, name: a.name });
    }
  }
}

export const DAYS: string[] = Object.keys(
  ROWS.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.date]: (acc[r.date] || 0) + 1 }), {}),
)
  .filter((d) => DAY_SET.has(d))
  .sort()
  .reverse();
export const BY_DAY: Record<string, Row[]> = {};
for (const r of ROWS) (BY_DAY[r.date] ||= []).push(r);

export const USECASES: [string, string, string[]][] = [
  ['coding', 'Coding and developer tools', ['coding', 'code', 'developer', 'programming', 'compiler', 'debug', 'repository', 'sdk', 'cli']],
  ['video-editing', 'Video editing and video tools', ['video edit', 'video', 'editing', 'editor', 'timeline', 'render', 'footage', 'subtitle']],
  ['presentations', 'Presentations and slides', ['ppt', 'pptx', 'slide', 'presentation', 'deck', 'keynote']],
  ['design', 'Design and UI', ['design', 'figma', 'ui', 'ux', 'mockup', 'font', 'typography', 'icon', 'layout']],
  ['writing', 'Writing and notes', ['writing', 'write', 'writer', 'copywriting', 'grammar', 'markdown', 'notes', 'transcript']],
];

export function usecaseHits(r: Row, words: string[]): string[] {
  const hay = `${r.name || ''} ${r.desc || ''}`.toLowerCase();
  return words.filter((w) => hay.includes(w));
}

export type UseBuilt = { slug: string; label: string; words: string[]; hits: { row: Row; matched: string[] }[] };
export const USE_BUILT: UseBuilt[] = USECASES.map(([slug, label, words]) => {
  const hits = ORDER.map((row) => ({ row, matched: usecaseHits(row, words) })).filter((h) => h.matched.length > 0);
  return { slug, label, words, hits };
}).filter((u) => u.hits.length >= 3);

export const API_TO_LAUNCH: Record<string, string> = {
  video: 'video', voice: 'ai', image: 'design', text: 'ai', data: 'dev', maps: 'other', dev: 'dev', finance: 'other', news: 'other',
};

export const API_GUIDE: Record<string, string> = {
  video:
    'If you are converting, cutting or merging files yourself, FFmpeg runs locally, has no limits and needs no key. If you need hosted rendering from a timeline, Shotstack and api.video document a free sandbox tier. If the video already lives in a product pipeline, Cloudinary and Mux document free allowances instead of a sandbox. YouTube Data API is only for YouTube metadata, not for editing.',
  voice:
    'For text to speech on your own machine, Piper and Coqui-style local models need no key and no quota. For hosted voices, Google Cloud, Amazon Polly and Azure all document a free monthly allowance, and ElevenLabs documents a monthly character allowance. For speech to text, Deepgram and AssemblyAI give trial credit, while OpenAI Whisper is open source and free to run yourself.',
  image:
    'For stock photos, Unsplash, Pexels and Pixabay need a key but cost nothing, and Lorem Picsum needs no key at all. For processing an image you already have, Sharp runs locally and is free. For generated images, Stability AI and Clipdrop start you on credits, so read the pricing page before you build on them.',
  text:
    'For a hosted model with a free tier, Google Gemini, Groq and Mistral all document rate-limited free usage. For running a model yourself, Ollama needs no key and no quota. For translation, LibreTranslate is open source and DeepL documents a monthly character allowance. For lookups rather than generation, Wikipedia and Datamuse need no key.',
  data:
    'Most of this category needs no key: Open-Meteo, REST Countries, Frankfurter, Open Library, Crossref, arXiv and OpenAlex all answer without one. OpenWeatherMap and NASA document a free key with a daily limit. For scholarly work start with Crossref or OpenAlex; for weather start with Open-Meteo.',
  maps:
    'For geocoding without a key, Nominatim works under a strict usage policy, so cache results and do not bulk-hammer it. For routing, OSRM runs a free demo server and OpenRouteService documents a daily quota with a key. Leaflet and MapLibre are libraries, not services: you host them and pay nothing.',
  dev:
    'GitHub, npm, PyPI and httpbin need no key for read-only use, so they are the quickest way to test an idea. For anything that writes, you need an account: Stripe in test mode, Resend and SendGrid document free daily email limits, Supabase and Firebase document free project quotas. Telegram and Discord bots are free to run at low volume.',
  finance:
    'Alpha Vantage documents 25 requests per day, Finnhub 60 calls per minute, Twelve Data 800 requests per day, and Polygon 5 calls per minute: pick by the shape of your polling, not by the brand. For exchange rates only, the ECB API and Frankfurter need no key. Binance public market endpoints need no key; Coinbase and CoinGecko want an account.',
  news:
    'Hacker News and Spaceflight News need no key and are the simplest way to get a feed going. NewsAPI documents 100 requests per day on its developer plan, GNews 100 per day, Currents 600 per day, and The Guardian a free key with a generous daily limit. For programming questions, the Stack Exchange API has a free daily quota.',
};

export function rowLabel(r: Row): { name: string; domain: string | null } {
  return NAME_COUNT[r.name] === 1 ? { name: r.name, domain: null } : { name: r.name, domain: r.domain };
}

export function metaLine(r: Row, showCat = true): string {
  const cat = showCat ? `${CATNAME[r.category] || 'Other'} \u00b7 ` : '';
  const price = PRICING[r.pricing] || 'Pricing not stated';
  const tranco = r.traffic && !r.hosted_on ? ` \u00b7 Tranco #${r.traffic.toLocaleString('en-US')}` : '';
  return `${cat}${metricLabel(r)} \u00b7 ${price}${tranco}`;
}
