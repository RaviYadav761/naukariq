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
  body?: string;
  related?: { name: string; slug: string }[];
  manual?: boolean;
  slug: string;
  trank: number;
  hasShot?: boolean;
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
  ['video', 'Video'],
  ['productivity', 'Productivity'],
  ['security', 'Security'],
  ['hardware', 'Hardware & robotics'],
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

const DATA_UPDATED: string = DATA.updated || '';

function slugify(s: string): string {
  const ascii = String(s || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x00-\x7F]/g, '');
  const base = ascii
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  // Cut at 60 characters, but at a word boundary: a slug that stops mid-word
  // ("...runs-linu") reads like a bug in the link. Fall back to the hard cut
  // only when the first word is longer than the limit.
  if (base.length <= 60) return base || 'launch';
  const cut = base.slice(0, 60);
  const at = cut.lastIndexOf('-');
  let out = (at > 20 ? cut.slice(0, at) : cut).replace(/-+$/, '');
  // A cut that lands on a whole word can still leave a dangling "and" or "the",
  // which reads like a truncated URL. Drop those, but never the whole slug.
  const STOP = new Set(['and', 'the', 'with', 'for', 'of', 'to', 'in', 'on', 'at', 'by', 'from', 'a', 'an', 'but', 'is', 'are']);
  const parts = out.split('-');
  while (parts.length > 2 && STOP.has(parts[parts.length - 1])) parts.pop();
  out = parts.join('-');
  return out || 'launch';
}

// Source feeds (Hacker News) hand back HTML-escaped text, so unescape it once
// before it reaches a page or a meta tag. Without this an apostrophe renders as
// the literal text "&#x27;".
const decodeEntities = (v: string): string =>
  v.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, g: string) => {
    if (g.startsWith('#')) {
      const code = g[1] === 'x' || g[1] === 'X' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
    return named[g] ?? m;
  });

// Collected and hand-added entries can live in site/manual.json (repo), content/manual.json
// or data/manual.json. Read every file that exists and merge them, so whichever one a
// collector or the admin dashboard writes is always picked up by the build.
const MANUAL = (() => {
  const entries: Record<string, unknown>[] = [];
  for (const f of ['site/manual.json', 'content/manual.json', 'data/manual.json']) {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(process.cwd(), f), 'utf8')) as {
        entries?: Record<string, unknown>[];
      };
      if (Array.isArray(parsed.entries)) entries.push(...parsed.entries);
    } catch {
      /* file missing or unreadable: skip it */
    }
  }
  return { entries };
})();

// Manual and collected entries arrive with the raw platform figure in `score`
// (Hacker News points, GitHub stars...), which is not the 0-100 scale the rest of
// the directory uses and would sort a 1201-star repository above every launch.
// Place them on the same scale by interpolating against rows that carry the same
// metric and a real score: log-linear between the two nearest neighbours, clamped
// to the range that metric actually spans. Nothing is invented; the value is read
// off the scores already in the data.
const SCORE_PAIRS: Record<string, [number, number][]> = {};
for (const r of DATA.rows as Row[]) {
  const m = String(r.metric || '');
  if (!m || !r.metric_value || !r.score) continue;
  (SCORE_PAIRS[m] ||= []).push([r.metric_value, r.score]);
}
for (const m of Object.keys(SCORE_PAIRS)) SCORE_PAIRS[m].sort((a, b) => a[0] - b[0]);

function scoreForMetric(metric: string, value: number): number | null {
  const pairs = SCORE_PAIRS[metric];
  if (!pairs || !pairs.length || !value) return null;
  const lo = pairs[0];
  const hi = pairs[pairs.length - 1];
  if (value <= lo[0]) return lo[1];
  if (value >= hi[0]) return hi[1];
  for (let i = 1; i < pairs.length; i++) {
    const [v1, s1] = pairs[i - 1];
    const [v2, s2] = pairs[i];
    if (value <= v2) {
      const t = (Math.log(value) - Math.log(v1)) / (Math.log(v2) - Math.log(v1) || 1);
      return Math.round((s1 + t * (s2 - s1)) * 10) / 10;
    }
  }
  return hi[1];
}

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
  const raw = Number(e.score || 0);
  const metricName = String(e.metric || 'Editor entry');
  // Interpolated when the metric has scored rows to read from; otherwise the
  // value is kept as given (an editor's own 0-100 score).
  const score = scoreForMetric(metricName, raw) ?? (raw > 100 ? 100 : raw);
  MANUAL_ROWS.push({
    name: decodeEntities(String(e.name || host)),
    url: u,
    domain: String(e.domain || host),
    date: String(e.date || new Date().toISOString().slice(0, 10)),
    category: String(e.category || 'other'),
    pricing: String(e.pricing || 'unknown'),
    metric: metricName,
    metric_value: raw || score,
    source: String(e.source || 'NaukriQ'),
    // The thread or repo the launch was announced on, when the entry names one.
    // Falling back to the product URL made "Announced on: Show HN" link at the
    // product's own site instead of the Hacker News thread.
    source_url: String(e.source_url || u),
    desc: decodeEntities(String(e.desc || '')),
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

// Hand-written category overrides, keyed by domain. A launch filed under the wrong
// category is a data fix, not a scrape problem, so it lives here and survives a re-scrape.
function loadCategoryOverrides(): Record<string, string> {
  for (const dir of ['data', 'site', '.']) {
    const file = path.join(process.cwd(), dir, 'overrides.json');
    if (!fs.existsSync(file)) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      const c = raw && raw.categories;
      if (c && typeof c === 'object') return c as Record<string, string>;
    } catch {
      // fall through to the next location
    }
  }
  return {};
}
const CATEGORY_OVERRIDES = loadCategoryOverrides();

// Hand-written name overrides, keyed by domain. Two different launches can carry the
// same product name; a clearer name beats merging two different products into one.
function loadNameOverrides(): Record<string, string> {
  for (const dir of ['data', 'site', '.']) {
    const file = path.join(process.cwd(), dir, 'overrides.json');
    if (!fs.existsSync(file)) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      const n = raw && raw.names;
      if (n && typeof n === 'object') return n as Record<string, string>;
    } catch {
      // fall through to the next location
    }
  }
  return {};
}
const NAME_OVERRIDES = loadNameOverrides();

// Longer, hand-written bodies for launch pages, keyed by slug. Applied at build
// time so a re-scrape of the source data cannot wipe them.
type BodyEntry = { content: string; related?: { name: string; slug: string }[] };

function loadBodies(): Record<string, BodyEntry> {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'overrides.json'), 'utf8'));
    const out: Record<string, BodyEntry> = {};
    for (const [slug, v] of Object.entries((raw.bodies || {}) as Record<string, unknown>)) {
      if (typeof v === 'string') out[slug] = { content: v };
      else if (v && typeof v === 'object') out[slug] = v as BodyEntry;
    }
    return out;
  } catch {
    return {};
  }
}

// The written bodies end with a plain "Related launches in the same category:
// A, B, C." line. The page renders those as real links instead, so the plain
// sentence is dropped here to keep the text from saying it twice.
function splitBody(content: string): string {
  return String(content || '')
    .replace(/\s*Related launches in[^:]*:[\s\S]*$/i, '')
    .trim();
}
const BODY_OVERRIDES = loadBodies();

// Slugs and traction order must match the previous build exactly, or URLs break.
// Feed text sometimes carries raw HTML (<p>, &amp;). Strip it once, here, so no
// page ever renders markup from a source as literal text.
function plainText(v: string): string {
  return String(v || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const SHOTS = (() => {
  try {
    return new Set(
      fs.readdirSync(path.join(process.cwd(), 'public', 'shots-w'))
        .filter((f) => f.endsWith('.webp'))
        .map((f) => f.slice(0, -5))
    );
  } catch {
    return new Set<string>();
  }
})();

const used = new Map<string, string>();
export const ROWS: Row[] = [...(DATA.rows as Row[]), ...MANUAL_ROWS].map((r) => {
  // A row may pin its slug. That lets a display name be cleaned up later
  // without moving a URL that is already live and indexed.
  // A pinned slug is deliberate (it can be shorter or longer than the auto one), so
  // it is used as written. Only generated slugs get the word-boundary cut.
  let base = r.slug ? String(r.slug) : slugify(r.name);
  if (base.length < 4 || used.has(base)) base = slugify(r.domain);
  let s = base;
  let n = 2;
  while (used.has(s)) {
    s = `${base}-${n}`;
    n += 1;
  }
  used.set(s, r.domain);
  const curated = DESC_OVERRIDES[s];
  const body = BODY_OVERRIDES[s];
  const catOverride = CATEGORY_OVERRIDES[String(r.domain)];
  const nameOverride = NAME_OVERRIDES[String(r.domain)];
  return {
    ...r,
    category: catOverride && CATNAME[catOverride] ? catOverride : r.category,
    name: nameOverride ? nameOverride : plainText(r.name),
    slug: s,
    trank: 0,
    desc: curated ? curated : plainText(r.desc),
    body: body ? splitBody(body.content) : '',
    hasShot: SHOTS.has(s),
    related: body && Array.isArray(body.related) ? body.related : [],
  };
});

// Related-launch links only ever point at pages that exist in this build, and
// never at the page itself.
const SLUG_SET = new Set(ROWS.map((r) => r.slug));
for (const r of ROWS) {
  const keep: { name: string; slug: string }[] = [];
  const seenRel = new Set<string>([r.slug]);
  for (const x of r.related || []) {
    if (!x || !SLUG_SET.has(x.slug) || seenRel.has(x.slug)) continue;
    seenRel.add(x.slug);
    keep.push({ name: x.name, slug: x.slug });
  }
  r.related = keep;
}

export const SRC_SLUG: Record<string, string> = {
  'Show HN': 'show-hn',
  'Launch HN': 'launch-hn',
  'auto: hacker news': 'show-hn',
  Lobsters: 'lobsters',
  'auto: lobsters': 'lobsters',
  'toolhype.dev': 'toolhype',
  GitHub: 'github',
  'auto: github': 'github',
};

// Entries collected by the scheduled script carry an internal "auto: " prefix.
// Readers see the plain source name; the raw string stays the lookup key.
const SRC_DISPLAY: Record<string, string> = {
  'auto: hacker news': 'Show HN',
  'auto: lobsters': 'Lobsters',
  'auto: github': 'GitHub',
};
export const sourceLabel = (s: string): string => SRC_DISPLAY[s] || s;

// Score = percentile within the launch's own source platform (Show HN, GitHub,
// Lobsters, Launch HN, toolhype). A raw count is only comparable inside its source:
// 37 Lobsters points and 79,061 GitHub stars are both "top of their platform".
// Group by the platform a reader sees, not by the raw string: recovered rows carry an
// "auto: " prefix ("auto: hacker news") and have to be scored in the same pool as their
// plain siblings, otherwise a handful of rows get a percentile within a handful of rows
// and the "percentile within its own platform" claim on the page turns false. Launch HN
// keeps its own group: the footer lists it apart and its point counts are far lower.
// Zero is a real platform number (a launch on 0 Lobsters points), so it must not be
// read as "no score": only an editor entry or a missing metric has no platform score.
export function hasPlatformScore(r: Row): boolean {
  return !!r.metric && r.metric !== 'Editor entry' && typeof r.metric_value === 'number';
}

const PCT_GROUPS: Record<string, Row[]> = {};
for (const r of ROWS) {
  if (!hasPlatformScore(r)) continue;
  const platform = SRC_SLUG[r.source] || r.source;
  (PCT_GROUPS[platform] ||= []).push(r);
}
for (const group of Object.values(PCT_GROUPS)) {
  const n = group.length;
  for (const r of group) {
    const below = group.filter((x) => x.metric_value < r.metric_value).length;
    const equal = group.filter((x) => x.metric_value === r.metric_value).length;
    r.score = Math.round(((below + equal / 2) / n) * 1000) / 10;
  }
}

// Traction order: score desc, then the earlier launch date first on ties (matches the previous build exactly).
const byTraction = [...ROWS].sort((a, b) => b.score - a.score || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
byTraction.forEach((r, i) => {
  r.trank = i + 1;
});
// "Data updated" is the newest launch we actually carry, not just the feed
// file's own stamp: a launch added by the daily collector moves it even when
// data.json's updated field lags behind.
export const UPDATED: string = (() => {
  const newest = ROWS.reduce((m, r) => (String(r.date) > m ? String(r.date) : m), DATA_UPDATED);
  return newest || DATA_UPDATED;
})();

export const ORDER: Row[] = byTraction;

// Rank neighbours, so every launch page links to the one just above and just
// below it in traction order. That chains all launch pages together and gives
// crawlers a path into pages that no listing page happens to surface.
// Only the strongest slice of launch pages stays indexable. The rest are thin
// (~150 words) and dilute crawl budget, so they get noindex,follow and stay out of
// the sitemap while remaining reachable for readers.
export const INDEX_CUTOFF = 100;
// Every launch page is indexable and listed in the sitemap. The earlier split
// (top 100 indexable, the rest noindex and out of the sitemap) was reversed on
// 13 Dec: a page that is noindex cannot be submitted through a sitemap, and the
// launch detail pages are the directory's core inventory. INDEX_CUTOFF stays so
// the earlier tiers (S/A/B) and any future split still have a reference point.
export const INDEXABLE = new Set(ORDER.map((r) => r.slug));

export const NEIGHBOURS: Record<string, { prev: Row | null; next: Row | null }> = {};
for (let i = 0; i < ORDER.length; i += 1) {
  NEIGHBOURS[ORDER[i].slug] = { prev: ORDER[i - 1] || null, next: ORDER[i + 1] || null };
}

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
  if (!hasPlatformScore(r)) return 'listed by the editors, no platform score';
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
  // Nothing was cut, so nothing should be elided: a stored description that
  // simply lacks a full stop is not a truncated one, and a trailing ellipsis
  // here ends up in the meta description that search engines show.
  if (d.length <= limit) return /[.!?]$/.test(d) ? d : `${d}.`;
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
// Baseline of every launch's platform score, so a later build can show change
// without inventing a history it never stored. The file is data/rank-snapshot.json.
type SnapshotFile = { taken_at?: string; rows?: Record<string, { metric?: string; value?: number; score?: number; trank?: number }> };
function loadSnapshot(): { takenAt: string; rows: Record<string, { value: number }> } {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'rank-snapshot.json'), 'utf8')) as SnapshotFile;
    const rows: Record<string, { value: number }> = {};
    for (const [slug, v] of Object.entries(raw.rows || {})) {
      if (v && typeof v.value === 'number') rows[slug] = { value: v.value };
    }
    return { takenAt: raw.taken_at || '', rows };
  } catch {
    return { takenAt: '', rows: {} };
  }
}
const SNAPSHOT = loadSnapshot();
export const SNAPSHOT_TAKEN_AT = SNAPSHOT.takenAt;

// Change in the platform's own count since the baseline snapshot. Null when the
// snapshot has no entry for this launch, so the page can print a dash instead of
// a number it cannot support.
export function scoreChange(r: Row): number | null {
  const base = SNAPSHOT.rows[r.slug];
  if (!base) return null;
  return r.metric_value - base.value;
}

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

// A listing page needs at least this many launches before it is worth indexing.
// Below the threshold the page is thin: a handful of items on a page of its own,
// which is exactly what makes a young site look low quality to Google. The set is
// computed from the data on every build, so a page stops being noindex by itself the
// moment it reaches the threshold, and nobody has to remember to switch it back.
export const MIN_INDEX_LAUNCHES = 8;
export const THIN_PATHS: Set<string> = (() => {
  const thin = new Set<string>();
  const check = (n: number, path: string) => {
    if (n < MIN_INDEX_LAUNCHES) thin.add(path);
  };
  for (const [cat] of CATS) {
    check(ORDER.filter((r) => r.category === cat).length, `/category/${cat}/`);
    check(FREE_ROWS.filter((r) => r.category === cat).length, `/category/${cat}/free/`);
    for (const m of MONTHS) check((BY_MONTH[m] || []).filter((r) => r.category === cat).length, `/category/${cat}/${m}/`);
  }
  for (const m of MONTHS) check((BY_MONTH[m] || []).length, `/month/${m}/`);
  for (const d of DAYS) check((BY_DAY[d] || []).length, `/day/${d}/`);
  return thin;
})();
export const isThinPath = (path: string): boolean => THIN_PATHS.has(path);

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

// Price badge. The launch copy sometimes states a price while the structured field is
// unknown; show that price instead of contradicting the copy with "not stated".
export function pricingLabel(r: Row): string {
  if (PRICING[r.pricing]) return PRICING[r.pricing];
  const m = (r.desc || '').match(/\$\s?\d[\d,]*(?:\.\d+)?/);
  return m ? `Priced at ${m[0].replace(/\s/g, '')}` : 'Pricing not stated';
}

// The 0-100 score is the primary number everywhere a ranking is listed.
export function scoreText(r: Row): string {
  return `${Math.floor(r.score || 0)}/100`;
}

export function rowLabel(r: Row): { name: string; domain: string | null } {
  return NAME_COUNT[r.name] === 1 ? { name: r.name, domain: null } : { name: r.name, domain: r.domain };
}

export function metaLine(r: Row, showCat = true): string {
  const cat = showCat ? `${CATNAME[r.category] || 'Other'} \u00b7 ` : '';
  const price = pricingLabel(r);
  const tranco = r.traffic && !r.hosted_on ? ` \u00b7 Tranco #${r.traffic.toLocaleString('en-US')}` : '';
  return `${cat}${metricLabel(r)} \u00b7 ${price}${tranco}`;
}
