// GitHub Contents API helpers for the admin dashboard. Runs in the browser only:
// the token is typed once and kept in that browser's localStorage, never in the build.

export const GH_DEFAULTS = {
  repo: 'RaviYadav761/naukariq',
  branch: 'main',
  path: 'site/manual.json',
  apiBase: 'https://api.github.com',
};

export type ManualEntry = {
  id: string;
  name: string;
  url: string;
  date: string;
  category: string;
  pricing: string;
  source: string;
  desc: string;
  score: number;
  metric: string;
};

export type GhError = Error & { status?: number };

const enc = new TextEncoder();
const dec = new TextDecoder();

export function b64encode(text: string): string {
  const bytes = enc.encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function b64decode(b64: string): string {
  const bin = atob(String(b64 || '').replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return dec.decode(bytes);
}

function fail(message: string, status = 0): GhError {
  const err = new Error(message) as GhError;
  err.status = status;
  return err;
}

function headers(token: string): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  // Reads work without a token on a public repo (unauthenticated rate limit), so the
  // dashboard views open with no token at all. Writes still need one.
  const t = (token || '').trim();
  if (t) h.Authorization = `Bearer ${t}`;
  return h;
}

type Opts = { token: string; repo: string; branch?: string; path?: string; apiBase?: string };

export async function verifyToken({ token, repo, apiBase = GH_DEFAULTS.apiBase }: Pick<Opts, 'token' | 'repo' | 'apiBase'>) {
  let res: Response;
  try {
    res = await fetch(`${apiBase}/repos/${repo}`, { headers: headers(token) });
  } catch {
    throw fail('Could not reach GitHub. Check your connection and try again.');
  }
  if (res.status === 401) throw fail('GitHub rejected the token. It may be expired, or not a token for this account.', 401);
  if (res.status === 403) throw fail('The token cannot read this repository.', 403);
  if (res.status === 404) throw fail('Repository not found. Check the owner/repo name, or the token has no access to it.', 404);
  if (!res.ok) throw fail(`GitHub error ${res.status}.`, res.status);
  const data = await res.json();
  return {
    fullName: data.full_name as string,
    canWrite: Boolean(data.permissions && data.permissions.push),
    defaultBranch: data.default_branch as string,
    isPrivate: Boolean(data.private),
  };
}

export async function readFile({ token, repo, branch = GH_DEFAULTS.branch, path = GH_DEFAULTS.path, apiBase = GH_DEFAULTS.apiBase }: Opts) {
  const res = await fetch(`${apiBase}/repos/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`, { headers: headers(token) });
  if (res.status === 404) return { sha: null as string | null, data: { entries: [] as ManualEntry[] } };
  if (res.status === 401) throw fail('GitHub rejected the token.', 401);
  if (res.status === 403) throw fail('The token cannot read this repository.', 403);
  if (!res.ok) throw fail(`Could not read ${path} (GitHub ${res.status}).`, res.status);
  const body = await res.json();
  let parsed: { entries?: ManualEntry[] } = { entries: [] };
  if (body.content) {
    try {
      parsed = JSON.parse(b64decode(body.content));
    } catch {
      throw fail(`${path} is not valid JSON, so it was left alone. Fix it in the repo first.`);
    }
  }
  if (!Array.isArray(parsed.entries)) parsed.entries = [];
  return { sha: (body.sha as string) || null, data: { entries: parsed.entries } };
}

export async function writeFile({ token, repo, branch = GH_DEFAULTS.branch, path = GH_DEFAULTS.path, data, sha, message, apiBase = GH_DEFAULTS.apiBase }: Opts & { data: unknown; sha: string | null; message: string }) {
  const payload: Record<string, unknown> = {
    message,
    content: b64encode(`${JSON.stringify(data, null, 2)}\n`),
    branch,
  };
  if (sha) payload.sha = sha;
  let res: Response;
  try {
    res = await fetch(`${apiBase}/repos/${repo}/contents/${path}`, {
      method: 'PUT',
      headers: { ...headers(token), 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw fail('Could not reach GitHub. Check your connection and try again.');
  }
  if (!res.ok) {
    let detail = '';
    try {
      const body = await res.json();
      detail = body && body.message ? body.message : '';
    } catch {
      detail = '';
    }
    if (res.status === 401) throw fail('GitHub rejected the token. It may be expired.', 401);
    if (res.status === 403) throw fail('The token is valid but cannot write here. Give it Contents: Read and write on this repo.', 403);
    if (res.status === 409 || res.status === 422) throw fail(detail || 'The file changed on GitHub. Try again.', res.status);
    throw fail(detail || `GitHub error ${res.status}`, res.status);
  }
  const body = await res.json();
  return { commitSha: body.commit && body.commit.sha, commitUrl: body.commit && body.commit.html_url };
}

export function newId(): string {
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function upsertEntry(list: ManualEntry[], entry: ManualEntry): ManualEntry[] {
  const next = list.slice();
  const byId = next.findIndex((e) => e.id && entry.id && e.id === entry.id);
  const byUrl = next.findIndex((e) => String(e.url || '').replace(/\/$/, '') === String(entry.url || '').replace(/\/$/, ''));
  const at = byId >= 0 ? byId : byUrl;
  if (at >= 0) next[at] = { ...next[at], ...entry };
  else next.push(entry);
  return next;
}

export function removeEntry(list: ManualEntry[], id: string): ManualEntry[] {
  return list.filter((e) => e.id !== id);
}

export function slugFor(name: string): string {
  return (
    name
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 60)
      .replace(/-+$/, '') || 'launch'
  );
}

// Save with one retry when the file changed underneath us (sha mismatch).
export async function commitEntries(opts: Opts & { mutate: (list: ManualEntry[]) => ManualEntry[]; message: string }) {
  const { mutate, message, ...rest } = opts;
  const first = await readFile(rest);
  const nextData = { ...first.data, entries: mutate(first.data.entries) };
  try {
    return await writeFile({ ...rest, data: nextData, sha: first.sha, message });
  } catch (err) {
    const status = (err as GhError).status;
    if (status !== 409 && status !== 422) throw err;
    const again = await readFile(rest);
    const retryData = { ...again.data, entries: mutate(again.data.entries) };
    return writeFile({ ...rest, data: retryData, sha: again.sha, message });
  }
}

// Read any JSON file from the repo (traffic, site config). Returns null when the file is missing.
export async function readJson<T = unknown>({ token, repo, branch = GH_DEFAULTS.branch, path, apiBase = GH_DEFAULTS.apiBase }: Opts): Promise<{ sha: string | null; json: T | null }> {
  const res = await fetch(`${apiBase}/repos/${repo}/contents/${path}?ref=${encodeURIComponent(branch)}`, { headers: headers(token) });
  if (res.status === 404) return { sha: null, json: null };
  if (res.status === 401) throw fail('GitHub rejected the token.', 401);
  if (res.status === 403) throw fail('The token cannot read this repository.', 403);
  if (!res.ok) throw fail(`Could not read ${path} (GitHub ${res.status}).`, res.status);
  const body = await res.json();
  if (!body.content) return { sha: body.sha || null, json: null };
  try {
    return { sha: body.sha || null, json: JSON.parse(b64decode(body.content)) as T };
  } catch {
    throw fail(`${path} is not valid JSON.`, 0);
  }
}
