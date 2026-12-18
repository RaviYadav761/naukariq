// Writes /new-games/feed.xml: the games added in the last seven days, newest first.
// A plain Atom feed, because directories and readers use it to find a site for free.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'out', 'new-games');
if (!fs.existsSync(outDir)) {
  console.log('new-games feed: no out/new-games directory, skipped');
  process.exit(0);
}

const games = JSON.parse(fs.readFileSync(path.join(root, 'public', 'games', 'games.json'), 'utf8')).games;
const added = JSON.parse(fs.readFileSync(path.join(root, 'data', 'game-added.json'), 'utf8'));
const HOST = 'https://naukriq.me';
const DAY = 864e5;
const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');
const since = new Date(today.getTime() - 6 * DAY).toISOString().slice(0, 10);

const fresh = games
  .filter((g) => (added[g.slug] || '') >= since)
  .sort((a, b) => ((added[a.slug] || '') === (added[b.slug] || '') ? a.name.localeCompare(b.name) : (added[a.slug] || '') < (added[b.slug] || '') ? 1 : -1))
  .slice(0, 60);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const updated = `${today.toISOString().slice(0, 10)}T06:00:00Z`;

const entries = fresh
  .map(
    (g) => `  <entry>
    <title>${esc(g.name)}</title>
    <link href="${HOST}/games/${g.slug}/" />
    <id>${HOST}/games/${g.slug}/</id>
    <updated>${(added[g.slug] || today.toISOString().slice(0, 10))}T06:00:00Z</updated>
    <category term="${esc(g.category)}" />
    <summary>${esc(g.tagline)}</summary>
  </entry>`,
  )
  .join('\n');

const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>NaukriQ - new browser games</title>
  <subtitle>Games added to naukriq.me in the last seven days</subtitle>
  <link href="${HOST}/new-games/feed.xml" rel="self" />
  <link href="${HOST}/new-games/" />
  <id>${HOST}/new-games/</id>
  <updated>${updated}</updated>
  <author><name>NaukriQ</name></author>
${entries}
</feed>
`;

fs.writeFileSync(path.join(outDir, 'feed.xml'), xml);
console.log(`new-games feed: ${fresh.length} entries`);
