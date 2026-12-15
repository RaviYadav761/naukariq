'use client';

import { useMemo, useState } from 'react';

export type AiRow = {
  slug: string;
  name: string;
  line: string;
  group: string;
  groupName: string;
  trank: number;
  date: string;
  iso: string;
  metric: string;
  source: string;
  price: string;
};

type Sort = 'rank' | 'date' | 'name' | 'price';

/**
 * The AI directory as one table instead of a two-column wall: every launch is a
 * row, the group pills filter it, and the header cells sort it. One row is in
 * exactly one group, so the pill counts always add up to the row count.
 */
export default function AiTable({ items, groups }: { items: AiRow[]; groups: { id: string; name: string; count: number }[] }) {
  const [group, setGroup] = useState('');
  const [sort, setSort] = useState<Sort>('rank');
  const [q, setQ] = useState('');

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = items.filter(
      (r) =>
        (!group || r.group === group) &&
        (!needle || `${r.name} ${r.line} ${r.groupName}`.toLowerCase().includes(needle)),
    );
    const priceRank = (p: string) =>
      /free/i.test(p) && !/freemium/i.test(p) ? 0 : /freemium/i.test(p) ? 1 : /paid/i.test(p) ? 2 : 3;
    out.sort((a, b) => {
      if (sort === 'date') return a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : a.trank - b.trank;
      if (sort === 'name') return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
      if (sort === 'price') return priceRank(a.price) - priceRank(b.price) || a.trank - b.trank;
      return a.trank - b.trank;
    });
    return out;
  }, [items, group, sort, q]);

  const arrow = (k: Sort) => (sort === k ? (k === 'date' ? ' ↓' : ' ↑') : '');

  return (
    <div>
      <div className="strip mt-2">
        <button type="button" onClick={() => setGroup('')} aria-pressed={group === ''} className="pill">
          All <span className="num text-[11px]">{items.length}</span>
        </button>
        {groups.map((g) => (
          <button key={g.id} type="button" onClick={() => setGroup(g.id)} aria-pressed={group === g.id} className="pill">
            {g.name} <span className="num text-[11px]">{g.count}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter these launches by name or line"
          aria-label="Filter AI launches"
          className="field w-full sm:w-[320px]"
        />
        <p aria-live="polite" className="text-[12px] text-dim">
          {rows.length} of {items.length} launches
        </p>
        {q || group ? (
          <button
            type="button"
            onClick={() => {
              setQ('');
              setGroup('');
            }}
            className="btn ml-auto"
          >
            Clear
          </button>
        ) : null}
      </div>

      <div className="mt-4 overflow-x-auto surface">
        <table className="w-full min-w-[430px] text-left text-[12.5px]">
          <thead className="bg-surf2 text-[10px] uppercase tracking-[0.1em] text-dim">
            <tr>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                <button type="button" onClick={() => setSort('rank')} aria-sort={sort === 'rank' ? 'ascending' : 'none'} className="uppercase tracking-[0.1em] hover:text-txt">
                  #{arrow('rank')}
                </button>
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                <button type="button" onClick={() => setSort('name')} aria-sort={sort === 'name' ? 'ascending' : 'none'} className="uppercase tracking-[0.1em] hover:text-txt">
                  Launch{arrow('name')}
                </button>
              </th>
              <th scope="col" className="hidden px-3 py-2.5 font-semibold sm:table-cell">Group</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Platform score</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                <button type="button" onClick={() => setSort('price')} aria-sort={sort === 'price' ? 'ascending' : 'none'} className="uppercase tracking-[0.1em] hover:text-txt">
                  Price{arrow('price')}
                </button>
              </th>
              <th scope="col" className="hidden px-3 py-2.5 font-semibold md:table-cell">
                <button type="button" onClick={() => setSort('date')} aria-sort={sort === 'date' ? 'descending' : 'none'} className="uppercase tracking-[0.1em] hover:text-txt">
                  Launched{arrow('date')}
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug} className="border-t border-line align-top">
                <td className="num px-3 py-3 text-[11.5px] text-dim">{r.trank}</td>
                <td className="px-3 py-3">
                  <a href={`/site/${r.slug}/`} className="font-semibold text-txt hover:text-accent">
                    {r.name}
                  </a>
                  <span className="mt-0.5 block max-w-[62ch] text-[11.5px] leading-snug text-mut">{r.line}</span>
                </td>
                <td className="hidden px-3 py-3 text-mut sm:table-cell">{r.groupName}</td>
                <td className="px-3 py-3 text-mut">
                  {r.metric}
                  <span className="mt-0.5 block text-[10.5px] text-dim">{r.source}</span>
                </td>
                <td className="px-3 py-3 text-mut">{r.price}</td>
                <td className="hidden whitespace-nowrap px-3 py-3 text-mut md:table-cell">{r.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-[13px] text-txt">No launch matches that filter.</p>
            <button
              type="button"
              onClick={() => {
                setQ('');
                setGroup('');
              }}
              className="btn mt-3"
            >
              Clear the filter
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
