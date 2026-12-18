// Submits URLs to IndexNow (Bing, Yandex and the other engines that share it).
// Deliberately NOT part of the build: a network call in a build can fail the deploy.
// Run it by hand after a deploy:
//   node scripts/indexnow.mjs --all                 every URL in the built sitemap
//   node scripts/indexnow.mjs --changed HEAD~1      URLs whose pages changed in a commit
//   node scripts/indexnow.mjs https://naukriq.me/free/io-games/   just these
import fs from 'node:fs';
import path from 'node:path';

const HOST = 'naukriq.me';
const root = process.cwd();

const keyFile = fs.readdirSync(path.join(root, 'public')).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) {
  console.error('no IndexNow key file in public/ (expected a 32 hex character .txt file)');
  process.exit(1);
}
const key = keyFile.replace(/\.txt$/, '');

function sitemapUrls() {
  const file = path.join(root, 'out', 'sitemap.xml');
  if (!fs.existsSync(file)) {
    console.error('out/sitemap.xml not found: run a build first');
    process.exit(1);
  }
  return [...fs.readFileSync(file, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
}

const args = process.argv.slice(2);
let urls;
if (args.includes('--all')) {
  urls = sitemapUrls();
} else if (args[0] === '--changed') {
  const { execSync } = await import('node:child_process');
  const range = args[1] || 'HEAD~1';
  const changed = execSync(`git diff --name-only ${range} HEAD`, { encoding: 'utf8' }).split('\n').filter(Boolean);
  const all = new Set(sitemapUrls());
  urls = [];
  const add = (u) => { if (all.has(u)) urls.push(u); };
  for (const f of changed) {
    if (f.startsWith('public/games/')) {
      add(`https://${HOST}/games/${f.split('/')[2]}/`);
    } else if (f.startsWith('public/play/')) {
      add(`https://${HOST}/play/${f.split('/')[2]}/`);
    } else if (f === 'data/play.json') {
      add(`https://${HOST}/play/`);
    } else if (f === 'data/games.json' || f === 'public/games/games.json') {
      // the catalogue drives the hub, every game page and every list page
      urls = [...all];
      break;
    } else if (f === 'data/seo-pages.json') {
      for (const u of all) if (u.includes('/free/')) urls.push(u);
      add(`https://${HOST}/free/`);
    } else if (f === 'data/games-like.json') {
      for (const u of all) if (u.includes('/games-like/')) urls.push(u);
    } else if (f.startsWith('app/')) {
      const m = f.match(/^app\/(.*)\/page\.tsx$/);
      if (m) add(`https://${HOST}/${m[1] ? m[1] + '/' : ''}`);
    } else if (f.startsWith('data/') || f.startsWith('lib/')) {
      urls = [...all];
      break;
    }
  }
  urls = [...new Set(urls)];
} else {
  urls = args.filter((a) => a.startsWith('http'));
}

if (!urls.length) {
  console.error('nothing to submit: pass --all, --changed <range>, or explicit URLs');
  process.exit(1);
}

const BATCH = 500;
let sent = 0;
for (let i = 0; i < urls.length; i += BATCH) {
  const urlList = urls.slice(i, i + BATCH);
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList }),
  });
  const body = (await res.text()).slice(0, 200);
  console.log(`batch ${i / BATCH + 1}: ${urlList.length} urls -> HTTP ${res.status} ${res.statusText} ${body}`);
  if (res.status !== 200 && res.status !== 202) {
    console.error('stopping: IndexNow did not accept this batch');
    process.exit(1);
  }
  sent += urlList.length;
}
console.log(`submitted ${sent} urls`);
