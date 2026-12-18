'use client';

import { useEffect, useState } from 'react';

const KEY = 'nq:saved';

export function readSaved(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeSaved(list: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 500)));
    window.dispatchEvent(new Event('nq:saved-changed'));
  } catch {
    /* storage full or blocked: the button simply does nothing */
  }
}

export function useSaved() {
  const [list, setList] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setList(readSaved());
    sync();
    window.addEventListener('nq:saved-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('nq:saved-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const toggle = (slug: string) => {
    const cur = readSaved();
    writeSaved(cur.includes(slug) ? cur.filter((s) => s !== slug) : [...cur, slug]);
  };
  return { list, toggle, has: (s: string) => list.includes(s) };
}

/** Bookmark toggle. Saves to this browser only, no account, no server. */
export function SaveButton({ slug, name, size = 'sm' }: { slug: string; name: string; size?: 'sm' | 'md' }) {
  const { has, toggle } = useSaved();
  const on = has(slug);
  const cls =
    size === 'sm'
      ? 'grid h-7 w-7 place-items-center rounded-full border border-line bg-surf text-dim transition-colors hover:border-line2 hover:text-txt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg'
      : 'inline-flex items-center gap-2 rounded-full border border-line bg-surf px-4 py-[9px] text-[12.5px] text-mut transition-colors hover:border-line2 hover:text-txt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg';
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(slug);
      }}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from saved` : `Save ${name}`}
      title={on ? 'Saved in this browser' : 'Save for later'}
      className={cls}
    >
      <svg viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden>
        <path d="M6 4h12v16l-6-4.2L6 20V4Z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {size === 'md' ? <span>{on ? 'Saved' : 'Save'}</span> : null}
    </button>
  );
}

export type SavedRow = {
  slug: string;
  name: string;
  domain: string;
  category: string;
  metric: string;
  score: number;
  date: string;
  shot: boolean;
};

/** The /saved/ list. Reads this browser's bookmarks and matches them to launches. */
export function SavedList({ rows }: { rows: SavedRow[] }) {
  const { list, toggle } = useSaved();
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const items = list.map((s) => bySlug.get(s)).filter((x): x is SavedRow => Boolean(x));
  const missing = list.length - items.length;

  if (!list.length) {
    return (
      <div className="mt-8 rounded-[18px] border border-line bg-surf p-6">
        <p className="text-[14px] font-semibold text-txt">Nothing saved yet.</p>
        <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-mut">
          Press the bookmark on any launch card or launch page and it shows up here. Saved launches live in this
          browser only: no account, nothing sent to a server.
        </p>
        <a href="/latest/" className="mt-4 inline-flex rounded-full bg-ink px-4 py-[9px] text-[12.5px] font-semibold text-onink">
          Browse all launches
        </a>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <p className="text-[12px] text-dim">
        {items.length} saved in this browser. Nothing here is sent to a server.
      </p>
      <ul className="mt-4 divide-y divide-line border-t border-line">
        {items.map((r) => (
          <li key={r.slug} className="flex items-center gap-3 py-3">
            <a href={`/site/${r.slug}/`} className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold text-txt hover:text-accent">{r.name}</span>
              <span className="block truncate text-[11.5px] text-dim">
                {r.domain} · {r.category} · {r.metric}
              </span>
            </a>
            <span className="shrink-0 text-[11.5px] tabular-nums text-dim">#{r.score.toFixed(1)}</span>
            <button
              type="button"
              onClick={() => toggle(r.slug)}
              className="shrink-0 rounded-full border border-line px-2.5 py-1 text-[11px] text-mut hover:border-line2 hover:text-txt"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      {missing > 0 ? (
        <p className="mt-3 text-[11.5px] text-dim">
          {missing} saved {missing === 1 ? 'launch is' : 'launches are'} no longer in the directory, so not shown.
        </p>
      ) : null}
    </div>
  );
}
