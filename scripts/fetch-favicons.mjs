#!/usr/bin/env node
/**
 * fetch-favicons.mjs - copies every launch's icon into public/favicons/<slug>.png
 *
 * The site used to point every card at https://www.google.com/s2/favicons, which leaves the
 * cards blank on a network where google.com is blocked. Now the icons ship with the site.
 *
 *   node scripts/fetch-favicons.mjs            # fill what is missing
 *   node scripts/fetch-favicons.mjs --force    # re-download everything
 *
 * Runs from scripts/clips-cron.mjs (every 6h) so a newly added launch gets its icon, and by
 * hand whenever the data changes. A launch with no icon just falls back to its letter tile.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'favicons');
const FORCE = process.argv.includes('--force');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const CONCURRENCY = 8;
const log = (...m) => console.log('[favicons]', ...m);

const slugify = (s) =>
  String(s || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x00-\x7F]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 60)
    .replace(/-+$/, '') || 'launch';

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  } catch {
    return fallback;
  }
}

// Same slug rules as lib/data.ts: name first, domain when the name is too short or taken.
function rows() {
  const data = readJson('data/data.json', { rows: [] });
  const manual = readJson('site/manual.json', { entries: [] });
  const used = new Map();
  const out = [];
  const push = (name, domain) => {
    let base = slugify(name);
    if (base.length < 4 || used.has(base)) base = slugify(domain);
    let s = base;
    let n = 2;
    while (used.has(s)) {
      s = `${base}-${n}`;
      n += 1;
    }
    used.set(s, domain);
    if (domain) out.push({ slug: s, domain });
  };
  for (const r of data.rows || []) push(r.name, String(r.domain || '').replace(/^www\./, ''));
  for (const e of manual.entries || []) {
    let host = '';
    try {
      host = new URL(String(e.url || '')).hostname.replace(/^www\./, '');
    } catch {
      host = '';
    }
    if (host) push(e.name || host, host);
  }
  return out;
}

async function grab(url) {
  const res = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'follow' });
  if (!res.ok) return null;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 200 || buf.length > 400000) return null;
  const type = res.headers.get('content-type') || '';
  if (!/image|icon|octet-stream/.test(type) && buf.slice(0, 4).toString('hex') !== '89504e47') return null;
  return buf;
}

async function one({ slug, domain }) {
  const file = path.join(OUT_DIR, `${slug}.png`);
  if (!FORCE && fs.existsSync(file) && fs.statSync(file).size > 200) return 'kept';
  const tries = [
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`,
    `https://icons.duckduckgo.com/ip3/${domain}.ico`,
    `https://${domain}/favicon.ico`,
  ];
  for (const url of tries) {
    try {
      const buf = await grab(url);
      if (buf) {
        fs.mkdirSync(OUT_DIR, { recursive: true });
        fs.writeFileSync(file, buf);
        return 'saved';
      }
    } catch {
      /* next source */
    }
  }
  return 'missed';
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const list = rows();
  const counts = { kept: 0, saved: 0, missed: 0 };
  let i = 0;
  const worker = async () => {
    while (i < list.length) {
      const item = list[i];
      i += 1;
      counts[await one(item)] += 1;
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  log(`${list.length} launches: ${counts.saved} new, ${counts.kept} already there, ${counts.missed} without an icon`);
}

main().catch((err) => log(`failed (ignored): ${err.message}`));
