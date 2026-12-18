import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BY_DAY, DAYS, isThinPath, prettyDate } from '@/lib/data';
import { Btn, Crumbs, Eyebrow, H1, Lede, RowList, Shell } from '@/components/ui';
import { JsonLd, listLd } from '@/components/JsonLd';

export const dynamicParams = false;
export function generateStaticParams() {
  return DAYS.map((date) => ({ date }));
}

export async function generateMetadata({ params }: { params: Promise<{ date: string }> }): Promise<Metadata> {
  const { date } = await params;
  const items = BY_DAY[date];
  if (!items) return {};
  const human = prettyDate(date);
  return {
    title: `Every website and tool launched on ${human} | NaukriQ`,
    description: `${items.length} launches announced on ${human}, ordered by the traction each one got. Each name opens its page with the platform score, the pricing and the thread it was announced on.`.slice(0, 158),
    alternates: { canonical: `/day/${date}/` },
    robots: isThinPath(`/day/${date}/`) ? { index: false, follow: true } : undefined,
  };
}

export default async function DayPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const all = BY_DAY[date];
  if (!all) notFound();
  const items = [...all].sort((a, b) => a.trank - b.trank);
  const human = prettyDate(date);
  const i = DAYS.indexOf(date);
  const newer = i > 0 ? DAYS[i - 1] : null;
  const older = i + 1 < DAYS.length ? DAYS[i + 1] : null;
  return (
    <Shell active="/latest/">
      <Crumbs items={[['/', 'NaukriQ'], ['/day/', 'Days'], ['', human]]} />
      <JsonLd
        data={listLd({
          name: `Launches on ${human}`,
          description: `${items.length} launches announced on ${human}, ordered by launch traction.`,
          url: `https://naukriq.me/day/${date}/`,
          items: items.map((x) => ({ name: x.name, url: `https://naukriq.me/site/${x.slug}/` })),
        })}
      />      <Eyebrow>Day</Eyebrow>
      <H1>Launched on {human}</H1>
      <Lede>
        {items.length} launch{items.length === 1 ? '' : 'es'} were announced on this day, ordered by the traction each one got.{' '}
        <Link className="text-txt underline decoration-line underline-offset-2" href="/latest/">Everything, newest first</Link>
        {' · '}
        <Link className="text-txt underline decoration-line underline-offset-2" href="/latest/?range=week">This week</Link>
      </Lede>
      <div className="mt-4"><RowList items={items} /></div>
      {(newer || older) && (
        <div className="mt-5 flex flex-wrap gap-2">
          {newer ? <Btn href={`/day/${newer}/`}>&larr; {prettyDate(newer)}</Btn> : null}
          {older ? <Btn href={`/day/${older}/`}>{prettyDate(older)} &rarr;</Btn> : null}
        </div>
      )}
    </Shell>
  );
}
