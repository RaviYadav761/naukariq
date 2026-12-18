import type { Metadata } from 'next';
import Link from 'next/link';
import { CATNAME, DAY_SET, ROWS, TODAY, WEEK_START, metricLabel, prettyDate, sourceLabel } from '@/lib/data';
import { CatNav, Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';
import TimeFilter from '@/components/TimeFilter';

export const metadata: Metadata = {
  title: 'Latest launches: every new website and tool, newest first | NaukriQ',
  description: `All ${ROWS.length} launches NaukriQ tracks in one list, newest first, with a Today / This week / This month filter. The number on the left is the launch's all-time traction rank.`,
  alternates: { canonical: '/latest/', types: { 'application/rss+xml': '/feed.xml' } },
};

const srcSlug = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const back = (days: number) => {
  const d = new Date(`${TODAY}T00:00:00Z`);
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
};

export default function LatestPage() {
  const bydate = [...ROWS].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const blocks: { day: string; rows: typeof ROWS }[] = [];
  for (const r of bydate) {
    const last = blocks[blocks.length - 1];
    if (!last || last.day !== r.date) blocks.push({ day: r.date, rows: [r] });
    else last.rows.push(r);
  }

  const weekFrom = WEEK_START > back(6) ? WEEK_START : back(6);
  const counts = {
    all: ROWS.length,
    today: ROWS.filter((r) => r.date === TODAY).length,
    week: ROWS.filter((r) => r.date >= weekFrom).length,
    month: ROWS.filter((r) => r.date >= back(29)).length,
  };

  // Filter options come from the data itself, with the count each choice would show.
  const tally = (key: (r: (typeof ROWS)[number]) => string) => {
    const m = new Map<string, number>();
    ROWS.forEach((r) => {
      const k = key(r);
      if (!k) return;
      m.set(k, (m.get(k) || 0) + 1);
    });
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const priceLabel: Record<string, string> = { free: 'Free', paid: 'Paid', freemium: 'Freemium', unknown: 'Not stated' };
  const pricingOptions = tally((r) => r.pricing).map(([v, count]) => ({ value: v, label: priceLabel[v] || v, count }));
  const categoryOptions = tally((r) => r.category).map(([v, count]) => ({ value: v, label: CATNAME[v] || 'Other', count }));
  // One label per source, the same label the homepage counts, so "Show HN 185" on
  // the front page and the Show HN filter here can never disagree.
  const sourceOptions = tally((r) => sourceLabel(r.source))
    .map(([v, count]) => ({ value: srcSlug(v), label: v, count }))
    .sort((a, b) => b.count - a.count);

  return (
    <Shell active="/latest/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Latest']]} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.45fr_0.55fr] lg:items-end">
        <div>
          <Eyebrow>One list, newest first</Eyebrow>
          <H1>Everything that just shipped.</H1>
          <Lede>
            All {ROWS.length} launches we track, newest first. Use the filter for today, this week or this month. The
            number on the left is the launch&apos;s all-time traction rank, not its place in this list.
          </Lede>
        </div>
        <div className="rounded-[20px] border border-line bg-surf p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-dim">This week</p>
          <p className="disp mt-2 text-[30px] leading-none tabular-nums">{counts.week}</p>
          <p className="mt-1 text-[11.5px] text-dim">launches since {prettyDate(weekFrom)}</p>
        </div>
      </div>

      <div className="mt-7">
        <TimeFilter
          counts={counts}
          pricing={pricingOptions}
          categories={categoryOptions}
          sources={sourceOptions}
        />
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'Every launch, newest first',
            url: 'https://naukriq.me/latest/',
            isPartOf: { '@type': 'WebSite', name: 'NaukriQ', url: 'https://naukriq.me/' },
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: ROWS.length,
              itemListOrder: 'https://schema.org/ItemListOrderDescending',
              itemListElement: ROWS.slice(0, 50).map((r, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: r.name,
                url: `https://naukriq.me/site/${r.slug}/`,
              })),
            },
          }),
        }}
      />

      <CatNav />

      <div className="mt-8">
        {blocks.map((b) => (
          <section key={b.day}>
            <div data-day={b.day} className="mb-2 flex items-baseline gap-3 px-1 pt-4">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.13em] text-dim">
                {DAY_SET.has(b.day) ? (
                  <Link href={`/day/${b.day}/`} className="hover:text-txt">{prettyDate(b.day)}</Link>
                ) : (
                  prettyDate(b.day)
                )}
              </p>
              <span className="text-[10.5px] text-dim">{b.rows.length}</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            <div data-daybox={b.day} className="rounded-[18px] border border-line bg-surf px-4 sm:px-5">
              {b.rows.map((r) => (
                <div
                  key={r.slug}
                  data-date={r.date}
                  data-price={r.pricing}
                  data-cat={r.category}
                  data-src={srcSlug(sourceLabel(r.source))}
                  className={`group grid items-center gap-3 border-b border-line py-3 last:border-b-0 ${r.hasShot ? 'grid-cols-[34px_72px_1fr_auto]' : 'grid-cols-[34px_1fr_auto]'}`}
                >
                  <span className="disp text-[12px] tabular-nums text-dim">{r.trank}</span>
                  {/* The top of the launch's own screenshot, same crop as the cards, so a
                      reader can tell a game from a dashboard without opening it. */}
                  {r.hasShot ? (
                    <span className="relative block h-[46px] w-[72px] overflow-hidden rounded-[8px] border border-line/70 bg-surf2">
                      <img
                        src={`/shots-w/${r.slug}.webp`}
                        srcSet={`/shots-w/${r.slug}-400.webp 400w, /shots-w/${r.slug}.webp 760w`}
                        sizes="72px"
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-x-0 top-0 h-[210%] w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                      />
                    </span>
                  ) : null}
                  <span className="min-w-0">
                    <Link href={`/site/${r.slug}/`} className="block truncate text-[13.5px] font-semibold text-txt group-hover:text-accent">
                      {r.name}
                    </Link>
                    <span className="block truncate text-[10.5px] text-dim">{metricLabel(r)}</span>
                  </span>
                  <span className="whitespace-nowrap text-[10.5px] text-dim">{CATNAME[r.category] || 'Other'}</span>
                </div>
              ))}
            </div>
          </section>
        ))}
        <p id="nq-empty" hidden className="py-10 text-center text-[13px] text-dim">
          Nothing launched in that window yet.
        </p>
      </div>
    </Shell>
  );
}
