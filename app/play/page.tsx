import type { Metadata } from 'next';
import Link from 'next/link';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell, Tagline } from '@/components/ui';
import { playGames } from '@/lib/play';

export const metadata: Metadata = {
  title: 'Play: browser games with no install | NaukriQ',
  description: 'Games that run in the browser with no install and no account. Press play, and it goes full screen.',
  alternates: { canonical: '/play/' },
};

export default function PlayHub() {
  const games = playGames();
  return (
    <Shell active="/play/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Play']]} />
      <Eyebrow>Play</Eyebrow>
      <H1>Games that start when you press play.</H1>
      <Lede>
        {games.length} game{games.length === 1 ? '' : 's'} built to run in the browser with nothing to install and no
        account. Press play and the game takes the screen; on a phone it turns sideways.
      </Lede>
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {games.map((g) => (
          <Link
            key={g.slug}
            href={`/play/${g.slug}/`}
            className="group overflow-hidden rounded-[18px] border border-line bg-surf transition-colors hover:border-line2"
          >
            <div className="relative aspect-[16/9] overflow-hidden bg-[#05070c]">
              <img src={g.screenshot} alt="" className="h-full w-full object-cover opacity-85 transition-opacity group-hover:opacity-100" />
              <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[#05070c]">
                Play
              </span>
            </div>
            <div className="flex items-start gap-3 p-4">
              <img src={g.icon} alt="" className="mt-0.5 h-10 w-10 rounded-[10px]" />
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-txt">{g.name}</p>
                <p className="mt-0.5 text-[12.5px] text-mut">{g.tagline}</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.1em] text-dim">Build {g.build}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
      <Note>
        Every game here is a single page that runs on your device. Nothing is uploaded, and there is no login.
      </Note>
      <Tagline>
        <Link href="/games/" prefetch={false} className="hover:text-txt">All 40 small games</Link>
        {' · '}
        <Link href="/latest/" className="hover:text-txt">Latest launches</Link>
      </Tagline>
    </Shell>
  );
}
