import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BY_SOURCE, SRC_LABEL } from '@/lib/data';
import { CatNav, Crumbs, Eyebrow, H1, Lede, RowList, Shell } from '@/components/ui';
import { JsonLd, listLd } from '@/components/JsonLd';

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(SRC_LABEL)
    .filter((slug) => (BY_SOURCE[slug] || []).length >= 3)
    .map((src) => ({ src }));
}

export async function generateMetadata({ params }: { params: Promise<{ src: string }> }): Promise<Metadata> {
  const { src } = await params;
  const label = SRC_LABEL[src];
  const items = BY_SOURCE[src] || [];
  if (!label || !items.length) return {};
  return {
    title: `Launches announced on ${label} | NaukriQ`,
    description: `${items.length} launches tracked from ${label}, ordered by launch traction, each with its platform score, launch date and domain rank.`.slice(0, 158),
    alternates: { canonical: `/from/${src}/` },
  };
}

export default async function SourcePage({ params }: { params: Promise<{ src: string }> }) {
  const { src } = await params;
  const label = SRC_LABEL[src];
  const items = (BY_SOURCE[src] || []).slice().sort((a, b) => a.trank - b.trank);
  if (!label || !items.length) notFound();
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', `From ${label}`]]} />
      <JsonLd
        data={listLd({
          name: `Launches from ${label}`,
          description: `${items.length} launches announced through ${label}, ordered by launch traction.`,
          url: `https://naukriq.me/from/${src}/`,
          items: items.map((x) => ({ name: x.name, url: `https://naukriq.me/site/${x.slug}/` })),
        })}
      />      <Eyebrow>Source</Eyebrow>
      <H1>Launches from {label}</H1>
      <Lede>
        {items.length} launches in this directory were announced on {label}. The score shown for each is that
        platform&apos;s own number, never an estimate.{' '}
        <Link className="text-txt underline decoration-line underline-offset-2" href="/">Open the full directory</Link>.
      </Lede>
      <CatNav />
      <div className="mt-4"><RowList items={items} /></div>
    </Shell>
  );
}
