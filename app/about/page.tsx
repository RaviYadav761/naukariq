import type { Metadata } from 'next';
import Link from 'next/link';
import { ROWS, prettyDate } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Shell, Tagline } from '@/components/ui';

export const metadata: Metadata = {
  title: 'About NaukriQ: how the ranking works',
  description: 'NaukriQ is a directory of newly launched websites and tools, ordered by launch traction, with Tranco domain popularity rank where a launch owns its domain. Here is exactly how it is built.',
  alternates: { canonical: '/about/' },
};

const first = ROWS.reduce((m, r) => (r.date < m ? r.date : m), ROWS[0].date);

const SOURCES: [string, string][] = [
  ['Show HN', 'Posts that ask Hacker News to look at something new. Points are the score HN reports.'],
  ['Launch HN', 'Official launch posts from Y Combinator companies, scored the same way.'],
  ['Lobsters', 'Stories filed under the "show" tag, with the score Lobsters reports.'],
  ['toolhype.dev', 'Buzz score out of 100 for newly listed tools.'],
  ['GitHub', 'New repositories that publish a homepage, scored by stars.'],
];

const CARDS: [string, string][] = [
  ['Nothing is estimated', 'Every launch carries the score its own platform reports. No traffic numbers, no guessed figures, no invented categories.'],
  ['One page per launch', 'What it does, when it launched, the thread it was announced in, its platform score and its domain rank where it has one.'],
  ['Tranco is a rank, not visits', 'Tranco is a domain popularity ranking built from about 30 days of public browsing data. It is never shown as a visit count.'],
  ['Shared hosts get no rank', 'A page on github.io, vercel.app or huggingface.co keeps no rank of its own, because that rank belongs to the platform.'],
  ['Rebuilt every day', 'The week always starts seven days back from today, and the month view follows the calendar.'],
  ['Free tools too', 'Small browser tools, so you can do the quick job without another account.'],
];

export default function About() {
  return (
    <Shell active="/about/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'About']]} />
      <Eyebrow>About</Eyebrow>
      <H1>What this site is</H1>
      <Lede>
        NaukriQ lists websites and tools that have just been announced, and orders them by the traction they got when they
        launched. {ROWS.length} launches are tracked today, going back to {prettyDate(first)}.
      </Lede>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {CARDS.map(([title, body]) => (
          <div key={title} className="rounded-xl border border-line bg-surf p-4 shadow-[0_1px_2px_rgba(20,20,20,0.04)]">
            <h2 className="text-[13.5px] font-semibold text-txt">{title}</h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-mut">{body}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-8 text-[17px] font-semibold text-txt">Where the launches come from</h2>
      <p className="mt-1.5 text-[13px] leading-relaxed text-mut">
        Five public sources, refreshed daily. Every launch keeps a link to the thread or page it was announced on.
      </p>
      <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surf shadow-[0_1px_2px_rgba(20,20,20,0.04)]">
        {SOURCES.map(([name, body], i) => (
          <div key={name} className={`grid gap-1 px-4 py-3 sm:grid-cols-[140px_1fr] sm:gap-4 ${i ? 'border-t border-line' : ''}`}>
            <span className="text-[12.5px] font-semibold text-txt">{name}</span>
            <span className="text-[12.5px] leading-relaxed text-mut">{body}</span>
          </div>
        ))}
      </div>

      <h2 className="mt-8 text-[17px] font-semibold text-txt">How the order is built</h2>
      <p className="mt-1.5 text-[13px] leading-relaxed text-mut">
        Those platform scores are combined into a traction score and the list is ordered by it. A rank belongs to a domain,
        so a company&apos;s own product page keeps the host rank and says so, for example &quot;nvidia.com rank #348&quot;.
        Every rank carries the date it was checked.
      </p>

      <div className="mt-4 rounded-xl border border-line bg-surf2 p-4">
        <h2 className="text-[13.5px] font-semibold text-txt">Corrections</h2>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-mut">
          If a launch is mislabelled, in the wrong category, or has been taken down, use the{' '}
          <Link href="/contact/" className="text-txt underline decoration-line underline-offset-2">contact page</Link>.
        </p>
      </div>

      <Tagline>
        <Link href="/this-week/" className="hover:text-txt">This week</Link>
        {' · '}
        <Link href="/tools/" className="hover:text-txt">Tools</Link>
        {' · '}
        <Link href="/contact/" className="hover:text-txt">Contact</Link>
      </Tagline>
    </Shell>
  );
}
