import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { BY_MONTH, MONTHS, isThinPath, monthName, prettyDate } from '@/lib/data';
import { Btn, Crumbs, Eyebrow, H1, Lede, MonthLinks, RowList, Shell } from '@/components/ui';
import { JsonLd, listLd } from '@/components/JsonLd';

export const dynamicParams = false;
export function generateStaticParams() {
  return MONTHS.map((ym) => ({ ym }));
}

export async function generateMetadata({ params }: { params: Promise<{ ym: string }> }): Promise<Metadata> {
  const { ym } = await params;
  const items = BY_MONTH[ym] || [];
  if (!items.length) return {};
  return {
    title: `New launches in ${monthName(ym)} | NaukriQ`,
    description: `${items.length} websites and tools were announced in ${monthName(ym)}, ordered by launch traction. Each one links to its facts: what it does, its platform score and its domain rank.`.slice(0, 158),
    alternates: { canonical: `/month/${ym}/` },
    robots: isThinPath(`/month/${ym}/`) ? { index: false, follow: true } : undefined,
  };
}

export default async function MonthPage({ params }: { params: Promise<{ ym: string }> }) {
  const { ym } = await params;
  const all = BY_MONTH[ym];
  if (!all) notFound();
  const items = [...all].sort((a, b) => a.trank - b.trank);
  const i = MONTHS.indexOf(ym);
  const prevm = i + 1 < MONTHS.length ? MONTHS[i + 1] : null;
  const nextm = i > 0 ? MONTHS[i - 1] : null;
  return (
    <Shell active="/latest/">
      <Crumbs items={[['/', 'NaukriQ'], ['/latest/', 'Latest'], ['', monthName(ym)]]} />
      <JsonLd
        data={listLd({
          name: `Launches in ${monthName(ym)}`,
          description: `${items.length} launches announced in ${monthName(ym)}, ordered by launch traction.`,
          url: `https://naukriq.me/month/${ym}/`,
          items: items.map((x) => ({ name: x.name, url: `https://naukriq.me/site/${x.slug}/` })),
        })}
      />      <Eyebrow>Month</Eyebrow>
      <H1>New launches in {monthName(ym)}</H1>
      <Lede>
        {items.length} websites and tools announced in {monthName(ym)}, ordered by the traction each one got at launch.
        For a category inside this month, use the chips.
      </Lede>
      <MonthLinks />
      <div className="mt-4"><RowList items={items} /></div>
      {(nextm || prevm) && (
        <div className="mt-5 flex flex-wrap gap-2">
          {nextm ? <Btn href={`/month/${nextm}/`}>&larr; {monthName(nextm)}</Btn> : null}
          {prevm ? <Btn href={`/month/${prevm}/`}>Newer: {monthName(prevm)} &rarr;</Btn> : null}
        </div>
      )}
      <p className="mt-3 text-[11.5px] text-dim">
        Months run from {monthName(MONTHS[MONTHS.length - 1])} to {monthName(MONTHS[0])}. The newest day covered is {prettyDate(items[0].date)}.
      </p>
    </Shell>
  );
}
