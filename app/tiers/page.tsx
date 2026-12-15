import type { Metadata } from 'next';
import Link from 'next/link';
import { ORDER, ROWS, metricLabel, tierOf } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell, Tagline } from '@/components/ui';
import { JsonLd, listLd } from '@/components/JsonLd';

export const metadata: Metadata = {
  title: 'Launch tiers: S to D by launch traction | NaukriQ',
  description: `All ${ROWS.length} launches sorted into S, A, B, C and D tiers by the traction each one got at launch, with the platform score behind every place.`,
  alternates: { canonical: '/tiers/', types: { 'application/rss+xml': '/feed.xml' } },
};

const TIERS = ['S', 'A', 'B', 'C', 'D'];
const TIER_NOTE =
  'Tiers come from the same launch traction order used everywhere else on this site: Hacker News points, GitHub stars, Lobsters scores and toolhype buzz scores, as each platform reports them. They are not a judgement of quality and they are not a vote.';

export default function TiersPage() {
  const groups = TIERS.map((t) => ({ t, items: ORDER.filter((r) => tierOf(r) === t) }));
  const counts = groups.map((g) => [g.t, g.items.length] as [string, number]);
  const max = Math.max(...counts.map(([, n]) => n), 1);
  return (
    <Shell active="/tiers/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Tiers']]} />
      <JsonLd
        data={listLd({
          name: 'Launch tiers: S to D by launch traction',
          description: `All ${ROWS.length} launches sorted into S, A, B, C and D tiers by the traction each one got at launch.`,
          url: 'https://naukriq.me/tiers/',
          items: ORDER.map((x) => ({ name: x.name, url: `https://naukriq.me/site/${x.slug}/` })),
        })}
      />      <Eyebrow>Tiers</Eyebrow>
      <H1>Every launch, in a tier.</H1>
      <Lede>
        The same traction order, grouped into tiers so it is readable at a glance: the top 3% are S, then A, B, C, and D
        for the rest. Every name opens its own page with the score that put it there.
      </Lede>
      <div className="mt-5 space-y-4">
        {groups.filter((g) => g.items.length).map((g) => (
          <div key={g.t} className="rounded-xl border border-line bg-surf p-4">
            <div className="mb-3 flex items-baseline gap-2">
              <span className="text-[15px] font-bold text-accent">{g.t}</span>
              <span className="text-[11px] text-dim">{g.items.length} launches</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.slice(0, 40).map((x) => (
                <Link key={x.slug} href={`/site/${x.slug}/`} className="rounded-lg border border-line bg-surf2 p-2.5 hover:border-line">
                  <b className="block truncate text-[12.5px] text-txt">{x.name}</b>
                  <span className="mt-0.5 block truncate text-[11px] text-dim">#{x.trank} · {metricLabel(x)}</span>
                </Link>
              ))}
            </div>
            {g.items.length > 40 ? <p className="mt-2 text-[11px] text-dim">and {g.items.length - 40} more</p> : null}
          </div>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-5 items-end gap-2">
        {counts.map(([t, n]) => (
          <div key={t} className="text-center">
            <div className="mx-auto w-full rounded-t bg-[#B9E64A]" style={{ height: `${Math.round((n / max) * 120)}px` }} />
            <div className="mt-1.5 text-[11px] text-mut">{t}</div>
            <div className="text-[10px] text-dim">{n}</div>
          </div>
        ))}
      </div>
      <Note>{TIER_NOTE}</Note>
      <Tagline>
        <Link href="/top/" className="hover:text-txt">Full ranking</Link>
        {' · '}
        <Link href="/latest/?range=week" className="hover:text-txt">New this week</Link>
        {' · '}
        <Link href="/compare/" className="hover:text-txt">Compare two launches</Link>
      </Tagline>
    </Shell>
  );
}
