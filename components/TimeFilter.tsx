'use client';

import { useEffect, useMemo, useState } from 'react';

export type Range = 'all' | 'today' | 'week' | 'month';

const LABEL: [Range, string][] = [
  ['all', 'Everything'],
  ['today', 'Today'],
  ['week', 'This week'],
  ['month', 'This month'],
];

export type FilterOption = { value: string; label: string; count: number };

type Props = {
  counts: Record<Range, number>;
  pricing: FilterOption[];
  categories: FilterOption[];
  sources: FilterOption[];
};

/**
 * One list, one set of filters. Every row is rendered once on the page and this
 * only hides what falls outside the chosen window, price, category and source,
 * so there is no second copy of the list anywhere. The choices live in the URL
 * (?range=week&price=free&cat=dev&src=github) so a link opens the same view.
 */
export default function TimeFilter({ counts, pricing, categories, sources }: Props) {
  const [range, setRange] = useState<Range>('all');
  const [price, setPrice] = useState('');
  const [cat, setCat] = useState('');
  const [src, setSrc] = useState('');
  const [shown, setShown] = useState<number | null>(null);

  const apply = (next?: { range?: Range; price?: string; cat?: string; src?: string }) => {
    const r = next?.range ?? range;
    const p = next?.price ?? price;
    const c = next?.cat ?? cat;
    const s = next?.src ?? src;
    if (next?.range) setRange(r);
    if (next?.price !== undefined) setPrice(p);
    if (next?.cat !== undefined) setCat(c);
    if (next?.src !== undefined) setSrc(s);

    const today = new Date();
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    const back = (days: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() - days);
      return iso(d);
    };
    const cutoff = r === 'today' ? iso(today) : r === 'week' ? back(6) : r === 'month' ? back(29) : '';

    const nodes = document.querySelectorAll<HTMLElement>('[data-date]');
    const shownDays = new Set<string>();
    let visible = 0;
    nodes.forEach((n) => {
      const d = n.getAttribute('data-date') || '';
      const keep =
        (!cutoff || d >= cutoff) &&
        (!p || n.getAttribute('data-price') === p) &&
        (!c || n.getAttribute('data-cat') === c) &&
        (!s || n.getAttribute('data-src') === s);
      n.hidden = !keep;
      if (keep) {
        shownDays.add(d);
        visible += 1;
      }
    });
    // A day header only survives if at least one row under it survived.
    document.querySelectorAll<HTMLElement>('[data-day]').forEach((h) => {
      const d = h.getAttribute('data-day') || '';
      h.hidden = !shownDays.has(d);
    });
    // The card that wraps a day's rows has to go too, or an empty white band stays.
    document.querySelectorAll<HTMLElement>('[data-daybox]').forEach((box) => {
      const d = box.getAttribute('data-daybox') || '';
      box.hidden = !shownDays.has(d);
    });
    const empty = document.getElementById('nq-empty');
    if (empty) empty.hidden = shownDays.size > 0;
    setShown(visible);

    const params = new URLSearchParams();
    if (r !== 'all') params.set('range', r);
    if (p) params.set('price', p);
    if (c) params.set('cat', c);
    if (s) params.set('src', s);
    const q = params.toString();
    window.history.replaceState(null, '', q ? `/latest/?${q}` : '/latest/');
  };

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const r = q.get('range');
    const init = {
      range: (r === 'week' || r === 'month' || r === 'today' ? r : 'all') as Range,
      price: q.get('price') || '',
      cat: q.get('cat') || '',
      src: q.get('src') || '',
    };
    apply(init);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = range !== 'all' || price !== '' || cat !== '' || src !== '';
  const total = useMemo(() => counts.all, [counts.all]);

  const sel =
    'min-h-[44px] rounded-full border border-line bg-surf px-3 text-[12px] text-mut transition-colors hover:border-line2 hover:text-txt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg';

  return (
    <div>
      <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
        <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-dim">Show</span>
        {LABEL.map(([key, label]) => {
          const on = range === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => apply({ range: key })}
              aria-pressed={on}
              className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-3.5 text-[12px] transition-colors active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
                on ? 'border-ink bg-ink font-semibold text-onink' : 'border-line bg-surf text-mut hover:border-line2 hover:text-txt'
              }`}
            >
              {label} <span className={on ? 'opacity-70' : 'text-dim'}>{counts[key]}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="f-price">Pricing</label>
        <select id="f-price" value={price} onChange={(e) => apply({ price: e.target.value })} className={sel}>
          <option value="">Any pricing</option>
          {pricing.map((o) => (
            <option key={o.value} value={o.value}>{o.label} ({o.count})</option>
          ))}
        </select>

        <label className="sr-only" htmlFor="f-cat">Category</label>
        <select id="f-cat" value={cat} onChange={(e) => apply({ cat: e.target.value })} className={sel}>
          <option value="">All categories</option>
          {categories.map((o) => (
            <option key={o.value} value={o.value}>{o.label} ({o.count})</option>
          ))}
        </select>

        <label className="sr-only" htmlFor="f-src">Platform</label>
        <select id="f-src" value={src} onChange={(e) => apply({ src: e.target.value })} className={sel}>
          <option value="">Every platform</option>
          {sources.map((o) => (
            <option key={o.value} value={o.value}>{o.label} ({o.count})</option>
          ))}
        </select>

        {active ? (
          <button
            type="button"
            onClick={() => apply({ range: 'all', price: '', cat: '', src: '' })}
            className="min-h-[44px] rounded-full border border-line px-3 text-[12px] text-mut hover:border-line2 hover:text-txt"
          >
            Clear filters
          </button>
        ) : null}

        <span aria-live="polite" className="text-[11.5px] text-dim">
          {shown === null ? `${total} launches` : `${shown} of ${total} launches`}
        </span>
      </div>
    </div>
  );
}
