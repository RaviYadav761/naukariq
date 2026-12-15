import type { Metadata } from 'next';
import Link from 'next/link';
import { CATS, CATNAME, FREE_CATS, ORDER, ROWS } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, RelCard, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Every category in the directory | NaukriQ',
  description: 'All launch categories on NaukriQ with how many launches each one holds, each opening the full list in launch-traction order.',
  alternates: { canonical: '/category/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function CategoryIndex() {
  const counts = CATS.map(([cat, name]) => ({
    cat,
    name,
    rows: ORDER.filter((r) => r.category === cat),
  }));
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Categories']]} />
      <Eyebrow>Categories</Eyebrow>
      <H1>Every category in the directory.</H1>
      <Lede>
        {ROWS.length} launches across {CATS.length} categories. Each category opens the full list in launch-traction order,
        with the score its own platform reported for every launch.
      </Lede>
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {counts.map((c) => (
          <RelCard
            key={c.cat}
            href={`/category/${c.cat}/`}
            title={c.name}
            sub={`${c.rows.length} launches, ranked by traction`}
          />
        ))}
      </div>
      {FREE_CATS.length ? (
        <p className="mt-4 text-[11.5px] text-dim">
          Free-only lists:{' '}
          {FREE_CATS.map((c, i) => (
            <span key={c}>
              {i ? ' · ' : ''}
              <Link className="text-mut hover:text-txt" href={`/category/${c}/free/`}>
                Free {CATNAME[c]}
              </Link>
            </span>
          ))}
        </p>
      ) : null}
    </Shell>
  );
}
