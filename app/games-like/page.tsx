import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';
import { JsonLd, listLd } from '@/components/JsonLd';

type LikePage = { slug: string; target: string; title: string; description: string; intro: string; games: string[] };

const PAGES = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'games-like.json'), 'utf8')) as LikePage[];
const total = PAGES.reduce((n, p) => n + p.games.length, 0);
const GAME_COUNT = (
  JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'games', 'games.json'), 'utf8')) as { games: unknown[] }
).games.length;

export const metadata: Metadata = {
  title: `Games like Minecraft, 2048 and Tetris: ${PAGES.length} pages of free browser picks | NaukriQ`,
  description: `${PAGES.length} pages that each name free browser games like a popular title - Minecraft, 2048, Tetris, Wordle, Subway Surfers and others - with ${total} game picks in total, all playable free.`,
  alternates: { canonical: '/games-like/' },
};

export default function GamesLikeHub() {
  return (
    <Shell active="/games/">
      <Crumbs items={[['/', 'NaukriQ'], ['/games/', 'Games'], ['', 'Games like']]} />
      <JsonLd
        data={listLd({
          name: 'Games like popular titles, playable in the browser',
          description: `${PAGES.length} pages naming free browser games like a well known title.`,
          url: 'https://naukriq.me/games-like/',
          items: PAGES.map((p) => ({ name: `Games like ${p.target}`, url: `https://naukriq.me/games-like/${p.slug}/` })),
        })}
      />
      <Eyebrow>Alternatives</Eyebrow>
      <H1>Games like the ones you already play</H1>
      <Lede>
        {PAGES.length} pages, each about one well known game and the free browser games closest to it. {total} game picks in
        total, every one playable in the tab you open it in. No download, no account.
      </Lede>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {PAGES.map((p) => (
          <Link
            key={p.slug}
            href={`/games-like/${p.slug}/`}
            className="lift group rounded-[12px] border border-line bg-surf2 p-4"
          >
            <span className="block text-[15px] font-semibold text-txt group-hover:text-accent">Games like {p.target}</span>
            <span className="mt-1 block text-[12.5px] leading-snug text-dim">
              {p.games.length} free browser picks, one line on what each one gets right, and why they match {p.target}.
            </span>
          </Link>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-dim">Browse by kind instead</h2>
        <p className="mt-2 flex flex-wrap gap-1.5">
          <Link href="/games/" className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-4 text-[12.5px] font-semibold text-onink">
            All {GAME_COUNT} games
          </Link>
          <Link href="/free/" className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-4 text-[12.5px] text-mut hover:text-txt">
            Free launches
          </Link>
          <Link href="/free/puzzle-games/" className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-4 text-[12.5px] text-mut hover:text-txt">
            Puzzle games
          </Link>
          <Link href="/free/arcade-games/" className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-4 text-[12.5px] text-mut hover:text-txt">
            Arcade games
          </Link>
          <Link href="/new-games/" className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-4 text-[12.5px] text-mut hover:text-txt">
            New this week
          </Link>
        </p>
      </section>
    </Shell>
  );
}
