const crypto = require('crypto');

const COOKIE = 'nq_admin';
const MAX_AGE = 60 * 60 * 12; // 12 hours

function env(name, fallback) {
  const v = process.env[name];
  return v === undefined || v === '' ? fallback : v;
}

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function sign(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('hex');
}

function makeCookie(secret) {
  const exp = String(Date.now() + MAX_AGE * 1000);
  const token = exp + '.' + sign(exp, secret);
  return COOKIE + '=' + token + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + MAX_AGE;
}

function readCookie(req) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    if (part.slice(0, i).trim() === COOKIE) return part.slice(i + 1).trim();
  }
  return '';
}

function sessionOk(req) {
  const secret = env('SESSION_SECRET', '');
  if (!secret) return false;
  const token = readCookie(req);
  const dot = token.lastIndexOf('.');
  if (dot < 0) return false;
  const exp = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const want = sign(exp, secret);
  if (sig.length !== want.length) return false;
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want));
}

function verifyPassword(password) {
  const stored = env('ADMIN_PASSWORD_HASH', '');
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const N = Number(parts[1]), r = Number(parts[2]), p = Number(parts[3]);
  const salt = Buffer.from(parts[4], 'base64');
  const want = Buffer.from(parts[5], 'base64');
  let got;
  try {
    got = crypto.scryptSync(String(password), salt, want.length, { N: N, r: r, p: p, maxmem: 256 * 1024 * 1024 });
  } catch (e) {
    return false;
  }
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

function clientIp(req) {
  const f = req.headers['x-forwarded-for'];
  if (typeof f === 'string' && f) return f.split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

const buckets = new Map();
function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= max;
}

function needMethod(req, res, method) {
  if (req.method === method) return true;
  res.setHeader('Allow', method);
  json(res, 405, { error: 'Method not allowed' });
  return false;
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    let size = 0;
    const chunks = [];
    req.on('data', function (c) {
      size += c.length;
      if (size > 20000) { reject(new Error('Body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', function () {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); }
      catch (e) { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const GH_API = 'https://api.github.com';

async function ghGetFile() {
  const repo = env('GH_REPO', '');
  const path = env('GH_PATH', 'content/manual.json');
  const branch = env('GH_BRANCH', 'main');
  const token = env('GH_TOKEN', '');
  if (!repo || !token) throw new Error('Server is not configured for saving (missing GH_REPO or GH_TOKEN).');
  const url = GH_API + '/repos/' + repo + '/contents/' + encodeURIComponent(path) + '?ref=' + encodeURIComponent(branch);
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'User-Agent': 'naukriq-admin' } });
  if (r.status === 404) return { entries: [], sha: null };
  if (!r.ok) throw new Error('GitHub read failed (' + r.status + ').');
  const body = await r.json();
  const text = Buffer.from(body.content || '', 'base64').toString('utf8');
  let parsed = { entries: [] };
  try { parsed = JSON.parse(text || '{}'); } catch (e) { parsed = { entries: [] }; }
  if (!Array.isArray(parsed.entries)) parsed.entries = [];
  return { entries: parsed.entries, sha: body.sha };
}

async function ghPutFile(data, sha, message) {
  const repo = env('GH_REPO', '');
  const path = env('GH_PATH', 'content/manual.json');
  const branch = env('GH_BRANCH', 'main');
  const token = env('GH_TOKEN', '');
  const url = GH_API + '/repos/' + repo + '/contents/' + encodeURIComponent(path);
  const payload = {
    message: message,
    content: Buffer.from(JSON.stringify(data, null, 2) + '\n', 'utf8').toString('base64'),
    branch: branch
  };
  if (sha) payload.sha = sha;
  const r = await fetch(url, {
    method: 'PUT',
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'naukriq-admin' },
    body: JSON.stringify(payload)
  });
  if (!r.ok) {
    const t = await r.text();
    throw new Error('GitHub write failed (' + r.status + '): ' + t.slice(0, 200));
  }
  return r.json();
}

function slugify(s) {
  return String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

function cleanEntry(raw, id) {
  const name = String(raw.name || '').trim().slice(0, 120);
  let url = String(raw.url || '').trim().slice(0, 300);
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url.replace(/^\/+/, '');
  let host = '';
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch (e) { throw new Error('That URL does not look right.'); }
  const cats = ['ai', 'design', 'dev', 'video', 'productivity', 'security', 'other'];
  const category = cats.indexOf(raw.category) >= 0 ? raw.category : 'other';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.date || '')) ? raw.date : new Date().toISOString().slice(0, 10);
  const pricing = ['free', 'paid', 'freemium', 'unknown'].indexOf(raw.pricing) >= 0 ? raw.pricing : 'unknown';
  const score = Number.isFinite(Number(raw.score)) ? Math.max(0, Math.min(1000000, Number(raw.score))) : 0;
  return {
    id: id || slugify(name) || slugify(host),
    name: name,
    url: url,
    domain: host,
    category: category,
    date: date,
    pricing: pricing,
    source: String(raw.source || 'NaukriQ').trim().slice(0, 40),
    desc: String(raw.desc || '').trim().slice(0, 400),
    score: score,
    metric: String(raw.metric || 'Editor entry').trim().slice(0, 30),
    added: new Date().toISOString()
  };
}

module.exports = { json, makeCookie, sessionOk, verifyPassword, clientIp, rateLimit, needMethod, readBody, ghGetFile, ghPutFile, cleanEntry, env };

module.exports = async function handler(req, res) {
  if (!needMethod(req, res, 'POST')) return;
  if (!sessionOk(req)) return json(res, 401, { error: 'Sign in first.' });
  if (!rateLimit('save:' + clientIp(req), 30, 60 * 60 * 1000)) {
    return json(res, 429, { error: 'Too many saves in an hour. Try again later.' });
  }
  let body;
  try { body = await readBody(req); } catch (e) { return json(res, 400, { error: e.message }); }
  let entry;
  try { entry = cleanEntry(body.entry || {}, body.entry && body.entry.id); }
  catch (e) { return json(res, 400, { error: e.message }); }
  try {
    const { entries, sha } = await ghGetFile();
    const i = entries.findIndex(function (x) { return x.id === entry.id; });
    if (i >= 0) { entry.added = entries[i].added || entry.added; entries[i] = entry; }
    else { entries.push(entry); }
    await ghPutFile({ entries: entries }, sha, (i >= 0 ? 'admin: update ' : 'admin: add ') + entry.name);
    return json(res, 200, { ok: true, id: entry.id, message: (i >= 0 ? 'Updated ' : 'Published ') + entry.name + '. The site rebuilds in about a minute.' });
  } catch (e) {
    return json(res, 500, { error: e.message });
  }
};
