import type { Metadata } from 'next';
import Link from 'next/link';
import { ORDER } from '@/lib/data';
import { CatNav, Crumbs, Eyebrow, H1, Lede, Note, RowList, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Browser games, ranked by launch traction | NaukriQ',
  description:
    'Games that run in the browser: puzzle, arcade, cricket, karaoke and strategy launches, ordered by the traction each one got when it launched.',
  alternates: { canonical: '/games/' },
};

export default function GamesPage() {
  const rows = ORDER.filter((r) => r.category === 'games');
  return (
    <Shell active="/games/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Games']]} />
      <Eyebrow>Games</Eyebrow>
      <H1>Games you can play in the browser</H1>
      <Lede>
        {rows.length} games and game tools launched recently, ordered by the traction each one got at launch. Every
        name opens the launch&apos;s own page with its facts: what it does, when it launched, its platform score and its
        domain rank where it has one. For everything else, see{' '}
        <Link href="/this-week/" className="text-txt underline decoration-line underline-offset-2">this week&apos;s launches</Link>.
      </Lede>
      <CatNav active="games" />
      <div className="mt-5">
        <RowList items={rows} showCat={false} />
      </div>
      <Note>
        A launch lands in Games when its name or domain says it is a game: puzzle, arcade, quiz, cricket, karaoke or
        strategy. Nothing here is a review or a rating; the order is the score each launch&apos;s own platform reported.
      </Note>
    </Shell>
  );
}
