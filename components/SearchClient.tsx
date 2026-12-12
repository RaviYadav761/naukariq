'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

export type SearchRow = {
  slug: string;
  name: string;
  category: string;
  catLabel: string;
  date: string;
  metric: string;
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
        className="mt-5 w-full rounded-xl border border-line bg-surf px-4 py-3 text-[13px] text-txt placeholder:text-dim focus:border-lime focus:outline-none"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {([['', 'All']] as [string, string][]).concat(cats).map(([c, n]) => (
          <button
            key={c || 'all'}
            type="button"
            onClick={() => setCat(c)}
            className={`rounded-xl border px-2.5 py-1.5 text-[11.5px] ${
              cat === c ? 'border-lime text-txt' : 'border-line bg-surf text-mut hover:text-txt'
            }`}
          >
            {n} <span className="ml-1 text-dim">{c ? rows.filter((r) => r.category === c).length : rows.length}</span>
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-[11.5px] text-dim">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 't' | 'd' | 'n')}
            className="rounded-lg border border-line bg-surf px-2 py-1 text-[11.5px] text-txt focus:border-lime focus:outline-none"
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
      <div className="mt-1">
        {shown.map((r) => (
          <div key={r.slug} className="grid grid-cols-[36px_1fr_auto] items-baseline gap-3 border-b border-line py-2.5">
            <span className="text-[11px] tabular-nums text-dim">{String(r.trank).padStart(2, '0')}</span>
            <a href={`/site/${r.slug}/`} className="min-w-0 truncate text-[13.5px] font-semibold text-txt hover:text-lime">{r.name}</a>
            <span className="whitespace-nowrap text-[11px] text-dim">{r.catLabel} · {r.metric} · {r.date}</span>
          </div>
        ))}
      </div>
    </>
  );
}
