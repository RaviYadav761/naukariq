import type { Metadata } from 'next';
import Link from 'next/link';
import {
  CATNAME, CATS, ORDER, ROWS, SNAPSHOT_TAKEN_AT, TODAY, metricLabel, prettyDate, rankLine, scoreChange, sourceLabel,
} from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Nav, Note, SectionTitle, Shell, WRAP } from '@/components/ui';
import { Mark40, Reveal } from '@/components/motion';

export const metadata: Metadata = {
  title: `Top rankings: ${ROWS.length} launches ranked by traction | NaukriQ`,
  description: `${ROWS.length} launches ranked by the traction each one got on the platform that announced it, with the platform score, the domain popularity rank where there is one, and the launch date. No traffic estimates.`,
  alternates: { canonical: '/rankings/', types: { 'application/rss+xml': '/feed.xml' } },
};

// A launch-traction ranking, in the shape of a traffic ranking. The difference is
// stated on the page: NaukriQ measures what platforms publish at launch, not
// monthly visits, bounce rate or pages per visit.
export default function RankingsPage() {
  // A column of dashes reads as broken. The snapshot only carries a change for a
  // launch whose score actually moved, so render the column only when one did.
  const hasChange = ORDER.some((r) => {
    const d = scoreChange(r);
    return d !== null && d !== 0;
  });
  const top = ORDER.slice(0, 10);
  const podium = ORDER.slice(0, 3);
  const byCat = CATS.map(([c, n]) => ({ c, n, rows: ORDER.filter((r) => r.category === c) }));
  const withTranco = ORDER.filter((r) => r.traffic && !r.hosted_on).length;
  const sources = [...new Set(ORDER.map((r) => sourceLabel(r.source)))];

  return (
    <Shell active="/rankings/">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: `Top rankings: ${ROWS.length} launches ranked by traction`,
            description: `${ROWS.length} launches ranked by the traction each one got on the platform that announced it, with the platform score, the domain popularity rank where there is one, and the launch date.`,
            url: 'https://naukriq.me/rankings/',
            isPartOf: { '@type': 'WebSite', name: 'NaukriQ', url: 'https://naukriq.me/' },
            mainEntity: {
              '@type': 'ItemList',
              name: 'Launches ranked by launch traction',
              numberOfItems: ORDER.length,
              itemListOrder: 'https://schema.org/ItemListOrderDescending',
              itemListElement: ORDER.slice(0, 50).map((r, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: r.name,
                url: `https://naukriq.me/site/${r.slug}/`,
              })),
            },
          }),
        }}
      />
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Rankings']]} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
        <div>
          <Eyebrow>Snapshot {prettyDate(TODAY)}</Eyebrow>
          <H1>Every launch, ranked.</H1>
          <Lede>
            {ROWS.length} launches in one table, ordered by the traction each one got on the platform that announced it:
            Show HN and Launch HN points, GitHub stars, Lobsters score or toolhype buzz. Each row also carries the domain popularity
            rank where the launch owns its domain, and the date it launched.
          </Lede>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 border-t border-line pt-3 text-[12.5px] text-dim">
          {[
            ['ranked', String(ROWS.length)],
            ['with a Tranco rank', `${withTranco}`],
            ['categories', String(CATS.length)],
            ['sources', String(sources.length)],
          ].map(([k, v], i) => (
            <span key={k} className="inline-flex items-baseline gap-1.5">
              {i > 0 ? <span aria-hidden className="mr-1 text-line2">·</span> : null}
              <span className="num text-[14px] font-medium text-txt">{v}</span>
              <span>{k}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6 border-l-2 border-accent2 pl-5">
        <p className="eyebrow">What is being ranked</p>
        <p className="mt-2 max-w-[80ch] text-[14px] leading-relaxed text-txt">
          <b className="font-semibold">Launch traction</b>: the number the announcing platform published for that launch
          (Show HN and Launch HN points, GitHub stars, Lobsters score, toolhype buzz), turned into a 0-100 percentile within its own platform so different platforms
          can be compared. It is not a traffic rank, and no row is paid for. The Tranco column is a separate domain
          popularity rank and only exists where the launch owns its domain.
        </p>
      </div>

      <div className="mt-5 border-l-2 border-line2 pl-5">
        <p className="eyebrow">And what it is not</p>
        <p className="mt-2 max-w-[80ch] text-[13px] leading-relaxed text-mut">
          Not a traffic chart. NaukriQ does not measure visits, bounce rate, pages per visit or time on site, so none of
          those numbers appear here, and where a site&apos;s traffic is unknown this page says so instead of estimating it.
          The Tranco figure is a rank, not a visit count.
        </p>
      </div>

      <SectionTitle note="The three strongest launches in the directory, by the score their own platform reported.">
        The top three
      </SectionTitle>
      <div className="grid gap-3 lg:grid-cols-3">
        {podium.map((r, i) => (
          <Reveal key={r.slug} delay={i * 60} className={i === 0 ? 'lg:row-span-2' : ''}>
            <Link
              href={`/site/${r.slug}/`}
              className={`lift group flex h-full flex-col rounded-[12px] border border-line bg-surf2 ${
                i === 0 ? 'p-6' : 'p-4'
              }`}
            >
              <div className="flex items-start justify-between">
                <Mark40 domain={r.domain} name={r.name} size={i === 0 ? 56 : 40} />
                <span className={`num leading-none text-accent ${i === 0 ? 'text-[38px]' : 'text-[24px]'}`}>#{i + 1}</span>
              </div>
              <p className={`mt-3 truncate font-semibold text-txt group-hover:text-accent ${i === 0 ? 'text-[22px] tracking-[-0.03em]' : 'text-[15px]'}`}>{r.name}</p>
              <p className="truncate text-[11.5px] text-dim">{r.domain}</p>
              <p className="mt-3 text-[12px] text-mut">Score {Math.floor(r.score || 0)}/100 · {metricLabel(r)}</p>
              <p className="mt-1 text-[11px] text-dim">{rankLine(r)}</p>
              <span className="bar mt-3 block">
                <i style={{ width: `${Math.min(100, Math.max(6, Math.round(r.score || 0)))}%` }} />
              </span>
            </Link>
          </Reveal>
        ))}
      </div>

      <SectionTitle
        note={
          hasChange
            ? `Every launch in traction order. Change is the move in the platform's own count since the ${SNAPSHOT_TAKEN_AT ? prettyDate(SNAPSHOT_TAKEN_AT) : 'first'} snapshot; a dash means no change recorded yet.`
            : `Every launch in traction order. No launch's platform count has moved since the ${SNAPSHOT_TAKEN_AT ? prettyDate(SNAPSHOT_TAKEN_AT) : 'first'} snapshot, so there is no change column to show.`
        }
      >
        The full ranking
      </SectionTitle>
      <div className="surface md:hidden">
        <ol>
          {ORDER.map((r) => (
            <li key={r.slug} className="border-t border-line px-3 py-3 first:border-t-0">
              <div className="flex items-baseline gap-2.5">
                <span className="num w-8 shrink-0 text-[11px] text-dim">{r.trank}</span>
                <Link href={`/site/${r.slug}/`} className="min-w-0 flex-1 break-words text-[14px] font-semibold text-txt hover:text-accent">{r.name}</Link>
                <span className="num shrink-0 text-[13px] font-semibold text-txt">{Math.floor(r.score || 0)}<span className="text-[10px] font-normal text-dim">/100</span></span>
              </div>
              <p className="mt-1 pl-[42px] text-[11.5px] text-mut">{CATNAME[r.category] || 'Other'} · {metricLabel(r)} · {sourceLabel(r.source)}</p>
              <p className="mt-0.5 pl-[42px] text-[11px] text-dim">{r.domain} · launched {prettyDate(r.date)}{r.traffic && !r.hosted_on ? ` · Tranco #${r.traffic.toLocaleString('en-US')}` : ''}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="hidden overflow-x-auto surface md:block">
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className="bg-surf2 text-[9.5px] uppercase tracking-[0.1em] text-dim">
            <tr>
              <th className="px-3 py-2.5 font-semibold">#</th>
              <th className="px-3 py-2.5 font-semibold">Launch</th>
              <th className="px-3 py-2.5 font-semibold">Category</th>
              <th className="px-3 py-2.5 font-semibold">Score (0-100)</th>
              <th className="hidden px-3 py-2.5 font-semibold lg:table-cell">Scale</th>
              {hasChange ? <th className="px-3 py-2.5 font-semibold">Change</th> : null}
              <th className="px-3 py-2.5 font-semibold">Tranco rank</th>
              <th className="px-3 py-2.5 font-semibold">Launched</th>
            </tr>
          </thead>
          <tbody>
            {ORDER.map((r) => {
              const d = scoreChange(r);
              return (
                <tr key={r.slug} className="border-t border-line transition-colors hover:bg-surf2">
                  <td className="px-3 py-2.5 tabular-nums text-dim">{r.trank}</td>
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/site/${r.slug}/`}
                      title={`Rank #${r.trank} of ${ROWS.length} by launch traction: ${metricLabel(r)} from ${sourceLabel(r.source)}. Not a traffic rank.`}
                      className="font-medium text-txt hover:text-accent"
                    >
                      {r.name}
                    </Link>
                    <span className="mt-0.5 block text-[10.5px] text-dim">{r.domain}</span>
                  </td>
                  <td className="px-3 py-2.5 text-mut">{CATNAME[r.category] || 'Other'}</td>
                  <td className="px-3 py-2.5 text-mut">
                    <b className="font-semibold text-txt">{Math.floor(r.score || 0)}</b><span className="text-dim">/100</span>
                    <span className="mt-0.5 block text-[10.5px] text-dim">{metricLabel(r)} · {sourceLabel(r.source)}</span>
                  </td>
                  <td className="hidden px-3 py-2.5 lg:table-cell">
                    <span className="bar block w-[74px]">
                      <i style={{ width: `${Math.min(100, Math.max(4, Math.round(r.score || 0)))}%` }} />
                    </span>
                  </td>
                  {hasChange ? (
                    <td className="px-3 py-2.5 tabular-nums text-mut">
                      {d === null || d === 0 ? '—' : d > 0 ? `+${d.toLocaleString('en-US')}` : d.toLocaleString('en-US')}
                    </td>
                  ) : null}
                  <td className="px-3 py-2.5 text-mut">
                    {r.traffic && !r.hosted_on ? (
                      <>
                        #{r.traffic.toLocaleString('en-US')}
                        <span className="mt-0.5 block text-[10.5px] text-dim">checked {r.rank_date}</span>
                      </>
                    ) : (
                      <span className="text-dim">{r.hosted_on ? 'no rank of its own' : 'not listed'}</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-mut">{prettyDate(r.date)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <SectionTitle note="Same launches, grouped the way the rest of the directory groups them.">
        Browse by category
      </SectionTitle>
      <div className="flex flex-wrap gap-2">
        {byCat.map(({ c, n, rows }) => (
          <Link
            key={c}
            href={`/category/${c}/`}
            className="rounded-full border border-line bg-surf px-3 py-1.5 text-[11.5px] text-mut hover:text-txt"
          >
            {n} <span className="text-dim">({rows.length})</span>
          </Link>
        ))}
      </div>

      <Note>
        How the columns are built. <b className="font-semibold text-txt">Platform score</b> is the number the announcing
        platform itself reports for this launch, with the source named under it and the date it was read on the launch
        page. <b className="font-semibold text-txt">Tranco rank</b> is a domain popularity rank aggregated over about 30
        days, checked {ORDER.find((r) => r.rank_date)?.rank_date || 'when the data was refreshed'}; it belongs to the domain,
        not to the launch, and a launch hosted on someone else&apos;s platform has no rank of its own.{' '}
        {hasChange ? (
          <>
            <b className="font-semibold text-txt">Change</b> compares today&apos;s platform count with the snapshot taken on{' '}
            {SNAPSHOT_TAKEN_AT ? prettyDate(SNAPSHOT_TAKEN_AT) : 'the first build'}.
          </>
        ) : null}
      </Note>
      <p className="mt-4 text-[12px] text-dim">
        <Link href="/top/" className="link-u text-mut hover:text-txt">Top by traction</Link>
        {' · '}
        <Link href="/latest/" className="link-u text-mut hover:text-txt">Newest launches</Link>
        {' · '}
        <Link href="/category/" className="link-u text-mut hover:text-txt">All categories</Link>
        {' · '}
        <Link href="/month/" className="link-u text-mut hover:text-txt">By month</Link>
        {' · '}
        <Link href="/from/" className="link-u text-mut hover:text-txt">By source</Link>
      </p>
    </Shell>
  );
}
