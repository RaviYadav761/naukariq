// Keeps one game per duplicate pair. The dropped page stays online (old links keep
// working) but gets noindex, leaves the hub, the catalogue and the games sitemap.
// Runs on every build: a new games batch restores its own catalogue, so the delist
// has to be re-applied each time.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const delisted = JSON.parse(fs.readFileSync(path.join(root, 'data', 'delisted.json'), 'utf8'));
const slugs = delisted.map((d) => d.slug);
const gamesPath = path.join(root, 'public', 'games', 'games.json');
const catalog = JSON.parse(fs.readFileSync(gamesPath, 'utf8'));

const before = catalog.games.length;
catalog.games = catalog.games.filter((g) => !slugs.includes(g.slug));
catalog.count = catalog.games.length;
fs.writeFileSync(gamesPath, JSON.stringify(catalog, null, 2));
const after = catalog.games.length;

const sitemapPath = path.join(root, 'public', 'games', 'sitemap-games.xml');
if (fs.existsSync(sitemapPath)) {
  let xml = fs.readFileSync(sitemapPath, 'utf8');
  for (const slug of slugs) {
    xml = xml.replace(new RegExp('\\s*<url>\\s*<loc>[^<]*/games/' + slug + '/</loc>[\\s\\S]*?</url>', 'g'), '');
  }
  fs.writeFileSync(sitemapPath, xml);
}

const hubPath = path.join(root, 'public', 'games', 'index.html');
if (fs.existsSync(hubPath)) {
  let html = fs.readFileSync(hubPath, 'utf8');
  for (const slug of slugs) {
    html = html.replace(new RegExp('\\s*<a class="gcard" href="/games/' + slug + '/"[\\s\\S]*?</a>', 'g'), '');
  }
  // the ItemList JSON-LD carries every game too: cut the object that names the URL
  for (const slug of slugs) {
    const needle = `"url":"https://naukriq.me/games/${slug}/"`;
    let at = html.indexOf(needle);
    while (at !== -1) {
      const start = html.lastIndexOf('{', at);
      const end = html.indexOf('}', at) + 1;
      let from = start;
      let to = end;
      if (html[to] === ',') to += 1;
      else if (html[from - 1] === ',') from -= 1;
      html = html.slice(0, from) + html.slice(to);
      at = html.indexOf(needle);
    }
  }
  const cards = [...html.matchAll(/<a class="gcard"[^>]*data-cat="([^"]+)"/g)].map((m) => m[1]);
  html = html.replace(/(<p class="count" id="count">Showing )\d+( games<\/p>)/, `$1${cards.length}$2`);
  html = html.replace(/<button class="chip" data-cat="([^"]+)">([^<]*)<span class="n">\d+<\/span><\/button>/g, (all, cat, label) => {
    const n = cards.filter((c) => c === cat).length;
    return `<button class="chip" data-cat="${cat}">${label}<span class="n">${n}</span></button>`;
  });
  fs.writeFileSync(hubPath, html);
}

for (const slug of slugs) {
  const file = path.join(root, 'public', 'games', slug, 'index.html');
  if (!fs.existsSync(file)) continue;
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('name="robots"')) continue;
  html = html.replace('</head>', '<meta name="robots" content="noindex, follow" />\n</head>');
  fs.writeFileSync(file, html);
}

console.log(`delist: ${before} -> ${after} games, ${slugs.length} pages set to noindex`);
