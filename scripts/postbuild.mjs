// Node 20 compatible - Vercel pe Node 20 chalta hai.
// Node 20 compatible - Vercel pe Node 20 chalta hai.
// Runs after `next build`: writes sitemap.xml, robots.txt, ads.txt and feed.xml into out/,
// and copies vercel.json so a zip deploy of out/ carries the redirects and headers.
import fs from 'node:fs';
import path from 'node:path';
import {
  ADSENSE_PUB, API_ROWS, CATNAME, DOMAIN, ROWS, TODAY, UPDATED, ORDER, metricLabel, prettyDate, shortDesc,
} from '../lib/data.runtime.mjs';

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
  // admin, clips and the raw game files are not pages a search engine should index
  .filter((p) => p !== '/admin761/' && p !== '/admin/' && p !== '/clips/' && p !== '/404/' && p !== '/404.html/')
  .filter((p) => !/^\/play\/[^/]+\/game\/$/.test(p));

function priority(p) {
  if (p === '/') return '1.0';
  if (p === '/latest/' || p === '/new/' || p === '/this-week/' || p === '/this-month/') return '0.9';
  if (p === '/top/' || p === '/tiers/') return '0.8';
  if (p === '/about/') return '0.5';
  if (p === '/contact/') return '0.3';
  if (p === '/privacy/') return '0.2';
  if (p === '/search/') return '0.4';
  if (p === '/apis/' || p === '/apis/free-no-signup/') return '0.9';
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
const lastmod = UPDATED || TODAY;
const urls = pages.sort((a, b) => a.localeCompare(b));
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map((p) => `<url><loc>${DOMAIN}${p}</loc><lastmod>${lastmod}</lastmod><priority>${priority(p)}</priority></url>`),
  '</urlset>',
].join('\n');
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), sitemap);

// robots + ads.txt
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin761/\nDisallow: /admin/\nDisallow: /clips/\n\nSitemap: ${DOMAIN}/sitemap.xml\n`);
if (ADSENSE_PUB) {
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

// build-info.json - a small marker any check can read to confirm which build is live.
// It carries the commit Vercel built from, the build time and the counts, so "is the deploy
// through?" is one request instead of a guess.
const commit =
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.GITHUB_SHA ||
  process.env.CF_PAGES_COMMIT_SHA ||
  'unknown';
const buildInfo = {
  site: DOMAIN,
  commit,
  commit_short: String(commit).slice(0, 7),
  branch: process.env.VERCEL_GIT_COMMIT_REF || process.env.GITHUB_REF_NAME || '',
  built_at: new Date().toISOString(),
  environment: process.env.VERCEL_ENV || 'local',
  launches: ROWS.length,
  categories: new Set(ROWS.map((r) => r.category)).size,
  apis: API_ROWS.length,
  pages: pages.length,
  sitemap_urls: urls.length,
  data_updated: UPDATED || TODAY,
};
fs.writeFileSync(path.join(OUT, 'build-info.json'), JSON.stringify(buildInfo, null, 2) + '\n');

// carry the redirects/headers config into the deployed folder as well
const vercel = path.join(process.cwd(), 'vercel.json');
if (fs.existsSync(vercel)) fs.copyFileSync(vercel, path.join(OUT, 'vercel.json'));

// sanity: every launch and api page exists as a file
const missing = [];
for (const r of ROWS) if (!fs.existsSync(path.join(OUT, 'site', r.slug, 'index.html'))) missing.push(`/site/${r.slug}/`);
for (const a of API_ROWS) if (!fs.existsSync(path.join(OUT, 'apis', a.slug, 'index.html'))) missing.push(`/apis/${a.slug}/`);

console.log(JSON.stringify({
  html_pages: pages.length,
  sitemap_urls: urls.length,
  feed_entries: entries.length ? newest.length : 0,
  missing_pages: missing.slice(0, 10),
  missing_count: missing.length,
  top_three: ORDER.slice(0, 3).map((r) => `${r.trank}. ${r.name}`),
}, null, 1));
