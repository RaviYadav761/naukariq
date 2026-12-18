import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CATNAME, FREE_CATS, FREE_ROWS, isThinPath } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, RowList, Shell } from '@/components/ui';
import { JsonLd, listLd } from '@/components/JsonLd';

export const dynamicParams = false;

export function generateStaticParams() {
  return FREE_CATS.map((cat) => ({ cat }));
}

export async function generateMetadata({ params }: { params: Promise<{ cat: string }> }): Promise<Metadata> {
  const { cat } = await params;
  const n = CATNAME[cat];
  const items = FREE_ROWS.filter((r) => r.category === cat);
  if (!n || !items.length) return {};
  return {
    title: `Free ${n} tools, ranked by traction | NaukriQ`,
    description: `${items.length} free ${n} tools and websites, ordered by the traction they got at launch.`.slice(0, 158),
    alternates: { canonical: `/category/${cat}/free/` },
    robots: isThinPath(`/category/${cat}/free/`) ? { index: false, follow: true } : undefined,
  };
}

export default async function FreeCatPage({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  const n = CATNAME[cat];
  const items = FREE_ROWS.filter((r) => r.category === cat).sort((a, b) => a.trank - b.trank);
  if (!n || !items.length) notFound();
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], [`/category/${cat}/`, n], ['', 'Free']]} />
      <JsonLd
        data={listLd({
          name: `Free ${n.toLowerCase()} launches`,
          description: `${items.length} free ${n.toLowerCase()} launches, ordered by launch traction.`,
          url: `https://naukriq.me/category/${cat}/free/`,
          items: items.map((x) => ({ name: x.name, url: `https://naukriq.me/site/${x.slug}/` })),
        })}
      />      <Eyebrow>{n} · Free</Eyebrow>
      <H1>Free {n} launches</H1>
      <Lede>
        {items.length} free {n} launches, ordered by launch traction.{' '}
        <Link className="text-txt underline decoration-line underline-offset-2" href={`/category/${cat}/`}>All {n} launches</Link>
        {' · '}
        <Link className="text-txt underline decoration-line underline-offset-2" href="/free/">Everything free</Link>
      </Lede>
      <div className="mt-4"><RowList items={items} showCat={false} /></div>
    </Shell>
  );
}
