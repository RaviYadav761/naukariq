import type { Metadata } from 'next';
import { CATS, CMP_PAIRS } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, RelCard, SectionTitle, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Compare launches side by side | NaukriQ',
  description: `${CMP_PAIRS.length} side-by-side comparisons of launches in the same category, built only from the facts each launch published.`,
  alternates: { canonical: '/compare/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function CompareHub() {
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Compare']]} />
      <Eyebrow>Compare</Eyebrow>
      <H1>Two launches, side by side.</H1>
      <Lede>
        Each page puts two launches from the same category next to each other: launch date, pricing, the score their
        platform reported, and the domain popularity rank where the launch owns a domain. No opinions and no scores of our
        own.
      </Lede>
      {CATS.map(([c, n]) => {
        const pairs = CMP_PAIRS.filter((p) => p.c === c);
        if (!pairs.length) return null;
        return (
          <section key={c}>
            <SectionTitle>{n} comparisons</SectionTitle>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {pairs.map((p) => (
                <RelCard
                  key={`${p.a.slug}-${p.b.slug}`}
                  href={`/compare/${p.a.slug}-vs-${p.b.slug}/`}
                  title={`${p.a.name} vs ${p.b.name}`}
                  sub={`#${p.a.trank} and #${p.b.trank} on launch traction`}
                />
              ))}
            </div>
          </section>
        );
      })}
    </Shell>
  );
}
