import type { Metadata } from 'next';
import Link from 'next/link';
import { DAY_SET, ROWS, metaLine, prettyDate } from '@/lib/data';
import { CatNav, Crumbs, Eyebrow, H1, Lede, MonthLinks, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Latest launches, day by day | NaukriQ',
  description: `Every one of the ${ROWS.length} launches NaukriQ tracks, newest first, with the day it was announced and the traction it got.`,
  alternates: { canonical: '/latest/' },
};

export default function LatestPage() {
  const bydate = [...ROWS].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const blocks: { day: string; rows: typeof ROWS }[] = [];
  for (const r of bydate) {
    const last = blocks[blocks.length - 1];
    if (!last || last.day !== r.date) blocks.push({ day: r.date, rows: [r] });
    else last.rows.push(r);
  }
  return (
    <Shell active="/latest/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Latest']]} />
      <Eyebrow>Latest websites</Eyebrow>
      <H1>Everything that just shipped.</H1>
      <Lede>
        All {ROWS.length} launches we track, newest first. The number on the left is the launch&apos;s all-time traction
        rank, not its place in this list.
      </Lede>
      <CatNav />
      <MonthLinks />
      <div className="mt-5">
        {blocks.map((b) => (
          <div key={b.day}>
            <p className="mt-5 border-t border-line pt-3 text-[10px] uppercase tracking-[0.1em] text-dim">
              {DAY_SET.has(b.day) ? <Link href={`/day/${b.day}/`} className="hover:text-txt">{prettyDate(b.day)}</Link> : prettyDate(b.day)}
            </p>
            {b.rows.map((r) => (
              <div key={r.slug} className="grid grid-cols-[36px_1fr_auto] items-baseline gap-3 border-b border-line py-2.5">
                <span className="text-[11px] tabular-nums text-dim">{String(r.trank).padStart(2, '0')}</span>
                <Link href={`/site/${r.slug}/`} className="min-w-0 truncate text-[13.5px] font-semibold text-txt hover:text-accent">{r.name}</Link>
                <span className="whitespace-nowrap text-[11px] text-dim">{metaLine(r, true).split(' · ').slice(0, 2).join(' · ')}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Shell>
  );
}
