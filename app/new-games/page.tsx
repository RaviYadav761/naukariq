import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';

type Game = { slug: string; name: string; category: string; path: string; logo: string; tagline: string };

const GAMES: Game[] = (
  JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'games', 'games.json'), 'utf8')) as { games: Game[] }
).games;
const ADDED = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'game-added.json'), 'utf8')) as Record<string, string>;

const DAY = 864e5;
const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');
const since = new Date(today.getTime() - 6 * DAY).toISOString().slice(0, 10);

const fresh = GAMES.filter((g) => (ADDED[g.slug] || '') >= since).sort((a, b) => {
  const da = ADDED[a.slug] || '';
  const db = ADDED[b.slug] || '';
  return da === db ? a.name.localeCompare(b.name) : da < db ? 1 : -1;
});

const byDay = new Map<string, Game[]>();
for (const g of fresh) {
  const d = ADDED[g.slug];
  if (!byDay.has(d)) byDay.set(d, []);
  byDay.get(d)!.push(g);
}
const days = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));

function pretty(d: string) {
  return new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export const metadata: Metadata = {
  title: `New games this week: ${fresh.length} added in the last 7 days | NaukriQ`,
  description: `${fresh.length} new browser games added to NaukriQ in the last seven days, newest first, with the date each one arrived. No download, no account.`,
  alternates: {
    canonical: '/new-games/',
    types: { 'application/atom+xml': '/new-games/feed.xml' },
  },
};

export default function NewGames() {
  return (
    <Shell active="/games/">
      <Crumbs items={[['/', 'NaukriQ'], ['/games/', 'Games'], ['', 'New games']]} />
      <Eyebrow>Updated on every deploy</Eyebrow>
      <H1>New games this week</H1>
      <Lede>
        {fresh.length} games arrived in the last seven days, newest first. The dates come from when each game was added to
        this catalogue, not from a hand-kept list, so this page is right after every batch.
      </Lede>

      {days.map(([day, games]) => (
        <section key={day} className="mt-10">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-dim">
            {pretty(day)} · {games.length} {games.length === 1 ? 'game' : 'games'}
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((g) => (
              <Link key={g.slug} href={g.path} className="lift group flex min-w-0 items-start gap-3 rounded-[12px] border border-line bg-surf2 p-3">
                <img src={g.logo} alt="" width={44} height={44} loading="lazy" decoding="async" className="h-11 w-11 shrink-0 rounded-[10px] border border-line bg-surf p-1" />
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-semibold text-txt group-hover:text-accent">{g.name}</span>
                  <span className="mt-0.5 block text-[11.5px] leading-snug text-dim">{g.tagline}</span>
                  <span className="mt-1 inline-block rounded-full border border-line px-1.5 py-[1px] text-[9.5px] uppercase tracking-[0.08em] text-mut">{g.category}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <p className="mt-10 flex flex-wrap gap-1.5">
        <Link href="/games/" className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-4 text-[12.5px] font-semibold text-onink">
          All {GAMES.length} games
        </Link>
        <Link href="/latest/" className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-4 text-[12.5px] text-mut hover:text-txt">
          Newest launches
        </Link>
      </p>
    </Shell>
  );
}
