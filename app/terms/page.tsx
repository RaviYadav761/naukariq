import type { Metadata } from 'next';
import Link from 'next/link';
import { Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle, WRAP, BottomNav } from '@/components/ui';
import { ROWS, TODAY, prettyDate } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Terms of use | NaukriQ',
  description: 'What NaukriQ is, what its numbers mean, what it does not promise, and how to get a listing corrected.',
  alternates: { canonical: '/terms/', types: { 'application/rss+xml': '/feed.xml' } },
};

const SECTIONS: [string, React.ReactNode][] = [
  [
    'What this site is',
    <>
      NaukriQ is a free directory of publicly announced website and tool launches. It lists {ROWS.length} launches at the
      time of this build, ordered by the traction each one got at launch. There is no account, no signup and nothing to
      buy.
    </>,
  ],
  [
    'Where the numbers come from',
    <>
      Every score is the figure the announcing platform published for that launch: Hacker News points, GitHub stars,
      Lobsters scores or toolhype buzz. The source is named on the launch page and on{' '}
      <Link href="/rankings/" className="text-txt underline decoration-line underline-offset-2 hover:text-accent">the ranking page</Link>,
      with the date it was read. A Tranco figure is a domain popularity rank, not a visit count. Where a figure is not
      available, the page says so instead of estimating it.
    </>,
  ],
  [
    'What it does not promise',
    <>
      The numbers are a snapshot of public data, so they can lag the platform they came from and they can change after
      this page was built. NaukriQ does not measure traffic, revenue or quality, and a rank here is not a claim that one
      tool is better than another. Links to other sites are provided as they were published; those sites have their own
      terms and privacy practices.
    </>,
  ],
  [
    'Corrections and removal',
    <>
      If a listing is wrong, out of date, or you would rather it were not here, say so through the{' '}
      <Link href="/contact/" className="text-txt underline decoration-line underline-offset-2 hover:text-accent">contact page</Link>{' '}
      with the launch URL. Corrections are made in the data the site is built from, so they appear at the next daily
      build rather than immediately.
    </>,
  ],
  [
    'Using the site',
    <>
      Read it, link to it, quote it with the source named. Do not present the ranking as your own data, and do not use the
      site to scrape it into a competing database at a rate that breaks it. The RSS feed at{' '}
      <Link href="/feed.xml" className="text-txt underline decoration-line underline-offset-2 hover:text-accent">/feed.xml</Link>{' '}
      is there for readers.
    </>,
  ],
  [
    'Changes',
    <>
      These terms describe how the site works today and are updated with it. The date at the top is the date of the last
      change. This is a plain-language description, not legal advice.
    </>,
  ],
];

export default function TermsPage() {
  return (
    <>
      <Nav active="/terms/" />
      <main className={`${WRAP} pb-24 pt-8 md:pb-16`}>
        <Crumbs items={[['/', 'NaukriQ'], ['', 'Terms']]} />
        <Eyebrow>Last updated {prettyDate(TODAY)}</Eyebrow>
        <H1>Terms of use</H1>
        <Lede>
          Short version: the directory is free, the numbers are other platforms&apos; published figures with their source
          named, and nothing here is a traffic or quality claim.
        </Lede>

        <div className="mt-9 grid gap-3 sm:grid-cols-2">
          {SECTIONS.map(([title, body]) => (
            <section key={title} className="rounded-[20px] border border-line bg-surf p-5">
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-txt">{title}</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-mut">{body}</p>
            </section>
          ))}
        </div>

        <SectionTitle note="The other pages people usually want next.">Related</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {[
            ['/about/', 'About NaukriQ'],
            ['/contact/', 'Contact'],
            ['/privacy-policy/', 'Privacy policy'],
            ['/rankings/', 'Rankings'],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-full border border-line bg-surf px-3.5 py-1.5 text-[12px] text-mut hover:text-txt">
              {label}
            </Link>
          ))}
        </div>

        <Foot />
      </main>
      <BottomNav />
    </>
  );
}
