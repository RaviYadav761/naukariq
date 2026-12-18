// Runs after `next build`: writes sitemap.xml, robots.txt, ads.txt and feed.xml into out/,
// and copies vercel.json so a zip deploy of out/ carries the redirects and headers.
import fs from 'node:fs';
import path from 'node:path';
import {
  ADSENSE_PUB, API_ROWS, CATNAME, DOMAIN, INDEXABLE, ROWS, THIN_PATHS, TODAY, UPDATED, ORDER, metricLabel, prettyDate, shortDesc,
} from '../lib/data.ts';

const OUT = path.join(process.cwd(), 'out');
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

const files = walk(OUT);
const pages = files
  .filter((f) => f.endsWith('index.html'))
  .map((f) => '/' + path.relative(OUT, path.dirname(f)).split(path.sep).join('/') + '/')
  .map((p) => (p === '//' ? '/' : p))
  // The raw game builds under /play/<slug>/game/ are bare iframes, not pages of
  // the site: keep them out of the sitemap so only the /play/ pages are indexed.
  .filter((p) => !/^\/play\/[^/]+\/game\/$/.test(p))
  .filter((p) => p !== '/admin761/' && p !== '/admin/' && p !== '/404/' && p !== '/404.html/')
  // the clips page lives on a private path that is shared only with its owner:
  // noindex, no nav link, and never in the sitemap under any of its names.
  .filter((p) => !/^\/clips(-[^/]+)?\/$/.test(p))
  .filter((p) => !p.startsWith('/r/'))
  // These four pages exist only to redirect: /new/ and /this-week/ and /this-month/
  // forward to /latest/ (two of them with a range query), and /privacy/ forwards to
  // /privacy-policy/. A sitemap entry that answers 301 tells Google nothing, and the
  // destinations are already listed, so they stay out.
  .filter((p) => !['/new/', '/privacy/', '/this-week/', '/this-month/'].includes(p))
  // tail launch pages are noindex, so they stay out of the sitemap too. The
  // /site/ hub and /site/page/<n>/ are not launch pages and always stay in.
  .filter((p) => {
    const m = p.match(/^\/site\/([^/]+)\/$/);
    return !m || INDEXABLE.has(m[1]);
  })
  // Thin listing pages (fewer than MIN_INDEX_LAUNCHES launches) carry noindex on the
  // page itself, so they stay out of the sitemap too. The page and the sitemap read
  // the same set from lib/data.ts, so the two cannot drift apart, and a page clears
  // itself out of it as soon as it has enough launches.
  .filter((p) => !THIN_PATHS.has(p));

// Public mini-games are shipped as static files, outside Next's app routes. Include
// the dedicated game sitemap in the generated site sitemap too, so sitemap.xml
// always covers every game even if the public directory is not part of the walk.
const gameCatalogPath = path.join(process.cwd(), 'public', 'games', 'games.json');
const gameSitemapPath = path.join(process.cwd(), 'public', 'games', 'sitemap-games.xml');
const gameCatalog = JSON.parse(fs.readFileSync(gameCatalogPath, 'utf8'));
const gameList = Array.isArray(gameCatalog.games) ? gameCatalog.games : [];

// Games delisted as duplicates stay online (old links keep working) but must not be
// advertised in the sitemap; the page itself carries noindex.
let delistedSlugs = [];
try {
  delistedSlugs = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'delisted.json'), 'utf8')).map((d) => d.slug);
} catch {
  delistedSlugs = [];
}
if (Number(gameCatalog.count) !== gameList.length) {
  throw new Error(`games.json count mismatch: ${gameCatalog.count} vs ${gameList.length} entries`);
}
const expectedGamePaths = new Set(['/games/', ...gameList.map((game) => `/games/${game.slug}/`)]);
const gameSitemapXml = fs.readFileSync(gameSitemapPath, 'utf8');
const gameLocs = [...gameSitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
const gameDomain = DOMAIN.replace(/\/$/, '');
const gamePaths = gameLocs.map((url) => {
  if (!url.startsWith(`${gameDomain}/games/`)) {
    throw new Error(`Unexpected game sitemap URL host/path: ${url}`);
  }
  const pathname = url.slice(gameDomain.length);
  if (pathname !== '/games/' && !/^\/games\/[a-z0-9-]+\/$/.test(pathname)) {
    throw new Error(`Invalid game sitemap path: ${pathname}`);
  }
  return pathname;
});
const actualGamePaths = new Set(gamePaths);
if (actualGamePaths.size !== gamePaths.length || actualGamePaths.size !== expectedGamePaths.size ||
    [...expectedGamePaths].some((p) => !actualGamePaths.has(p))) {
  throw new Error(`games sitemap/catalog mismatch: ${actualGamePaths.size} sitemap URLs vs ${expectedGamePaths.size} expected`);
}
const allPages = new Set(pages);
for (const slug of delistedSlugs) allPages.delete(`/games/${slug}/`);
for (const gamePath of gamePaths) allPages.add(gamePath);
pages.splice(0, pages.length, ...allPages);

function priority(p) {
  if (p === '/') return '1.0';
  if (p === '/latest/' || p === '/new/' || p === '/this-week/' || p === '/this-month/') return '0.9';
  if (p === '/top/' || p === '/tiers/') return '0.8';
  if (p === '/about/') return '0.5';
  if (p === '/contact/') return '0.3';
  if (p === '/privacy/') return '0.2';
  if (p === '/search/') return '0.4';
  if (p === '/apis/' || p === '/apis/free-no-signup/') return '0.9';
  if (p === '/site/' || p === '/category/' || p === '/month/' || p === '/from/') return '0.9';
  if (/^\/site\/page\//.test(p)) return '0.5';
  if (p === '/compare/') return '0.5';
  if (p === '/free/' || p === '/day/' || p === '/use/') return '0.6';
  if (p === '/use/') return '0.6';
  if (/^\/site\//.test(p)) return '0.6';
  if (/^\/category\/[^/]+\/$/.test(p)) return '0.8';
  if (/^\/category\//.test(p)) return '0.6';
  if (/^\/apis\/[^/]+\/$/.test(p)) return '0.8';
  if (/^\/compare\//.test(p)) return '0.5';
  if (/^\/month\//.test(p)) return '0.7';
  if (/^\/use\//.test(p)) return '0.7';
  if (/^\/from\//.test(p)) return '0.6';
  if (/^\/day\//.test(p)) return '0.6';
  return '0.5';
}

// sitemap
// lastmod per page: a launch page last changed when the launch was added, a day
// page when that day ended, everything else changes with this build. A frozen
// lastmod tells Google nothing new happened, which is the main reason a fresh
// sitemap gets ignored.
const slugDate = new Map(ROWS.map((r) => [r.slug, r.date]));
function lastmodFor(p) {
  const site = p.match(/^\/site\/([^/]+)\/$/);
  if (site) return slugDate.get(site[1]) || TODAY;
  const day = p.match(/^\/day\/(\d{4}-\d{2}-\d{2})\/$/);
  if (day) return day[1];
  const month = p.match(/^\/month\/(\d{4}-\d{2})\/$/);
  if (month) {
    const inMonth = ROWS.filter((r) => String(r.date).startsWith(month[1])).map((r) => r.date).sort();
    return inMonth.length ? inMonth[inMonth.length - 1] : TODAY;
  }
  if (/^\/tools\//.test(p)) return UPDATED || TODAY;
  return TODAY;
}
const urls = pages.sort((a, b) => a.localeCompare(b));
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map((p) => `<url><loc>${DOMAIN}${p}</loc><lastmod>${lastmodFor(p)}</lastmod><priority>${priority(p)}</priority></url>`),
  '</urlset>',
].join('\n');
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sitemap);

// robots + ads.txt
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin761/\nDisallow: /admin/\n\nSitemap: ${DOMAIN}/sitemap.xml\n`);
if (ADSENSE_PUB) {
  fs.writeFileSync(path.join(OUT, '9f2c7a41d8b34e6a9c0f5d7e2b18a643.txt'), '9f2c7a41d8b34e6a9c0f5d7e2b18a643\n');
fs.writeFileSync(path.join(OUT, 'ads.txt'), `google.com, ${ADSENSE_PUB.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
}

// atom feed: the 50 newest launches
const newest = [...ROWS].sort((a, b) => (a.date === b.date ? a.trank - b.trank : a.date < b.date ? 1 : -1)).slice(0, 50);
const entries = newest.map((r) => `  <entry>
    <title>${esc(r.name)}: ${esc(shortDesc(r, 90))}</title>
    <link rel="alternate" href="${DOMAIN}/site/${r.slug}/"/>
    <id>${DOMAIN}/site/${r.slug}/</id>
    <updated>${r.date}T00:00:00+05:30</updated>
    <summary>${esc(shortDesc(r, 200))} (${esc(metricLabel(r))}, launched ${esc(prettyDate(r.date))}.)</summary>
    <category term="${esc(CATNAME[r.category] || 'Other')}"/>
  </entry>`).join('\n');
const feed = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>NaukriQ: new launches, ranked by traction</title>
  <subtitle>${esc(`${ROWS.length} newly launched websites and tools, ordered by launch traction.`)}</subtitle>
  <link rel="alternate" type="text/html" href="${DOMAIN}/"/>
  <link rel="self" type="application/atom+xml" href="${DOMAIN}/feed.xml"/>
  <id>${DOMAIN}/</id>
  <updated>${UPDATED || TODAY}T00:00:00+05:30</updated>
  <author><name>NaukriQ</name><uri>${DOMAIN}/</uri></author>
${entries}
</feed>
`;
fs.writeFileSync(path.join(OUT, 'feed.xml'), feed);

// carry the redirects/headers config into the deployed folder as well.
// crons are dropped from the copy: a static zip deploy has no functions to call.
// The deployed folder carries vercel.json with its crons entry, so a static
// upload of out/ still registers the daily cron.
const vercel = path.join(process.cwd(), 'vercel.json');
if (fs.existsSync(vercel)) fs.copyFileSync(vercel, path.join(OUT, 'vercel.json'));

// serverless functions ride along inside the deployed folder: Vercel turns a
// root-level api/ directory into functions, so /api/daily-refresh and /api/health
// work on a static upload too, not only on a git build.
const apiDir = path.join(process.cwd(), 'api');
if (fs.existsSync(apiDir)) {
  fs.mkdirSync(path.join(OUT, 'api'), { recursive: true });
  for (const f of fs.readdirSync(apiDir)) {
    if (f.endsWith('.js')) fs.copyFileSync(path.join(apiDir, f), path.join(OUT, 'api', f));
  }
}

// publish every auto-collected entry so the next build can carry it forward
// (Vercel builds start clean; see the carry-forward step in auto-launch.mjs)
const manualFiles = ['site/manual.json', 'content/manual.json', 'data/manual.json']
  .map((f) => path.join(process.cwd(), f))
  .filter((f) => fs.existsSync(f));
const autoEntries = [];
const seenAuto = new Set();
for (const f of manualFiles) {
  let parsed = { entries: [] };
  try {
    parsed = JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    continue;
  }
  for (const e of parsed.entries || []) {
    if (!String(e.source || '').startsWith('auto')) continue;
    const u = String(e.url || '').trim().replace(/\/$/, '').toLowerCase();
    if (!u || seenAuto.has(u)) continue;
    seenAuto.add(u);
    autoEntries.push(e);
  }
}
fs.writeFileSync(
  path.join(OUT, 'collected.json'),
  `${JSON.stringify({ generated_at: new Date().toISOString(), count: autoEntries.length, entries: autoEntries }, null, 1)}\n`,
);

// Channel entry pages: /r/<channel>/ sends a visitor to the home page and gives
// Web Analytics a distinct path to count, so referral channels stay measurable on
// the free plan (UTM breakdown is a paid feature). noindex, and never in the sitemap.
const CHANNELS = ['linkedin', 'quora', 'pinterest', 'reddit', 'telegram', 'x', 'instagram', 'facebook', 'whatsapp', 'hackernews'];
for (const ch of CHANNELS) {
  const dir = path.join(OUT, 'r', ch);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>NaukriQ</title>
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="refresh" content="0; url=/">
<link rel="canonical" href="${DOMAIN}/">
<script>location.replace('/')</script>
</head><body><p>Opening <a href="/">NaukriQ</a>.</p></body></html>
`,
  );
}

// build stamp: /build-info.json lets the cron health endpoint report how old the
// live build is without any database.
// commit/branch let a deploy be matched to the exact commit that produced it, so a
// deploy-versus-build mismatch is one request away instead of a guess.
const commit =
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.GITHUB_SHA ||
  process.env.CF_PAGES_COMMIT_SHA ||
  '';
const buildInfo = {
  built_at: new Date().toISOString(),
  commit,
  commit_short: commit ? commit.slice(0, 7) : '',
  branch: process.env.VERCEL_GIT_COMMIT_REF || process.env.GITHUB_REF_NAME || '',
  site: 'naukriq.me',
  pages: pages.length,
  launches: ROWS.length,
  launches_indexable: pages.filter((p) => /^\/site\/[^/]+\/$/.test(p) && p !== '/site/').length,
  apis: pages.filter((p) => p.startsWith('/apis/')).length,
  sitemap_urls: urls.length,
  data_updated: UPDATED,
};
fs.writeFileSync(path.join(OUT, 'build-info.json'), `${JSON.stringify(buildInfo, null, 2)}\n`);

// sanity: every launch and api page exists as a file
const missing = [];
for (const r of ROWS) if (!fs.existsSync(path.join(OUT, 'site', r.slug, 'index.html'))) missing.push(`/site/${r.slug}/`);
for (const a of API_ROWS) if (!fs.existsSync(path.join(OUT, 'apis', a.slug, 'index.html'))) missing.push(`/apis/${a.slug}/`);
for (const route of gamePaths) if (!fs.existsSync(path.join(OUT, route.slice(1), 'index.html'))) missing.push(route);

// IndexNow ping, from inside the build: every deploy tells the engines what changed.
// Only runs on a real deploy build (Vercel sets VERCEL=1) so a local build does not
// announce pages that are not live yet. A failure here never fails the build.
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || '9f2c7a41d8b34e6a9c0f5d7e2b18a643';
async function pingIndexNow() {
  const cutoff = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
  const changed = urls.filter((p) => lastmodFor(p) >= cutoff).map((p) => `${DOMAIN}${p}`);
  if (!changed.length) {
    console.log('indexnow: nothing changed in the last 2 days');
    return;
  }
  if (process.env.INDEXNOW_DRY === '1') {
    console.log(`indexnow: dry run, would send ${changed.length} urls`);
    return;
  }
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: 'naukriq.me',
      key: INDEXNOW_KEY,
      keyLocation: `${DOMAIN}/${INDEXNOW_KEY}.txt`,
      urlList: changed.slice(0, 10000),
    }),
  });
  const text = res.ok ? 'accepted' : (await res.text()).slice(0, 200);
  console.log(`indexnow: ${res.status} ${text} (${changed.length} urls)`);
}
if (process.env.VERCEL || process.env.INDEXNOW_PING === '1' || process.env.INDEXNOW_DRY === '1') {
  try {
    await pingIndexNow();
  } catch (e) {
    console.log(`indexnow: skipped (${e && e.message ? e.message : e})`);
  }
}

console.log(JSON.stringify({
  html_pages: pages.length,
  sitemap_urls: urls.length,
  feed_entries: entries.length ? newest.length : 0,
  missing_pages: missing.slice(0, 10),
  missing_count: missing.length,
  top_three: ORDER.slice(0, 3).map((r) => `${r.trank}. ${r.name}`),
}, null, 1));
