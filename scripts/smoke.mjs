// Smoke test for the live site. Run after every daily refresh:
//   node scripts/smoke.mjs
// Exit 0 = healthy, exit 1 = something broke (the failing checks are printed).
// Checks what a refresh can realistically break: pages that stop rendering,
// a sitemap that loses URLs, a build that stops happening, the API routes dying.
const BASE = (process.env.SMOKE_BASE || 'https://naukriq.me').replace(/\/$/, '');
const MAX_BUILD_AGE_H = Number(process.env.SMOKE_MAX_AGE_H || 48);
const checks = [];
const add = (name, ok, detail = '') => {
  checks.push({ name, ok, detail });
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `  ${detail}` : ''}`);
};

async function get(p) {
  try {
    const res = await fetch(BASE + p, { headers: { 'user-agent': 'naukriq-smoke' } });
    const body = await res.text();
    return { status: res.status, ok: res.ok, body, type: res.headers.get('content-type') || '' };
  } catch (e) {
    return { status: 0, ok: false, body: '', type: '', error: e && e.message ? e.message : String(e) };
  }
}

const home = await get('/');
add('home 200', home.ok, `status ${home.status}`);
add('home has launch count', /\d+\s+(websites|launches|launch)/i.test(home.body) || home.body.includes('launches'));

for (const p of ['/latest/', '/this-week/', '/top/', '/apis/', '/search/']) {
  const r = await get(p);
  add(`${p} 200`, r.ok, `status ${r.status}`);
}

const sitemap = await get('/sitemap.xml');
const locs = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
add('sitemap 200', sitemap.ok, `status ${sitemap.status}`);
add('sitemap has >= 600 urls', locs.length >= 600, `${locs.length} urls`);
add('sitemap urls unique', new Set(locs).size === locs.length, `${new Set(locs).size} unique`);

const feed = await get('/feed.xml');
add('feed 200 with entries', feed.ok && feed.body.includes('<entry>'), `status ${feed.status}`);
const robots = await get('/robots.txt');
add('robots has sitemap line', robots.ok && /Sitemap:/i.test(robots.body), `status ${robots.status}`);
const ads = await get('/ads.txt');
add('ads.txt 200', ads.ok, `status ${ads.status}`);

const info = await get('/build-info.json');
let infoJson = null;
try {
  infoJson = JSON.parse(info.body);
} catch {
  infoJson = null;
}
const ageH = infoJson && infoJson.built_at ? (Date.now() - new Date(infoJson.built_at).getTime()) / 36e5 : null;
add('build-info 200', info.ok, `status ${info.status}`);
add(`build newer than ${MAX_BUILD_AGE_H}h`, ageH !== null && ageH <= MAX_BUILD_AGE_H, ageH === null ? 'no built_at' : `${Math.round(ageH * 10) / 10}h old`);
add('build has pages', Boolean(infoJson && infoJson.pages > 500), infoJson ? `${infoJson.pages} pages, ${infoJson.launches} launches` : '');

const health = await get('/api/health');
let healthJson = null;
try {
  healthJson = JSON.parse(health.body);
} catch {
  healthJson = null;
}
add('api/health 200', health.ok, `status ${health.status}`);
add('api/health ok flag', Boolean(healthJson && healthJson.ok === true), healthJson ? `deploy_hook ${healthJson.config && healthJson.config.deploy_hook}` : '');

// a few launch pages picked from the sitemap, so a broken template shows up
const launches = locs.filter((u) => u.includes('/site/'));
const step = Math.max(1, Math.floor(launches.length / 4));
const sample = [0, step, step * 2, step * 3].filter((i) => launches[i]).map((i) => new URL(launches[i]).pathname);
for (const p of sample) {
  const r = await get(p);
  add(`launch page ${p}`, r.ok && r.body.includes('naukriq'), `status ${r.status}`);
}

for (const p of ['/og-image.png', '/brand/naukriq-mark.svg', '/favicon.ico']) {
  const r = await get(p);
  add(`${p} 200`, r.ok, `status ${r.status} ${r.type.split(';')[0]}`);
}

const failed = checks.filter((c) => !c.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
if (failed.length) {
  console.log(`FAILED: ${failed.map((f) => f.name).join(', ')}`);
  process.exit(1);
}
