'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Tool } from '@/lib/tools';

const GROUPS: [string, string, string[]][] = [
  ['all', 'All', []],
  ['files', 'Files', ['Files']],
  ['text', 'Text', ['Text']],
  ['developer', 'Developer', ['Developer']],
  ['video', 'Video', ['Video']],
  ['math', 'Math', ['Math']],
  ['finance', 'Finance', ['Finance']],
  ['dates', 'Dates', ['Dates']],
  ['security', 'Security', ['Security']],
  ['design', 'Design', ['Design']],
  ['other', 'Other', ['Utilities', 'Reading']],
];

export default function ToolsGrid({ tools }: { tools: Tool[] }) {
  const [group, setGroup] = useState('all');

  const counts = useMemo(() => {
    const m: Record<string, number> = { all: tools.length };
    for (const t of tools) {
      const g = GROUPS.find(([, , tags]) => tags.includes(t.tag));
      const key = g ? g[0] : 'other';
      m[key] = (m[key] || 0) + 1;
    }
    return m;
  }, [tools]);

  const shown = useMemo(() => {
    if (group === 'all') return tools;
    const g = GROUPS.find(([key]) => key === group);
    if (!g) return tools;
    return tools.filter((t) => g[2].includes(t.tag));
  }, [tools, group]);

  return (
    <div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {GROUPS.map(([key, label]) => {
          const n = counts[key] || 0;
          if (key !== 'all' && !n) return null;
          const on = group === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setGroup(key)}
              aria-pressed={on}
              className={`rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                on ? 'bg-ink text-onink' : 'border border-line bg-surf text-mut hover:bg-surf2'
              }`}
            >
              {label} <span className={on ? 'text-onink/70' : 'text-dim'}>{n}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shown.map((t) => (
          <Link
            key={t.slug}
            href={`/tools/${t.slug}/`}
            className="group flex min-w-0 flex-col items-center gap-2.5 rounded-2xl p-1 transition-colors hover:bg-surf2"
            aria-label={`${t.name}: ${t.short}`}
          >
            {t.art ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={`/tools/${t.slug}.webp`}
                alt={`${t.name}: ${t.short}`}
                width={400}
                height={400}
                loading="lazy"
                decoding="async"
                className="aspect-square w-full rounded-xl border border-line bg-chip object-cover"
              />
            ) : (
              <span
                aria-hidden
                className="grid aspect-square w-full place-items-center rounded-xl border border-line bg-surf2 text-[22px] font-semibold text-mut"
              >
                {t.name.slice(0, 1)}
              </span>
            )}
            <span className="w-full rounded-full border border-line bg-surf px-3 py-1.5 text-center text-[12px] font-semibold text-txt shadow-[0_1px_2px_rgba(20,20,20,0.05)] transition-colors group-hover:border-ink">
              {t.name}
            </span>
            <span className="line-clamp-2 min-h-[2.4em] w-full px-1 text-center text-[11px] leading-snug text-dim">{t.short}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
