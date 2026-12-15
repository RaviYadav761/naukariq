'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

export type Repo = {
  id: number;
  name: string;
  full_name: string;
  url: string;
  description: string;
  stars: number;
  language: string;
  topics: string[];
  category: string;
  query?: string;
  pushed_at: string;
};

const CATS: [string, string][] = [
  ['all', 'All'],
  ['ai', 'AI'],
  ['design', 'Design'],
  ['dev', 'Dev tools'],
  ['video', 'Video'],
  ['productivity', 'Productivity'],
  ['security', 'Security'],
  ['other', 'Other'],
];

const PER_PAGE = 30;

function stars(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n);
}

export default function RepoList({ repos }: { repos: Repo[] }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [limit, setLimit] = useState(60);

  // live GitHub search
  const [live, setLive] = useState<Repo[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState('');
  const reqId = useRef(0);

  const counts = useMemo(() => {
    const m: Record<string, number> = { all: repos.length };
    for (const r of repos) m[r.category] = (m[r.category] || 0) + 1;
    return m;
  }, [repos]);

  const local = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const words = needle.split(/\s+/).filter(Boolean);
    return repos.filter((r) => {
      if (cat !== 'all' && r.category !== cat) return false;
      if (!words.length) return true;
      const hay = `${r.name} ${r.full_name} ${r.description} ${r.topics.join(' ')} ${r.language}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [repos, q, cat]);

  const runSearch = async (term: string, nextPage: number) => {
    const id = ++reqId.current;
    setLoading(true);
    setError('');
    try {
      const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(term)}&sort=stars&order=desc&per_page=${PER_PAGE}&page=${nextPage}`;
      const res = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
      if (id !== reqId.current) return;
      if (res.status === 403 || res.status === 429) {
        const reset = res.headers.get('x-ratelimit-reset');
        const when = reset ? new Date(Number(reset) * 1000).toLocaleTimeString() : '';
        setError(`GitHub's free search limit is reached for now (10 searches a minute).${when ? ` It resets at ${when}.` : ''} The saved list below still works.`);
        setLive([]);
        setTotal(0);
        return;
      }
      if (!res.ok) {
        setError(`GitHub answered ${res.status}. The saved list below still works.`);
        setLive([]);
        setTotal(0);
        return;
      }
      const body = await res.json();
      const items: Repo[] = (body.items || []).map((r: Record<string, unknown>) => ({
        id: Number(r.id),
        name: String(r.name),
        full_name: String(r.full_name),
        url: String(r.html_url),
        description: (r.description as string) || '',
        stars: Number(r.stargazers_count) || 0,
        language: (r.language as string) || '',
        topics: ((r.topics as string[]) || []).slice(0, 3),
        category: 'live',
        pushed_at: String(r.pushed_at || '').slice(0, 10),
      }));
      setTotal(Number(body.total_count) || items.length);
      setPage(nextPage);
      setLive((prev) => (nextPage === 1 ? items : [...prev, ...items]));
    } catch {
      if (id !== reqId.current) return;
      setError('Could not reach GitHub. Check your connection; the saved list below still works.');
      setLive([]);
      setTotal(0);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  };

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setLive([]);
      setTotal(0);
      setError('');
      setSearched('');
      setLoading(false);
      return;
    }
    setLoading(true);
    const t = setTimeout(() => {
      setSearched(term);
      void runSearch(term, 1);
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const liveMode = q.trim().length >= 2;
  const rows = liveMode ? live : local.slice(0, limit);

  return (
    <div>
      <div className="relative">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search GitHub, for example: video generator, voice cloning, final year project"
          aria-label="Search GitHub repositories"
          className="w-full rounded-xl border border-line bg-surf px-4 py-3 text-[13.5px] text-txt outline-none placeholder:text-dim focus:border-ink"
        />
        {loading ? <span className="absolute right-4 top-3.5 text-[11.5px] text-dim">searching…</span> : null}
      </div>

      {!liveMode ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {CATS.map(([key, label]) => {
            const n = counts[key] || 0;
            if (key !== 'all' && !n) return null;
            const on = cat === key;
            return (
              <button
                key={key}
                onClick={() => { setCat(key); setLimit(60); }}
                className={`rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  on ? 'bg-ink text-onink' : 'border border-line bg-surf text-mut hover:bg-surf2'
                }`}
              >
                {label} <span className={on ? 'text-onink/70' : 'text-dim'}>{n}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <p className="mt-3 text-[11.5px] text-dim">
        {liveMode
          ? loading && !live.length
            ? 'Asking GitHub…'
            : error
              ? 'Live search is paused'
              : `${total.toLocaleString()} repositories on GitHub match "${searched}", strongest first`
          : `${local.length} saved repositories${cat !== 'all' ? ` in ${CATS.find(([k]) => k === cat)?.[1]}` : ''}${q.trim() ? ` matching "${q.trim()}"` : ''}`}
      </p>

      {error ? (
        <p className="mt-2 rounded-xl bg-errbg px-3 py-2 text-[12.5px] leading-relaxed text-errfg">{error}</p>
      ) : null}

      <div className="mt-2 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surf">
        {rows.map((r, i) => (
          <a key={`${r.id}-${i}`} href={r.url} target="_blank" rel="noopener" className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surf2">
            <span className="mt-0.5 w-6 shrink-0 text-[11.5px] tabular-nums text-dim">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-semibold text-txt">{r.full_name}</span>
              {r.description ? (
                <span className="mt-0.5 block line-clamp-2 text-[12px] leading-relaxed text-mut">{r.description}</span>
              ) : null}
              <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-dim">
                <span>★ {stars(r.stars)}</span>
                {r.language ? <span>{r.language}</span> : null}
                {r.topics.slice(0, 3).map((t) => (
                  <span key={t} className="rounded-full bg-chip px-2 py-0.5 text-[10.5px] text-mut">{t}</span>
                ))}
              </span>
            </span>
            <span className="mt-0.5 shrink-0 text-[11px] text-dim">GitHub ↗</span>
          </a>
        ))}
        {!rows.length && !loading && !error ? (
          <p className="px-4 py-8 text-center text-[12.5px] text-dim">
            {liveMode ? 'GitHub returned nothing for that phrase. Try a shorter one.' : 'No saved repository matches that. Try a different category.'}
          </p>
        ) : null}
      </div>

      {liveMode ? (
        live.length < total && !loading ? (
          <button
            onClick={() => void runSearch(searched, page + 1)}
            className="mt-3 w-full rounded-full border border-line bg-surf px-4 py-2.5 text-[12.5px] font-medium text-mut hover:bg-surf2"
          >
            Load 30 more from GitHub
          </button>
        ) : null
      ) : local.length > limit ? (
        <button onClick={() => setLimit((l) => l + 60)} className="mt-3 w-full rounded-full border border-line bg-surf px-4 py-2.5 text-[12.5px] font-medium text-mut hover:bg-surf2">
          Show 60 more
        </button>
      ) : null}
    </div>
  );
}
