import type { Metadata } from 'next';
import Link from 'next/link';
import { ROWS, prettyDate } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'About NaukriQ: how the ranking works',
  description: 'NaukriQ is a directory of newly launched websites and tools, ordered by launch traction, with Tranco domain popularity rank where a launch owns its domain. Here is exactly how it is built.',
  alternates: { canonical: '/about/' },
};

const first = ROWS.reduce((m, r) => (r.date < m ? r.date : m), ROWS[0].date);

export default function About() {
  return (
    <Shell active="/about/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'About']]} />
      <Eyebrow>About</Eyebrow>
      <H1>What this site is.</H1>
      <Lede>
        NaukriQ lists websites and tools that have just been announced, and orders them by the traction they got when they
        launched. {ROWS.length} launches are tracked today, going back to {prettyDate(first)}.
      </Lede>
      <h2 className="mt-7 mb-2 text-[17px] font-semibold">Where the launches come from</h2>
      <p className="text-[13.5px] leading-relaxed text-mut">
        Five public sources, refreshed daily: Show HN and Launch HN posts on Hacker News, the Lobsters &quot;show&quot; tag,
        toolhype.dev, and new GitHub repositories that publish a homepage. Every launch keeps a link to the thread or page
        it was announced on.
      </p>
      <h2 className="mt-7 mb-2 text-[17px] font-semibold">How the order is built</h2>
      <p className="text-[13.5px] leading-relaxed text-mut">
        Each launch carries the score its own platform reports: Hacker News points, GitHub stars, a toolhype buzz score out
        of 100, or a Lobsters score. Those scores are combined into a traction score, and the list is ordered by it. Nothing
        is estimated and nothing is invented.
      </p>
      <h2 className="mt-7 mb-2 text-[17px] font-semibold">What the Tranco number is, and is not</h2>
      <p className="text-[13.5px] leading-relaxed text-mut">
        Tranco publishes a domain popularity ranking built from about 30 days of public browsing data. It is a ranking, not
        a visit count, so this site never shows a traffic number. A rank is only shown where the launch owns its own domain:
        a page on github.io, vercel.app, huggingface.co or a similar shared host keeps no rank of its own, because the rank
        would belong to the platform, not the launch. A company&apos;s own product page keeps the host&apos;s rank and says
        so, for example &quot;nvidia.com rank #348&quot;. Every rank carries the date it was checked.
      </p>
      <h2 className="mt-7 mb-2 text-[17px] font-semibold">Corrections</h2>
      <p className="text-[13.5px] leading-relaxed text-mut">
        If a launch is mislabelled, in the wrong category, or has been taken down, see the{' '}
        <Link href="/contact/" className="text-txt underline decoration-line underline-offset-2">contact page</Link>.
      </p>
    </Shell>
  );
}
