// Builds data/repos.json from the public GitHub search API (no token, real repos only).
// Run: node scripts/fetch-repos.mjs   — unauthenticated search allows ~10 requests a minute.
import { writeFileSync } from 'node:fs';

const QUERIES = [
  ['ai', 'ai agent'],
  ['ai', 'voice cloning'],
  ['ai', 'text to speech'],
  ['ai', 'image generation'],
  ['ai', 'llm inference'],
  ['dev', 'developer tools'],
  ['dev', 'final year project'],
  ['dev', 'cli tool'],
  ['video', 'video generator'],
  ['video', 'video editor'],
  ['design', 'ui design'],
  ['design', 'design system'],
  ['productivity', 'note taking app'],
  ['productivity', 'pdf tools'],
  ['security', 'password manager'],
  ['security', 'vulnerability scanner'],
  ['other', 'self hosted'],
  ['other', 'awesome list'],
];

const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'NaukriQ-directory' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const out = new Map();

for (const [category, q] of QUERIES) {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q + ' stars:>400')}&sort=stars&order=desc&per_page=50`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    console.error('skip', q, res.status, (await res.text()).slice(0, 120));
    await sleep(6500);
    continue;
  }
  const body = await res.json();
  for (const r of body.items || []) {
    const prev = out.get(r.id);
    const entry = {
      id: r.id,
      name: r.name,
      full_name: r.full_name,
      url: r.html_url,
      description: r.description || '',
      stars: r.stargazers_count,
      language: r.language || '',
      topics: (r.topics || []).slice(0, 6),
      category,
      query: q,
      pushed_at: (r.pushed_at || '').slice(0, 10),
    };
    if (!prev) out.set(r.id, entry);
    else if (prev.category !== category) out.set(r.id, { ...prev, category: prev.category });
  }
  console.log('ok', q, (body.items || []).length);
  await sleep(6500);
}

const repos = [...out.values()].sort((a, b) => b.stars - a.stars);
writeFileSync('data/repos.json', JSON.stringify({ source: 'api.github.com search', fetched_at: new Date().toISOString().slice(0, 10), repos }, null, 1));
console.log('repos written:', repos.length);
