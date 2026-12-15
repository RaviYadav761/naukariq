import type { Metadata } from 'next';
import Link from 'next/link';
import { BY_DAY, DAYS, prettyDate } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, RelCard, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Launches by day | NaukriQ',
  description: 'Every day we track, with the launches announced that day in traction order. Newest first.',
  alternates: { canonical: '/day/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function DayIndex() {
  const cards = DAYS.slice(0, 30);
  return (
    <Shell active="/latest/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Days']]} />
      <Eyebrow>By day</Eyebrow>
      <H1>What launched, day by day.</H1>
      <Lede>
        Every day back to {prettyDate(DAYS[DAYS.length - 1])}, newest first. Each day lists the launches announced then, in
        traction order.
      </Lede>
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((d) => (
          <RelCard key={d} href={`/day/${d}/`} title={prettyDate(d)} sub={`${BY_DAY[d].length} launches`} />
        ))}
      </div>
      <p className="mt-4 text-[11.5px] text-dim">
        Days with fewer than three launches are listed inside{' '}
        <Link className="text-mut hover:text-txt" href="/latest/">latest launches</Link> instead of getting their own page.
      </p>
    </Shell>
  );
}
