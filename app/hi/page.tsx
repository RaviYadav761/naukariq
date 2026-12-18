import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';

type Hi = {
  title: string;
  description: string;
  h1: string;
  lede: string;
  body: string[];
  gamesCount: number;
};
type Game = { slug: string; name: string; category: string; path: string; logo: string; tagline: string };

const HI = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'hi-pages.json'), 'utf8')) as Record<string, Hi>;
const page = HI.home;
const GAMES = (
  JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'games', 'games.json'), 'utf8')) as { games: Game[] }
).games;
const games = GAMES.slice(0, page.gamesCount);

export const metadata: Metadata = {
  title: page.title,
  description: page.description.slice(0, 158),
  alternates: {
    canonical: '/hi/',
    languages: { hi: '/hi/', en: '/', 'x-default': '/' },
  },
};

export default function HindiHome() {
  return (
    <Shell active="/">
      <Crumbs items={[['/', 'NaukriQ'], ['/hi/', 'हिन्दी']]} />
      <Eyebrow>ब्राउज़र में, बिना डाउनलोड</Eyebrow>
      <H1>{page.h1}</H1>
      <Lede>{page.lede}</Lede>

      <div className="mt-6 max-w-[70ch] space-y-3 text-[14.5px] leading-[1.7] text-mut">
        {page.body.map((p) => (
          <p key={p.slice(0, 24)}>{p}</p>
        ))}
      </div>

      <p className="mt-6 flex flex-wrap gap-1.5">
        <Link href="/hi/free-games/" className="inline-flex min-h-[44px] items-center rounded-full bg-ink px-4 text-[12.5px] font-semibold text-onink">
          फ्री गेम्स ऑनलाइन खेलें
        </Link>
        <Link href="/hi/puzzle-games/" className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-4 text-[12.5px] text-mut hover:text-txt">
          पहेली गेम्स
        </Link>
        <Link href="/games/" className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-4 text-[12.5px] text-mut hover:text-txt">
          All {GAMES.length} games (English)
        </Link>
      </p>

      <h2 className="mt-10 text-[13px] font-semibold uppercase tracking-[0.14em] text-dim">सबसे ऊपर के {games.length} गेम्स</h2>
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
    </Shell>
  );
}
