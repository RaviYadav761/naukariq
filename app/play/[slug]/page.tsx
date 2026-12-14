import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell, Tagline } from '@/components/ui';
import PlayFrame from '@/components/PlayFrame';
import { playGame, playGames } from '@/lib/play';

export const dynamicParams = false;

export function generateStaticParams() {
  return playGames().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = playGame(slug);
  if (!g) return { title: 'Game not found | NaukriQ' };
  return {
    title: `${g.name}: play it in the browser | NaukriQ`,
    description: g.tagline,
    alternates: { canonical: `/play/${g.slug}/` },
    openGraph: { title: `${g.name}: play in the browser`, description: g.tagline, url: `https://naukriq.me/play/${g.slug}/` },
  };
}

export default async function PlayPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = playGame(slug);
  if (!g) notFound();
  return (
    <Shell active="/play/">
      <Crumbs items={[['/', 'NaukriQ'], ['/play/', 'Play'], ['', g.name]]} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_0.6fr] lg:items-start">
        <div>
          <Eyebrow>
            Play · build {g.build}
          </Eyebrow>
          <H1>{g.name}</H1>
          <Lede>{g.tagline}</Lede>
          <div className="mt-5">
            <PlayFrame src={g.entry} title={g.name} poster={g.screenshot} orientation={g.orientation} />
          </div>
          <p className="mt-3 text-[12px] text-dim">
            Pressing play asks your browser for full screen and a landscape lock. If it refuses, the game still runs in
            the frame above.
          </p>
        </div>
        <aside className="rounded-[18px] border border-line bg-surf p-5">
          <div className="flex items-center gap-3">
            <img src={g.icon} alt="" className="h-12 w-12 rounded-[12px]" />
            <div>
              <p className="text-[15px] font-semibold text-txt">{g.name}</p>
              <p className="text-[11px] uppercase tracking-[0.1em] text-dim">Build {g.build}</p>
            </div>
          </div>
          <p className="mt-4 text-[13.5px] leading-[1.65] text-mut">{g.description}</p>
          <h2 className="mt-5 text-[11px] font-semibold uppercase tracking-[0.13em] text-dim">Controls</h2>
          <ul className="mt-2 space-y-1.5 text-[13px] text-mut">
            {g.controls.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <h2 className="mt-5 text-[11px] font-semibold uppercase tracking-[0.13em] text-dim">Good to know</h2>
          <ul className="mt-2 space-y-1.5 text-[13px] text-mut">
            {g.notes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </aside>
      </div>
      <Note>
        This game is built and run by NaukriQ itself, so it is not a listing of somebody else&apos;s launch. Everything on
        this page is checked against the build it points at.
      </Note>
      <Tagline>
        <Link href="/play/" className="hover:text-txt">All games</Link>
        {' · '}
        <Link href="/games/" prefetch={false} className="hover:text-txt">40 small games</Link>
      </Tagline>
    </Shell>
  );
}
