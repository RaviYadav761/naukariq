'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

export type SearchRow = {
  slug: string;
  name: string;
  domain: string | null;
  category: string;
  catLabel: string;
  date: string;
  metric: string;
  score: number;
  trank: number;
};

export default function SearchClient({ rows, cats }: { rows: SearchRow[]; cats: [string, string][] }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [sort, setSort] = useState<'t' | 'd' | 'n'>('t');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const m = window.location.search.match(/[?&]q=([^&]*)/);
    if (m) setQ(decodeURIComponent(m[1].replace(/\+/g, ' ')));
  }, []);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const hit = rows.filter((r) => {
      const hay = `${r.name} ${r.slug} ${r.catLabel} ${r.date} ${r.metric}`.toLowerCase();
      return (!needle || hay.includes(needle)) && (!cat || r.category === cat);
    });
    if (sort === 'd') hit.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    else if (sort === 'n') hit.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    else hit.sort((a, b) => a.trank - b.trank);
    return hit;
  }, [rows, q, cat, sort]);

  return (
    <>
      <input
        ref={inputRef}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search launches, for example: video, ai, 2026-12"
        aria-label="Search launches"
        autoComplete="off"
        className="field mt-5 h-11 w-full"
      />
      <div className="strip mt-3">
        {([['', 'All']] as [string, string][]).concat(cats).map(([c, n]) => (
          <button
            key={c || 'all'}
            type="button"
            onClick={() => setCat(c)}
            aria-pressed={cat === c}
            className={`pill min-h-[36px] ${cat === c ? '' : 'bg-surf'}`}
          >
            {n} <span className="ml-1 text-dim">{c ? rows.filter((r) => r.category === c).length : rows.length}</span>
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-[11.5px] text-dim">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 't' | 'd' | 'n')}
            className="field h-9"
          >
            <option value="t">Launch traction</option>
            <option value="d">Newest first</option>
            <option value="n">Name A-Z</option>
          </select>
        </label>
      </div>
      <p className="mt-3 text-[11.5px] text-dim">
        {q || cat ? `${shown.length} of ${rows.length} launches${q ? ` match "${q}"` : ''}` : ''}
      </p>
      {shown.length === 0 ? (
        <div className="mt-6 border-t border-line pt-6">
          <p className="text-[14px] font-semibold text-txt">Nothing in the directory matches {q ? `"${q}"` : 'that filter'}.</p>
          <p className="mt-1 text-[12.5px] text-dim">Every launch here is public and listed by name, so a shorter word or a category usually finds it.</p>
          <button
            type="button"
            onClick={() => {
              setQ('');
              setCat('');
              inputRef.current?.focus();
            }}
            className="btn mt-3"
          >
            Clear the search
          </button>
        </div>
      ) : null}
      <div className="mt-1">
        {shown.map((r) => (
          <div key={r.slug} className="grid grid-cols-[36px_1fr] items-baseline gap-x-3 gap-y-0.5 border-b border-line py-2.5 sm:grid-cols-[36px_1fr_auto]">
            <span className="text-[11px] tabular-nums text-dim">{r.trank}</span>
            <a href={`/site/${r.slug}/`} className="min-w-0 break-words text-[13.5px] font-semibold text-txt hover:text-accent">{r.name}{r.domain ? <span className="ml-1.5 font-normal text-[11px] text-dim">{r.domain}</span> : null}</a>
            <span className="col-start-2 text-[11px] text-dim sm:col-start-3 sm:row-start-1 sm:whitespace-nowrap">{r.catLabel} · Score {r.score}/100 · {r.metric} · {r.date}</span>
          </div>
        ))}
      </div>
    </>
  );
}
