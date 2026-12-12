// Local test for the browser admin's GitHub layer: runs the real module against a mock Contents API.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {
  commitEntries, readFile, removeEntry, upsertEntry, verifyToken,
} from '../lib/github-test.mjs';

// Temporary JS copy lets the mock tests run on Node 20 without experimental TS flags.
const testHelper = path.join(process.cwd(), 'lib/github-test.mjs');


const PORT = 8899;
const state = {
  repo: 'RaviYadav761/naukariq',
  sha: null,
  content: null, // base64
  pushes: [],
  failNextPut: 0,
  unauthorized: false,
};

const server = http.createServer((req, res) => {
  const send = (code, obj) => {
    res.writeHead(code, { 'content-type': 'application/json' });
    res.end(JSON.stringify(obj));
  };
  if (state.unauthorized) return send(401, { message: 'Bad credentials' });
  if (req.method === 'GET' && req.url === `/repos/${state.repo}`) {
    return send(200, { full_name: state.repo, permissions: { push: true }, default_branch: 'main', private: true });
  }
  if (req.method === 'GET' && req.url.startsWith(`/repos/${state.repo}/contents/`)) {
    if (!state.content) return send(404, { message: 'Not Found' });
    return send(200, { sha: state.sha, content: state.content });
  }
  if (req.method === 'PUT' && req.url === `/repos/${state.repo}/contents/site/manual.json`) {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      if (state.failNextPut > 0) {
        state.failNextPut -= 1;
        return send(409, { message: 'sha does not match' });
      }
      const payload = JSON.parse(body);
      if (state.sha && payload.sha !== state.sha) return send(409, { message: 'sha mismatch' });
      state.content = payload.content;
      state.sha = `sha-${state.pushes.length + 1}`;
      state.pushes.push(payload);
      return send(201, { commit: { sha: `commit-${state.pushes.length}`, html_url: `https://github.com/${state.repo}/commit/commit-${state.pushes.length}` } });
    });
    return undefined;
  }
  return send(404, { message: 'no route' });
});

await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
const apiBase = `http://127.0.0.1:${PORT}`;
const base = { token: 'test-token', repo: state.repo, branch: 'main', path: 'site/manual.json', apiBase };
let pass = 0;
let fail = 0;
const check = (name, cond, extra = '') => {
  if (cond) { pass += 1; console.log(`PASS ${name}`); }
  else { fail += 1; console.log(`FAIL ${name} ${extra}`); }
};
const entriesNow = () => JSON.parse(Buffer.from(state.content, 'base64').toString('utf8')).entries;

// 1. token check
const info = await verifyToken({ token: base.token, repo: state.repo, apiBase });
check('verifyToken reports write access', info.canWrite === true);

// 2. missing file reads as empty
const first = await readFile(base);
check('missing file reads as empty list', first.sha === null && first.data.entries.length === 0);

// 3. publish a new entry
const entry = { id: 'm-test-1', name: 'Test Tool', url: 'https://test.example', date: '2026-12-12', category: 'ai', pricing: 'free', source: 'NaukriQ', desc: 'A test entry', score: 0, metric: 'Editor entry' };
const r1 = await commitEntries({ ...base, mutate: (list) => upsertEntry(list, entry), message: 'Add launch: Test Tool' });
check('publish creates a commit', Boolean(r1.commitSha), JSON.stringify(r1));
check('file now holds one entry', entriesNow().length === 1 && entriesNow()[0].name === 'Test Tool');
check('commit message is descriptive', state.pushes[0].message === 'Add launch: Test Tool');

// 4. editing the same entry must not duplicate it
await commitEntries({ ...base, mutate: (list) => upsertEntry(list, { ...entry, name: 'Test Tool v2' }), message: 'Edit launch: Test Tool v2' });
check('edit updates instead of duplicating', entriesNow().length === 1 && entriesNow()[0].name === 'Test Tool v2');

// 5. same URL under a new id still edits (dedupe by url)
await commitEntries({ ...base, mutate: (list) => upsertEntry(list, { ...entry, id: 'm-test-2', name: 'Test Tool v3' }), message: 'Edit again' });
check('same URL with a new id still edits', entriesNow().length === 1 && entriesNow()[0].name === 'Test Tool v3');

// 6. sha conflict retries once and succeeds
state.failNextPut = 1;
const r6 = await commitEntries({ ...base, mutate: (list) => upsertEntry(list, { ...entry, id: 'm-test-3', name: 'Second Tool', url: 'https://second.example' }), message: 'Add second' });
check('sha conflict retries and succeeds', Boolean(r6.commitSha) && entriesNow().length === 2, JSON.stringify(entriesNow().map((e) => e.name)));

// 7. delete (by the id actually stored)
const storedId = entriesNow().find((e) => e.name === 'Test Tool v3').id;
await commitEntries({ ...base, mutate: (list) => removeEntry(list, storedId), message: 'Delete launch: Test Tool v3' });
check('delete removes the entry', entriesNow().length === 1 && entriesNow()[0].name === 'Second Tool');

// 8. unauthorised token gives a clear message
state.unauthorized = true;
try {
  await verifyToken({ token: 'bad', repo: state.repo, apiBase });
  check('bad token throws', false);
} catch (err) {
  check('bad token gives a readable error', /rejected the token/i.test(err.message), err.message);
}
state.unauthorized = false;

// 9. invalid JSON in the file is refused, not overwritten
state.content = Buffer.from('not json at all').toString('base64');
state.sha = 'sha-broken';
try {
  await readFile(base);
  check('broken JSON throws', false);
} catch (err) {
  check('broken JSON is refused with a readable error', /not valid JSON/i.test(err.message), err.message);
}

server.close();
console.log(`\n${pass} passed, ${fail} failed`);
fs.rmSync(testHelper, { force: true });
process.exit(fail ? 1 : 0);
