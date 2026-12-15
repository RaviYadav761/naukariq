// Today's cricket fixtures and scores, fetched at build time from TheSportsDB's
// public test key (free, no signup). One request per build. If the feed does not
// answer, data/cricket.json keeps its previous contents and the page falls back to
// cricket headlines from the news feeds plus links to live scorecards.
import fs from 'node:fs';
import path from 'node:path';

const KEY = '123'; // TheSportsDB's documented free test key
const day = new Date().toISOString().slice(0, 10);
const url = `https://www.thesportsdb.com/api/v1/json/${KEY}/eventsday.php?d=${day}&s=Cricket`;

const out = { updated: new Date().toISOString(), day, source: 'TheSportsDB', events: [], error: null };

try {
  const res = await fetch(url, { headers: { 'user-agent': 'NaukriQ/1.0 (+https://naukriq.me/about/)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const events = Array.isArray(data.events) ? data.events : [];
  out.events = events.map((e) => ({
    name: e.strEvent || `${e.strHomeTeam} vs ${e.strAwayTeam}`,
    league: e.strLeague || '',
    home: e.strHomeTeam || '',
    away: e.strAwayTeam || '',
    homeScore: e.intHomeScore,
    awayScore: e.intAwayScore,
    status: e.strStatus || '',
    venue: e.strVenue || '',
    time: e.strTime || '',
    id: e.idEvent || '',
  }));
  if (!out.events.length) out.error = 'No cricket fixtures returned for today';
} catch (e) {
  out.error = String(e).slice(0, 140);
}

const dest = path.join(process.cwd(), 'data', 'cricket.json');
const previous = fs.existsSync(dest) ? JSON.parse(fs.readFileSync(dest, 'utf8')) : null;

if (out.events.length || !previous) {
  fs.writeFileSync(dest, JSON.stringify(out, null, 1));
  console.log(`cricket: ${out.events.length} fixtures for ${day}${out.error ? ` (${out.error})` : ''}`);
} else {
  console.log(`cricket: fetch failed (${out.error}), keeping previous data/cricket.json`);
}
