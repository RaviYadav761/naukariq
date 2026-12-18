'use client';

import { useRef, useState } from 'react';

const SOURCES = ['Show HN', 'Launch HN', 'GitHub', 'Lobsters', 'toolhype.dev'];

function chipClass(on: boolean) {
  return `inline-flex min-h-[44px] items-center rounded-full px-4 text-[12px] ${
    on ? 'bg-ink font-semibold text-onink' : 'border border-line bg-surf2 text-mut hover:text-txt'
  }`;
}

/** Filters the launch cards below it by the platform that announced them. Works without JS too: every card shows. */
export default function SourceFilter({ children, counts }: { children: React.ReactNode; counts: Record<string, number> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState('all');

  function pick(source: string) {
    setActive(source);
    const root = ref.current;
    if (!root) return;
    root.querySelectorAll<HTMLElement>('[data-source]').forEach((el) => {
      const show = source === 'all' || el.getAttribute('data-source') === source;
      el.style.display = show ? '' : 'none';
    });
  }

  return (
    <div>
      <div className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible" role="group" aria-label="Filter by the platform that announced the launch">
        <button type="button" onClick={() => pick('all')} aria-pressed={active === 'all'} className={chipClass(active === 'all')}>
          All sources
        </button>
        {SOURCES.map((s) => (
          <button key={s} type="button" onClick={() => pick(s)} aria-pressed={active === s} className={chipClass(active === s)}>
            {s}
            {counts[s] ? ` ${counts[s]}` : ''}
          </button>
        ))}
      </div>
      <div ref={ref}>{children}</div>
    </div>
  );
}
