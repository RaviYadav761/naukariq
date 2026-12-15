import type { Metadata } from 'next';
import Link from 'next/link';
import { CATNAME, ORDER, ROWS, metricLabel } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell } from '@/components/ui';
import { JsonLd, listLd } from '@/components/JsonLd';

export const metadata: Metadata = {
  title: 'Top launches by traction | NaukriQ',
  description: `The ${ROWS.length} launches NaukriQ tracks, ordered by the traction they got at launch, with domain popularity rank where a launch owns its domain.`,
  alternates: { canonical: '/top/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function TopPage() {
  return (
    <Shell active="/top/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Top']]} />
      <JsonLd
        data={listLd({
          name: 'Top launches by traction',
          description: `The ${ROWS.length} launches NaukriQ tracks, ordered by the traction they got at launch.`,
          url: 'https://naukriq.me/top/',
          items: ORDER.map((x) => ({ name: x.name, url: `https://naukriq.me/site/${x.slug}/` })),
        })}
      />      <Eyebrow>Top websites</Eyebrow>
      <H1>Top by launch traction.</H1>
      <Lede>
        Ordered by the score each launch&apos;s own platform reports: Hacker News points, GitHub stars, toolhype buzz or
        Lobsters score. The separate Tranco figure on each page is a domain popularity rank, not a visit count.
      </Lede>
      <div className="mt-5">
        {ORDER.map((r) => (
          <div key={r.slug} className="grid grid-cols-[36px_1fr_auto] items-baseline gap-3 border-b border-line py-2.5">
            <span className="text-[11px] tabular-nums text-dim">{r.trank}</span>
            <Link href={`/site/${r.slug}/`} className="min-w-0 truncate text-[13.5px] font-semibold text-txt hover:text-accent">{r.name}</Link>
            <span className="whitespace-nowrap text-[11px] text-dim">{metricLabel(r)} · {CATNAME[r.category] || 'Other'}</span>
          </div>
        ))}
      </div>
      <Note>
        Nothing here is a quality score. It is the traction each launch got on the platform that announced it, in one
        order, with the source named on every launch page.
      </Note>
    </Shell>
  );
}
