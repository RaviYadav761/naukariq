import type { Metadata } from 'next';
import { USE_BUILT } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, RelCard, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Browse launches by use case | NaukriQ',
  description: 'Coding, video editing, presentations, design and writing: launches grouped by the words their own descriptions use, ranked by launch traction.',
  alternates: { canonical: '/use/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function UseHub() {
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Use cases']]} />
      <Eyebrow>Use cases</Eyebrow>
      <H1>What do you want to do?</H1>
      <Lede>
        Each page below collects the launches whose own description mentions that kind of work. No opinions, no scoring of
        our own: a keyword match on what the launch wrote, ordered by launch traction.
      </Lede>
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {USE_BUILT.map((u) => (
          <RelCard key={u.slug} href={`/use/${u.slug}/`} title={u.label} sub={`${u.hits.length} launches, ranked by traction`} />
        ))}
      </div>
    </Shell>
  );
}
