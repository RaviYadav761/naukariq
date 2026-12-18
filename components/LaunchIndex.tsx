import Link from 'next/link';
import { ORDER, ROWS, prettyDate } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Note, RowList, Shell } from '@/components/ui';
import SourceFilter from '@/components/SourceFilter';

// The launch index: page 1 lives at /site/, later pages at /site/page/<n>/.
// It exists so every launch page has a hub that links to it, including the
// pages that stay noindex for readers to reach but crawlers to skip.
export const PER_PAGE = 100;
export const PAGE_COUNT = Math.max(1, Math.ceil(ORDER.length / PER_PAGE));

export function pageHref(page: number): string {
  return page <= 1 ? '/site/' : `/site/page/${page}/`;
}

export default function LaunchIndex({ page }: { page: number }) {
  const start = (page - 1) * PER_PAGE;
  const items = ORDER.slice(start, start + PER_PAGE);
  const counts: Record<string, number> = {};
  for (const r of items) counts[r.source] = (counts[r.source] || 0) + 1;
  const first = start + 1;
  const last = start + items.length;
  return (
    <Shell active="/latest/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'All launches']]} />
      <Eyebrow>Index</Eyebrow>
      <H1>Every launch in the directory.</H1>
      <Lede>
        {ROWS.length} launches, in launch-traction order. This page shows {first} to {last} of {ROWS.length}
        {PAGE_COUNT > 1 ? <> (page {page} of {PAGE_COUNT})</> : null}. Each name opens the launch&apos;s own page with its
        score, launch date and domain rank where it has one.
      </Lede>
      <p className="mt-3 text-[12px] text-dim">Showing {items.length} of {ORDER.length} launches</p>
      <SourceFilter counts={counts}>
        <div className="mt-4">
          <RowList items={items} />
        </div>
      </SourceFilter>
      {PAGE_COUNT > 1 ? (
        <nav aria-label="Launch index pages" className="mt-5 flex flex-wrap items-center gap-1.5">
          {page > 1 ? (
            <Link
              href={pageHref(page - 1)}
              className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-4 text-[12px] text-mut hover:text-txt"
            >
              ← Previous
            </Link>
          ) : null}
          {Array.from({ length: PAGE_COUNT }, (_, i) => i + 1).map((n) => (
            <Link
              key={n}
              href={pageHref(n)}
              aria-current={n === page ? 'page' : undefined}
              className={
                n === page
                  ? 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-ink px-3 text-[12px] font-semibold text-onink'
                  : 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-line bg-surf2 px-3 text-[12px] text-mut hover:text-txt'
              }
            >
              {n}
            </Link>
          ))}
          {page < PAGE_COUNT ? (
            <Link
              href={pageHref(page + 1)}
              className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-4 text-[12px] text-mut hover:text-txt"
            >
              Next →
            </Link>
          ) : null}
        </nav>
      ) : null}
      <Note>
        Traction order is the score each launch&apos;s own platform reported, never an estimate. A Tranco figure, where
        there is one, is a domain popularity rank aggregated over about 30 days, not a visit count. The newest build is
        dated {prettyDate(ORDER[0]?.date || '')} at the top of the list.
      </Note>
    </Shell>
  );
}
