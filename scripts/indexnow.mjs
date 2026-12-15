// Pings IndexNow (Bing, Yandex and the other engines that accept it) with the
// URLs in out/sitemap.xml. Google does not use IndexNow, so this is only a
// faster discovery path for the engines that do.
//
//   node scripts/indexnow.mjs            # ping the URLs changed in the last 2 days
//   node scripts/indexnow.mjs --all      # ping every URL in the sitemap
//   node scripts/indexnow.mjs --dry-run  # print what would be sent
//
// Safe to run after every deploy: the key file lives at the site root, so the
// engines can verify the request came from the site owner.
import fs from 'node:fs';
import path from 'node:path';

const KEY = '9f2c7a41d8b34e6a9c0f5d7e2b18a643';
const HOST = 'naukriq.me';
const args = process.argv.slice(2);
const ALL = args.includes('--all');
const DRY = args.includes('--dry-run');

const sitemapPath = path.join(process.cwd(), 'out', 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  console.error('out/sitemap.xml not found: build first');
  process.exit(1);
}
const xml = fs.readFileSync(sitemapPath, 'utf8');
const entries = [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => ({ url: m[1], lastmod: m[2] }));

const cutoff = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
const picked = ALL ? entries : entries.filter((e) => e.lastmod >= cutoff);
const urlList = picked.map((e) => e.url);

console.log(`sitemap urls: ${entries.length} | sending: ${urlList.length}${ALL ? ' (all)' : ' (lastmod >= ' + cutoff + ')'}`);
if (!urlList.length) process.exit(0);

const body = { host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList };
if (DRY) {
  console.log(JSON.stringify({ ...body, urlList: urlList.slice(0, 5) }, null, 1));
  process.exit(0);
}

// IndexNow accepts up to 10,000 URLs per request; keep batches small and polite.
for (let i = 0; i < urlList.length; i += 500) {
  const batch = { ...body, urlList: urlList.slice(i, i + 500) };
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(batch),
  });
  console.log(`batch ${i / 500 + 1}: HTTP ${res.status} ${res.statusText}`);
  if (res.status >= 400) console.log((await res.text()).slice(0, 300));
}
