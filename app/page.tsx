import Link from 'next/link';
import {
  API_BY_CAT, API_CATS, API_NOSIGNUP, API_ROWS, APIS, CATS, ORDER, ROWS, WEEK_START, prettyDate,
} from '@/lib/data';
import { BottomNav, Foot, LaunchCard, LaunchRow, Nav, SectionTitle, StatStrip } from '@/components/ui';

export const metadata = {
  title: 'NaukriQ: new launches, ranked by launch traction',
  description: `${ROWS.length} newly launched websites and tools, ordered by the traction each one got at launch: Hacker News points, GitHub stars and platform buzz scores, with Tranco domain popularity rank where a launch owns its domain.`,
  alternates: { canonical: '/' },
};

export default function Home() {
  const top = ORDER.slice(0, 12);
  const week = ORDER.filter((r) => r.date >= WEEK_START).slice(0, 8);
  const weekN = ORDER.filter((r) => r.date >= WEEK_START).length;
  const latest = [...ROWS].sort((a, b) => (a.date === b.date ? a.trank - b.trank : a.date < b.date ? 1 : -1)).slice(0, 14);
  const firstDate = ROWS.reduce((m, r) => (r.date < m ? r.date : m), ROWS[0].date);
  const nosignup = API_NOSIGNUP;

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'NaukriQ',
    url: 'https://naukriq.me/',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://naukriq.me/search/?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="mx-auto max-w-[920px] px-5 pb-24 pt-5 sm:px-6 md:pb-16">
        <Nav active="/" />

        <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-lime">New launches</p>
        <h1 className="mb-2.5 text-[30px] font-bold leading-[1.1] tracking-[-0.02em] sm:text-[38px]">
          New launches, ranked by traction.
        </h1>
        <p className="max-w-[62ch] text-[14px] leading-relaxed text-mut sm:text-[15px]">
          {ROWS.length} websites and tools tracked since {prettyDate(firstDate)}, ordered by the score each launch&apos;s
          own platform reported. Every rank shows its source, and a Tranco popularity rank appears only where the launch
          owns its domain.
        </p>

        <form action="/search/" method="get" role="search" className="mt-5 flex gap-2">
          <input
            type="search"
            name="q"
            placeholder={`Search ${ROWS.length} launches by name, category or date`}
            aria-label="Search launches"
            className="min-w-0 flex-1 rounded-xl border border-line bg-surf px-4 py-3 text-[13px] text-txt placeholder:text-dim focus:border-lime focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-lime px-5 py-3 text-[13px] font-bold text-[#0A0C10] transition-opacity hover:opacity-90"
          >
            Search
          </button>
        </form>

        <div className="mt-6">
          <StatStrip />
        </div>

        <SectionTitle note={<>The strongest launches of the last seven days by launch traction. <Link href="/this-week/" className="text-mut underline decoration-line underline-offset-2 hover:text-txt">All {weekN} from this week</Link>.</>}>
          Trending this week
        </SectionTitle>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {week.map((r) => <LaunchCard key={r.slug} r={r} />)}
        </div>

        <SectionTitle>Top by launch traction</SectionTitle>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {top.map((r) => <LaunchCard key={r.slug} r={r} />)}
        </div>
        <p className="mt-3 text-[11.5px] text-dim">
          <Link href="/top/" className="hover:text-txt">Full ranking</Link>
          {' · '}
          <Link href="/tiers/" className="hover:text-txt">Tiers S to D</Link>
          {' · '}
          <Link href="/compare/" className="hover:text-txt">Compare two launches</Link>
        </p>

        <SectionTitle>Browse by category</SectionTitle>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CATS.map(([c, n]) => (
            <Link
              key={c}
              href={`/category/${c}/`}
              className="flex items-baseline justify-between rounded-xl border border-line bg-surf px-4 py-3 transition-colors hover:border-lime/50 hover:bg-surf2"
            >
              <span className="text-[13px] font-semibold">{n}</span>
              <span className="text-[11px] text-dim">{ROWS.filter((r) => r.category === c).length} launches</span>
            </Link>
          ))}
        </div>

        <SectionTitle>{API_ROWS.length} free APIs, by category</SectionTitle>
        <div className="rounded-2xl border border-lime/30 bg-gradient-to-b from-lime/[0.07] to-transparent p-5">
          <p className="mb-3 text-[13.5px] leading-relaxed text-txt">
            {API_ROWS.length} APIs with a free tier, each with the free tier the provider documents, whether you need a
            signup, and a docs link checked on {prettyDate(APIS.updated)}. {nosignup} need no key at all.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {API_CATS.filter(([c]) => API_BY_CAT[c]).map(([c, n]) => (
              <Link
                key={c}
                href={`/apis/${c}/`}
                className="rounded-full border border-line bg-surf px-3 py-1.5 text-[11.5px] text-mut transition-colors hover:border-lime/60 hover:text-txt"
              >
                {n} <span className="text-dim">{API_BY_CAT[c].length}</span>
              </Link>
            ))}
          </div>
          <div className="mt-3.5 flex flex-wrap gap-2">
            <Link href="/apis/" className="rounded-xl bg-lime px-4 py-2 text-[12px] font-bold text-[#0A0C10]">
              Open the free API directory
            </Link>
            <Link href="/apis/free-no-signup/" className="rounded-xl border border-line bg-surf px-4 py-2 text-[12px] text-mut hover:text-txt">
              No signup needed
            </Link>
          </div>
        </div>

        <SectionTitle>Latest launches</SectionTitle>
        <div>{latest.map((r) => <LaunchRow key={r.slug} r={r} />)}</div>
        <p className="mt-3 text-[11.5px] text-dim">
          <Link href="/latest/" className="hover:text-txt">Everything, newest first</Link>
          {' · '}
          <Link href="/new/" className="hover:text-txt">What is new</Link>
          {' · '}
          <Link href="/feed.xml" className="hover:text-txt">Feed</Link>
        </p>

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
