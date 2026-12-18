// Records the date each game first appeared in the catalogue, so /new-games/ can show
// what arrived this week without a hand-kept list. The date comes from the commit that
// first added the slug to public/games/games.json, read straight out of git history.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
const outFile = path.join(root, 'data', 'game-added.json');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'public', 'games', 'games.json'), 'utf8')).games;
const current = new Set(catalog.map((g) => g.slug));

const known = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : {};

// walk the commits that touched the catalogue, oldest first
const log = execSync('git log --reverse --format=%ad%x09%h --date=short -- public/games/games.json', {
  cwd: root,
  encoding: 'utf8',
})
  .trim()
  .split('\n')
  .filter(Boolean);

const firstSeen = { ...known };
for (const line of log) {
  const [date, hash] = line.split('\t');
  let slugs;
  try {
    const raw = execSync(`git show ${hash}:public/games/games.json`, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    slugs = JSON.parse(raw).games.map((g) => g.slug);
  } catch {
    continue;
  }
  for (const s of slugs) {
    if (!firstSeen[s]) firstSeen[s] = date;
  }
}

// anything the history does not explain (a fresh clone, or a squashed import) counts as today
const today = new Date().toISOString().slice(0, 10);
for (const s of current) if (!firstSeen[s]) firstSeen[s] = today;
// forget slugs that are no longer in the catalogue
for (const s of Object.keys(firstSeen)) if (!current.has(s)) delete firstSeen[s];

fs.writeFileSync(outFile, JSON.stringify(firstSeen, null, 1));
const days = {};
for (const d of Object.values(firstSeen)) days[d] = (days[d] || 0) + 1;
console.log('game-added.json:', Object.keys(firstSeen).length, 'games', days);
