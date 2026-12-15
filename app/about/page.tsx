import type { Metadata } from 'next';
import Link from 'next/link';
import { ROWS, prettyDate } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Shell, Tagline } from '@/components/ui';

export const metadata: Metadata = {
  title: 'About NaukriQ: how the ranking works',
  description: 'NaukriQ is a directory of newly launched websites and tools, ordered by launch traction, with Tranco domain popularity rank where a launch owns its domain. Here is exactly how it is built.',
  alternates: { canonical: '/about/', types: { 'application/rss+xml': '/feed.xml' } },
};

const first = ROWS.reduce((m, r) => (r.date < m ? r.date : m), ROWS[0].date);

const SOURCES: [string, string][] = [
  ['Show HN', 'Posts that ask Hacker News to look at something new. Points are the score HN reports.'],
  ['Launch HN', 'Official launch posts from Y Combinator companies, scored the same way.'],
  ['Lobsters', 'Stories filed under the "show" tag, with the score Lobsters reports.'],
  ['toolhype.dev', 'Buzz score out of 100 for newly listed tools.'],
  ['GitHub', 'New repositories that publish a homepage, scored by stars.'],
];

const STEPS: [string, string, string][] = [
  ['1', 'Collect', 'Every six hours the site reads the launch feeds above and keeps what was announced in the last few weeks: the name, the link, the date and the score the platform itself published.'],
  ['2', 'Order', 'Launches are sorted by that score, strongest first. Nothing is re-weighted, normalised or averaged across platforms, so a Hacker News post and a GitHub repository are ranked by their own numbers and labelled with the source they came from.'],
  ['3', 'Publish', 'Each launch gets its own page with what it does, when it launched, the thread it was announced in and its rank. The week, month and category pages are rebuilt from the same data, so they never disagree with each other.'],
];

const TRUST: [string, string][] = [
  ['No invented numbers', 'Every score is the one the platform reports, shown with its source. Where a launch has no domain rank, the page says so instead of showing an estimate.'],
  ['No tracking, no account', 'There is no login, no newsletter wall and no analytics profile of you. The tools run inside your browser and files you drop into them are never uploaded.'],
  ['Tranco is a rank, not visits', 'Tranco is a domain popularity ranking built from about 30 days of public browsing data. It is never presented as a visit count.'],
  ['Shared hosts get no rank', 'A page on github.io, vercel.app or huggingface.co keeps no rank of its own, because that rank belongs to the platform, not the launch.'],
  ['Corrections are welcome', 'If a launch is miscategorised, misnamed or missing, write to us and it gets fixed in the next build.'],
  ['Free to read', 'No paywall, no "pro" tier for the directory. The browser tools are free as well.'],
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

      <div className="mt-6 grid gap-2.5 sm:grid-cols-3">
        {STEPS.map(([n, title, body]) => (
          <div key={n} className="rounded-2xl border border-line bg-surf p-4">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[12px] font-bold text-onink">{n}</span>
            <h2 className="mt-3 text-[14px] font-bold text-txt">{title}</h2>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-mut">{body}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-9 text-[18px] font-bold tracking-[-0.02em]">Where the data comes from</h2>
      <p className="mt-1.5 max-w-[62ch] text-[13px] leading-relaxed text-dim">
        Five public launch feeds, read as they publish. Nothing is scraped from behind a login and nothing is bought.
      </p>
      <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-surf">
        {SOURCES.map(([name, what], i) => (
          <div key={name} className={`grid gap-1 px-4 py-3 sm:grid-cols-[150px_1fr] sm:gap-3 ${i ? 'border-t border-line' : ''}`}>
            <div className="text-[12.5px] font-semibold text-txt">{name}</div>
            <div className="text-[12.5px] leading-relaxed text-mut">{what}</div>
          </div>
        ))}
      </div>

      <h2 className="mt-9 text-[18px] font-bold tracking-[-0.02em]">What we will not do</h2>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {TRUST.map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-line bg-surf p-4">
            <div className="flex items-center gap-2">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-okbg text-[11px] font-bold text-okfg">✓</span>
              <h3 className="text-[13px] font-semibold text-txt">{title}</h3>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-mut">{body}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-9 text-[18px] font-bold tracking-[-0.02em]">Who builds it</h2>
      <p className="mt-1.5 max-w-[62ch] text-[13.5px] leading-relaxed text-mut">
        NaukriQ is an independent, one-person project. It is not affiliated with Hacker News, Lobsters, Product Hunt,
        GitHub, Tranco or any of the platforms it quotes: those names belong to their owners and are used only to say where
        a number came from.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/contact/" className="rounded-full bg-ink px-4 py-2.5 text-[12.5px] font-semibold text-onink hover:opacity-90">
          Contact and corrections
        </Link>
        <Link href="/tools/" className="rounded-full border border-line bg-surf px-4 py-2.5 text-[12.5px] font-medium text-mut hover:bg-surf2">
          Browser tools
        </Link>
        <Link href="/privacy-policy/" className="rounded-full border border-line bg-surf px-4 py-2.5 text-[12.5px] font-medium text-mut hover:bg-surf2">
          Privacy
        </Link>
      </div>

      <Tagline>
        <Link href="/latest/?range=week" className="hover:text-txt">This week</Link>
        {' · '}
        <Link href="/top/" className="hover:text-txt">Top by traction</Link>
        {' · '}
        <Link href="/apis/" className="hover:text-txt">Free APIs</Link>
      </Tagline>
    </Shell>
  );
}
