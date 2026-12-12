import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CATS, CATNAME, FREE_CATS, ORDER, ROWS, metricLabel } from '@/lib/data';
import { CatNav, Crumbs, Eyebrow, H1, Lede, MonthLinks, Note, RowList, SectionTitle, Shell } from '@/components/ui';

export const dynamicParams = false;
export function generateStaticParams() {
  return CATS.map(([cat]) => ({ cat }));
}

export async function generateMetadata({ params }: { params: Promise<{ cat: string }> }): Promise<Metadata> {
  const { cat } = await params;
  const n = CATNAME[cat];
  if (!n) return {};
  const rows = ORDER.filter((r) => r.category === cat);
  return {
    title: `${n} launches, ranked by traction | NaukriQ`,
    description: `${rows.length} ${n} websites and tools launched recently, ordered by the traction each one got on Hacker News, GitHub, Lobsters or toolhype.dev.`.slice(0, 158),
    alternates: { canonical: `/category/${cat}/` },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  const n = CATNAME[cat];
  if (!n) notFound();
  const rows = ORDER.filter((r) => r.category === cat);
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', n]]} />
      <Eyebrow>Category</Eyebrow>
      <H1>{n} launches</H1>
      <Lede>
        {rows.length} {n} launches, ordered by the traction each one got at launch.
        {FREE_CATS.includes(cat) ? <> <Link className="text-txt underline decoration-line underline-offset-2" href={`/category/${cat}/free/`}>Free {n} only</Link>.</> : null}{' '}
        Each name opens the launch&apos;s own page with its facts: what it does, when it launched, its platform score and
        its domain rank where it has one. For date order instead, see <Link className="text-txt underline decoration-line underline-offset-2" href="/latest/">latest launches</Link>.
      </Lede>
      <CatNav active={cat} />
      <MonthLinks scope={cat} />
      <div className="mt-4"><RowList items={rows} /></div>
      <SectionTitle>Every launch, ranked</SectionTitle>
      <Note>
        The order is the score each launch&apos;s own platform reported, never an estimate. A Tranco figure, where there is
        one, is a domain popularity rank aggregated over about 30 days, not a visit count. There are {ROWS.length} launches
        in the whole directory.
      </Note>
      <p className="mt-3 text-[11.5px] text-dim">
        Top in this category: {rows.slice(0, 3).map((r) => `${r.name} (${metricLabel(r)})`).join(', ')}.
      </p>
    </Shell>
  );
}
