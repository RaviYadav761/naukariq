import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CATNAME, USE_BUILT, metricLabel } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell, Tagline } from '@/components/ui';
import { JsonLd, listLd } from '@/components/JsonLd';

export const dynamicParams = false;

export function generateStaticParams() {
  return USE_BUILT.map((u) => ({ slug: u.slug }));
}

function find(slug: string) {
  return USE_BUILT.find((u) => u.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const u = find(slug);
  if (!u) return {};
  return {
    title: `${u.label}: newly launched, ranked by traction | NaukriQ`,
    description: `${u.hits.length} launches whose own description mentions ${u.label.toLowerCase().split(' and ')[0]}, ordered by launch traction. Selection is by keyword match on the description, not by our judgement.`.slice(0, 158),
    alternates: { canonical: `/use/${slug}/` },
  };
}

export default async function UsePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const u = find(slug);
  if (!u) notFound();
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['/use/', 'Use cases'], ['', u.label]]} />
      <JsonLd
        data={listLd({
          name: `${u.label} launches`,
          description: `${u.hits.length} launches that describe themselves with words from this list: ${u.words.join(', ')}.`,
          url: `https://naukriq.me/use/${u.slug}/`,
          items: u.hits.map(({ row: x }) => ({ name: x.name, url: `https://naukriq.me/site/${x.slug}/` })),
        })}
      />      <Eyebrow>Use case</Eyebrow>
      <H1>{u.label}</H1>
      <Lede>
        {u.hits.length} launches in this directory describe themselves with words from this list: {u.words.join(', ')}.
        That is the whole selection rule, and each row shows the words that matched. Order is launch traction, same as
        everywhere else on the site.
      </Lede>
      <div className="mt-4">
        {u.hits.map(({ row: x, matched }) => (
          <div key={x.slug} className="grid grid-cols-[36px_1fr_auto] items-baseline gap-3 border-b border-line py-2.5">
            <span className="text-[11px] tabular-nums text-dim">{x.trank}</span>
            <Link href={`/site/${x.slug}/`} className="min-w-0 truncate text-[13.5px] font-semibold text-txt hover:text-accent">{x.name}</Link>
            <span className="whitespace-nowrap text-[11px] text-dim">
              {CATNAME[x.category] || 'Other'} · {metricLabel(x)} · matched: {matched.slice(0, 3).join(', ')}
            </span>
          </div>
        ))}
      </div>
      <Note>
        This is a keyword match on what each launch wrote about itself, not a claim that the launch is good at this job.
        Open a launch page to see its score, its date and the thread it was announced on.
      </Note>
      <Tagline>
        <Link href="/use/" className="hover:text-txt">All use cases</Link>
        {' · '}
        <Link href="/top/" className="hover:text-txt">Full ranking</Link>
        {' · '}
        <Link href="/latest/?range=week" className="hover:text-txt">New this week</Link>
      </Tagline>
    </Shell>
  );
}
