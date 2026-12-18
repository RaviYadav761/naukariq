import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BY_MONTH, CATNAME, MONTHS, isThinPath, monthName } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, MonthLinks, RowList, Shell } from '@/components/ui';
import { JsonLd, listLd } from '@/components/JsonLd';

export const dynamicParams = false;

export function generateStaticParams() {
  const out: { cat: string; month: string }[] = [];
  for (const cat of Object.keys(CATNAME)) {
    for (const m of MONTHS) {
      if ((BY_MONTH[m] || []).filter((r) => r.category === cat).length >= 3) out.push({ cat, month: m });
    }
  }
  return out;
}

export async function generateMetadata({ params }: { params: Promise<{ cat: string; month: string }> }): Promise<Metadata> {
  const { cat, month } = await params;
  const n = CATNAME[cat];
  const items = (BY_MONTH[month] || []).filter((r) => r.category === cat);
  if (!n || !items.length) return {};
  return {
    title: `${n} launches in ${monthName(month)}, ranked by traction | NaukriQ`,
    description: `${items.length} ${n} websites and tools announced in ${monthName(month)}, ordered by the traction they got at launch.`.slice(0, 158),
    alternates: { canonical: `/category/${cat}/${month}/` },
    robots: isThinPath(`/category/${cat}/${month}/`) ? { index: false, follow: true } : undefined,
  };
}

export default async function CatMonthPage({ params }: { params: Promise<{ cat: string; month: string }> }) {
  const { cat, month } = await params;
  const n = CATNAME[cat];
  const items = (BY_MONTH[month] || []).filter((r) => r.category === cat).sort((a, b) => a.trank - b.trank);
  if (!n || !items.length) notFound();
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], [`/category/${cat}/`, n], ['', monthName(month)]]} />
      <JsonLd
        data={listLd({
          name: `${n} launches in ${month}`,
          description: `${items.length} ${n.toLowerCase()} launches announced in ${month}, ordered by launch traction.`,
          url: `https://naukriq.me/category/${cat}/${month}/`,
          items: items.map((x) => ({ name: x.name, url: `https://naukriq.me/site/${x.slug}/` })),
        })}
      />      <Eyebrow>{n} · {monthName(month)}</Eyebrow>
      <H1>{n} launches in {monthName(month)}</H1>
      <Lede>
        {items.length} {n} launches from {monthName(month)}, ordered by launch traction.{' '}
        <Link className="text-txt underline decoration-line underline-offset-2" href={`/category/${cat}/`}>All {n} launches</Link>
        {' · '}
        <Link className="text-txt underline decoration-line underline-offset-2" href={`/month/${month}/`}>Everything from {monthName(month)}</Link>
      </Lede>
      <MonthLinks active={month} scope={cat} />
      <div className="mt-4"><RowList items={items} showCat={false} /></div>
    </Shell>
  );
}
