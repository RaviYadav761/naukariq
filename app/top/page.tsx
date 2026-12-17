import type { Metadata } from 'next';
import Link from 'next/link';
import { CATNAME, ORDER, ROWS, metricLabel, rowLabel } from '@/lib/data';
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
          <div key={r.slug} className="grid grid-cols-[36px_1fr] items-baseline gap-x-3 gap-y-0.5 border-b border-line py-2.5 sm:grid-cols-[36px_1fr_auto]">
            <span className="text-[11px] tabular-nums text-dim">{r.trank}</span>
            <Link href={`/site/${r.slug}/`} className="min-w-0 break-words text-[13.5px] font-semibold text-txt hover:text-accent">{r.name}{rowLabel(r).domain ? <span className="ml-1.5 font-normal text-[11px] text-dim">{rowLabel(r).domain}</span> : null}</Link>
            <span className="col-start-2 text-[11px] text-dim sm:col-start-3 sm:row-start-1 sm:whitespace-nowrap">Score {Math.floor(r.score || 0)}/100 · {metricLabel(r)} · {CATNAME[r.category] || 'Other'}</span>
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
