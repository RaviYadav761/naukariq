import type { Metadata } from 'next';
import { BY_SOURCE, ROWS, SRC_LABEL } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, RelCard, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Launches by source | NaukriQ',
  description: 'Every place we track launches from, with how many launches each one contributed, each opening the full list in traction order.',
  alternates: { canonical: '/from/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function SourceIndex() {
  const sources = Object.keys(SRC_LABEL)
    .map((src) => ({ src, label: SRC_LABEL[src], rows: BY_SOURCE[src] || [] }))
    .filter((s) => s.rows.length > 0)
    .sort((a, b) => b.rows.length - a.rows.length);
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Sources']]} />
      <Eyebrow>By source</Eyebrow>
      <H1>Where these launches were announced.</H1>
      <Lede>
        {ROWS.length} launches across {sources.length} sources. The score on each launch page is the number that
        source itself reported, never an estimate.
      </Lede>
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {sources.map((s) => (
          <RelCard
            key={s.src}
            href={`/from/${s.src}/`}
            title={s.label}
            sub={`${s.rows.length} launches, ranked by traction`}
          />
        ))}
      </div>
    </Shell>
  );
}
