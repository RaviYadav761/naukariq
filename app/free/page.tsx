import type { Metadata } from 'next';
import Link from 'next/link';
import { CATNAME, FREE_CATS, FREE_ROWS, ROWS } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Note, RowList, Shell } from '@/components/ui';

// The 154 games are browsable by category; these are the lists that carry at least
// eight real games, which is the bar for a page of its own.
const GAME_LISTS: [string, string][] = [
  ['/free/puzzle-games/', 'Puzzle games'],
  ['/free/arcade-games/', 'Arcade games'],
  ['/free/strategy-games/', 'Strategy games'],
  ['/free/card-games/', 'Card games'],
  ['/free/sports-games/', 'Sports games'],
  ['/free/logic-games/', 'Logic puzzles'],
  ['/free/word-games/', 'Word games'],
  ['/free/reflex-games/', 'Reflex games'],
  ['/free/solitaire-games/', 'Solitaire'],
  ['/free/number-puzzles/', 'Number puzzles'],
  ['/free/word-puzzles/', 'Word puzzles'],
  ['/free/dice-and-board-games/', 'Dice and board'],
  ['/free/board-games/', 'Board games'],
  ['/free/casino-card-games/', 'Casino cards'],
  ['/free/classic-arcade-games/', 'Classic arcade'],
  ['/free/aim-and-precision-games/', 'Aim and precision'],
  ['/free/brain-training-games/', 'Brain training'],
  ['/free/kids-games/', 'For kids'],
  ['/free/quick-games/', 'Five-minute games'],
];
import { JsonLd, listLd } from '@/components/JsonLd';

export const metadata: Metadata = {
  title: 'Free tools and websites launched recently | NaukriQ',
  description: `${FREE_ROWS.length} of the launches NaukriQ tracks are free to use, ordered by launch traction, with the platform score and domain rank shown for each.`.slice(0, 158),
  alternates: { canonical: '/free/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function FreePage() {
  const items = [...FREE_ROWS].sort((a, b) => a.trank - b.trank);
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Free']]} />
      <JsonLd
        data={listLd({
          name: 'Free tools and websites launched recently',
          description: `${items.length} launches that are free to use, ordered by launch traction.`,
          url: 'https://naukriq.me/free/',
          items: items.map((x) => ({ name: x.name, url: `https://naukriq.me/site/${x.slug}/` })),
        })}
      />      <Eyebrow>Pricing</Eyebrow>
      <H1>Free launches.</H1>
      <Lede>
        {items.length} of the {ROWS.length} launches tracked here are free to use, ordered by the traction each one got at
        launch. Pricing comes from what the launch itself states: a site that does not publish a price is not counted as free.
      </Lede>
      <nav className="mt-4 flex flex-wrap gap-2">
        {FREE_CATS.map((c) => (
          <Link key={c} href={`/category/${c}/free/`} className="rounded-xl border border-line bg-surf px-2.5 py-1.5 text-[11.5px] text-mut hover:text-txt">
            {CATNAME[c]} <span className="ml-1 text-dim">{FREE_ROWS.filter((r) => r.category === c).length}</span>
          </Link>
        ))}
      </nav>
      <div className="mt-4"><RowList items={items} /></div>
      <Note>
        A free tier is not the same as free forever: a launch marked Free states a free price on its own site when this
        page was built. Read the launch&apos;s own page before you rely on it.
      </Note>

      <section className="mt-12 border-t border-line pt-6">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-dim">Free browser games by category</h2>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {GAME_LISTS.map(([href, label]) => (
            <li key={href}>
              <Link
                href={href}
                className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-3.5 text-[12px] text-mut hover:text-txt"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}
