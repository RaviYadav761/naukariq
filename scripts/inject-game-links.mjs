// Adds a "more like this" block to every game page, pointing at the /free/ category
// lists that contain that game. The game pages come from the games deployer and are
// replaced wholesale by each batch, so this runs on every build and rewrites its own
// block (marked with nq-more) instead of editing anything the deployer owns.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const games = JSON.parse(fs.readFileSync(path.join(root, 'public', 'games', 'games.json'), 'utf8')).games;
const pages = JSON.parse(fs.readFileSync(path.join(root, 'data', 'seo-pages.json'), 'utf8'));

const termsOf = (g) => (g.searchTerms || []).join(' ').toLowerCase();
const tagsOf = (g) => g.tags || [];

function matches(page, g) {
  const f = page.filter;
  if (f.kind === 'category') return g.category === f.value;
  if (f.kind === 'terms') return f.values.some((w) => termsOf(g).includes(w));
  if (f.kind === 'categories') return f.values.includes(g.category);
  if (f.kind === 'tags') return tagsOf(g).some((t) => f.values.includes(t));
  return f.categories.includes(g.category) && f.terms.some((w) => termsOf(g).includes(w));
}

const counts = new Map();
for (const p of pages) counts.set(p.slug, games.filter((g) => matches(p, g)).length);

const MARK = /<!-- nq-more -->[\s\S]*?<!-- \/nq-more -->\n?/;
let written = 0;
let skipped = 0;

for (const g of games) {
  const file = path.join(root, 'public', 'games', g.slug, 'index.html');
  if (!fs.existsSync(file)) { skipped += 1; continue; }
  const lists = pages.filter((p) => matches(p, g)).slice(0, 4);
  let html = fs.readFileSync(file, 'utf8').replace(MARK, '');
  if (!lists.length) { fs.writeFileSync(file, html); skipped += 1; continue; }
  const items = lists.map((p) => `<li><a href="/free/${p.slug}/">${p.label} (${counts.get(p.slug)})</a></li>`).join('');
  const style =
    '<style>.nq-more{margin:2rem 0 1rem;padding-top:1rem;border-top:1px solid rgba(128,128,128,.3)}' +
    '.nq-more h3{margin:0 0 .6rem;font-size:1rem}.nq-more ul{list-style:none;padding:0;margin:0;display:flex;flex-wrap:wrap;gap:.5rem}' +
    '.nq-more a{display:inline-block;padding:.5rem .8rem;border:1px solid rgba(128,128,128,.35);border-radius:999px;text-decoration:none;font-size:.85rem}</style>';
  const block = `<!-- nq-more -->\n<section class="nq-more">${style}<h3>More free games like this</h3><ul>${items}<li><a href="/games/">All ${games.length} browser games</a></li></ul></section>\n<!-- /nq-more -->\n`;
  const at = html.lastIndexOf('</main>');
  html = at === -1 ? html.replace('</body>', block + '</body>') : html.slice(0, at) + block + html.slice(at);
  fs.writeFileSync(file, html);
  written += 1;
}
// The hub is a static page owned by the games deployer, so its hreflang pair with the
// Hindi free-games page is written here too, the same way.
const hub = path.join(root, 'public', 'games', 'index.html');
if (fs.existsSync(hub)) {
  const tag = '<link rel="alternate" hreflang="hi" href="https://naukriq.me/hi/free-games/" />';
  let html = fs.readFileSync(hub, 'utf8');
  if (!html.includes('hreflang="hi"')) {
    html = html.replace('</head>', tag + '\n</head>');
    fs.writeFileSync(hub, html);
  }
}

console.log(`game links: ${written} pages updated, ${skipped} skipped`);
