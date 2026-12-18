import Link from 'next/link';
import {
  API_BY_CAT, API_CATS, API_NOSIGNUP, API_ROWS, APIS, CATS, ORDER, ROWS, TODAY, WEEK_START, metricLabel, prettyDate,
  sourceLabel,
} from '@/lib/data';
import { BottomNav, Foot, LaunchCard, LaunchCardFeatured, Nav, SectionTitle, WRAP } from '@/components/ui';
import AdSlot from '@/components/AdSlot';
import HeroClip from '@/components/HeroClip';
import ModelCompare from '@/components/ModelCompare';
import { Mark40, Reveal } from '@/components/motion';
import repoData from '@/data/repos.json';
import fs from 'node:fs';
import path from 'node:path';

// The games section ships its own manifest, so the strip is built from the games
// that actually exist rather than a hand-written list.
const GAMES: { slug: string; name: string; category: string; path: string }[] = (() => {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/games/games.json'), 'utf8'));
    return raw.games || [];
  } catch {
    return [];
  }
})();

const REPO_COUNT = (repoData as { repos: unknown[] }).repos.length;

export const metadata = {
  title: 'NaukriQ: new launches, ranked by launch traction',
  description: `${ROWS.length} newly launched websites, AI tools and developer tools, ordered by the traction each one got at launch: Hacker News points, GitHub stars and platform buzz scores, with Tranco domain popularity rank where a launch owns its domain.`,
  alternates: {
    canonical: '/',
    types: { 'application/rss+xml': '/feed.xml' },
    languages: { en: '/', hi: '/hi/', 'x-default': '/' },
  },
};

// Source counts are counted from the rows, never typed in.
const SOURCE_TALLY = (() => {
  const m = new Map<string, number>();
  for (const r of ORDER) m.set(sourceLabel(r.source), (m.get(sourceLabel(r.source)) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
})();

const SOURCE_WHAT: Record<string, string> = {
  'Show HN': 'points the thread reached',
  'Launch HN': 'points the thread reached',
  GitHub: 'stars on the repository',
  Lobsters: 'score the story reached',
  'toolhype.dev': 'buzz score out of 100',
};

export default function Home() {
  const todayRows = ROWS.filter((r) => String(r.date) === String(TODAY));
  const top = ORDER.slice(0, 6);
  const board = ORDER.slice(0, 7);
  const week = ORDER.filter((r) => r.date >= WEEK_START).slice(0, 6);
  const weekN = ORDER.filter((r) => r.date >= WEEK_START).length;
  const latest = [...ROWS].sort((a, b) => (a.date === b.date ? a.trank - b.trank : a.date < b.date ? 1 : -1)).slice(0, 10);
  const firstDate = ROWS.reduce((m, r) => (r.date < m ? r.date : m), ROWS[0].date);
  const nosignup = API_NOSIGNUP;
  const wall = ORDER.slice(0, 28);
  const rank10 = ORDER.slice(0, 10);
  
  const FAQ: [string, string][] = [
    [
      'What is NaukriQ?',
      `A directory of websites and tools that just launched, ordered by what each one did on its first day: ${ROWS.length} launches since ${prettyDate(firstDate)}, with the platform behind every score printed on the page. Free, no account, nothing to buy.`,
    ],
    [
      'How is the rank worked out?',
      'Each launch gets a 0-100 percentile score within its own platform, built from the number its own platform published: Hacker News points, GitHub stars, a Lobsters score, a toolhype buzz figure. That original number is printed next to it so you can check the maths. Nothing is estimated, because a made-up number would be worse than no number.',
    ],
    [
      'How often does the directory update?',
      'A build runs every morning at 6 AM IST: it pulls new launches from the five sources, rebuilds every page and refreshes the sitemap. Each launch page keeps the date it was announced, so you can see how old the news is.',
    ],
    [
      'Where do the launches come from?',
      'Public launch posts: Show HN and Launch HN threads, Lobsters stories, toolhype.dev listings and new GitHub repositories that got traction. Every entry links back to the thread it was announced on, so you can read the original instead of trusting my summary.',
    ],
    [
      'Does it cost anything?',
      'Nothing. No account, no signup, no paid placement, and no way to buy a better rank. The list is also on an RSS feed at /feed.xml if you would rather follow it that way.',
    ],
  ];

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };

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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <Nav active="/" />
      <main className={`${WRAP} pb-24 md:pb-16`}>
        {/* ---------------- today ---------------- */}
        <section className="mt-6 rounded-2xl border border-line bg-surf p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="eyebrow">Today</p>
            <p className="text-[13px] text-mut">
              {todayRows.length
                ? `${todayRows.length} new launch${todayRows.length === 1 ? '' : 'es'} today`
                : 'No new launches yet today'}
            </p>
            <Link href="/latest/" className="link-u ml-auto text-[12px] text-mut hover:text-txt">
              See the latest list
            </Link>
          </div>
          {todayRows.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {todayRows.map((r) => (
                <li key={r.slug} className="min-w-0">
                  <Link
                    href={`/site/${r.slug}/`}
                    className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-surf2 px-3 py-2 text-[12.5px] text-txt hover:border-line2"
                  >
                    <span className="rounded-full bg-accent px-1.5 py-[1px] text-[9.5px] font-semibold uppercase tracking-wide text-onink">
                      New
                    </span>
                    <span className="truncate">{r.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {/* ---------------- hero ---------------- */}
        <section className="relative grid grid-cols-1 items-start gap-10 overflow-x-clip pb-4 pt-8 lg:grid-cols-12 lg:gap-12 lg:pt-14">
          <div className="lg:col-span-7 lg:pt-2">
            <h1 className="disp text-[clamp(38px,5.6vw,68px)]">
              New launches,
              <br />
              ranked by <span className="accent-word">traction</span>.
            </h1>

            {/* One plain sentence: what this is, what the ranking measures, and the
                two other things the site carries. A visitor should not need a second
                screen to say what NaukriQ is. */}
            <p className="mt-5 max-w-[54ch] text-[16.5px] leading-[1.55] text-txt sm:text-[17.5px]">
              Every website, AI tool and developer launch we track, ordered by the score the platform that announced it
              published, not by traffic. Plus {API_ROWS.length} free APIs and current AI model pricing.
            </p>

            <p className="mt-3 max-w-[56ch] text-[13px] leading-relaxed text-mut">
              <b className="font-semibold text-txt">How the rank works:</b> the score is the platform&apos;s own number
              (Hacker News points, GitHub stars, Lobsters score, toolhype buzz) turned into a 0-100 percentile within its own platform. Nothing is
              estimated, no row is paid for, and there are no traffic guesses.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link href="/latest/" prefetch={false} className="btn btn-primary">
                Browse all {ROWS.length} launches
              </Link>
              <Link href="/rankings/" prefetch={false} className="btn">
                See the 0-100 ranking
              </Link>
            </div>

          </div>

          {/* The board is a real slice of the site, over the 3D field of every launch. */}
          <div className="relative lg:col-span-5 lg:mt-6">
          <div className="relative">
            <div className="relative surface p-4 sm:p-5">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <p className="eyebrow">Live traction board</p>
                <p className="num text-[10px] uppercase tracking-[0.1em] text-dim">Top 7 of {ROWS.length}</p>
              </div>
              <ul className="divide-y divide-line">
                {board.map((r, i) => (
                  <li key={r.slug}>
                    <Link href={`/site/${r.slug}/`} className="group flex items-center gap-3 py-3">
                      <span className="num w-4 shrink-0 text-[11px] text-dim">{i + 1}</span>
                      <Mark40 domain={r.domain} name={r.name} slug={r.slug} size={34} />
                      <span className="min-w-0 flex-1">
                        <span className="break-words text-[13px] font-semibold leading-snug text-txt group-hover:text-accent">{r.name}</span>
                      </span>
                      <span className="w-[104px] shrink-0 text-right" title={`${metricLabel(r)} (${sourceLabel(r.source)})`}>
                        <span className="num block text-[13px] font-semibold text-txt">{Math.floor(r.score || 0)}<span className="text-[10px] font-normal text-dim">/100</span></span>
                        <span className="block truncate text-[10px] leading-tight text-dim">{r.metric_value?.toLocaleString('en-US') || '\u2014'} · {sourceLabel(r.source)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
                <p className="text-[10.5px] text-dim">Score is a percentile within the source platform. The raw count sits under it.</p>
                <Link href="/latest/" className="shrink-0 whitespace-nowrap text-[11.5px] font-semibold text-txt hover:text-accent">
                  View all {ROWS.length} →
                </Link>
              </div>
            </div>
          </div>

          </div>
        </section>

        {/* ---------------- sources strip ---------------- */}
        <section className="mt-8 border-t border-line pt-4 sm:px-0">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1.5 text-[12px] text-dim">
            <span className="eyebrow">Scores read from</span>
            {SOURCE_TALLY.map(([name, n]) => (
              <span key={name} className="inline-flex items-baseline gap-1.5">
                <b className="font-semibold text-mut">{name}</b>
                <span className="num text-[11.5px]">{n}</span>
              </span>
            ))}
            <span className="ml-auto text-[11.5px]">No traffic estimates anywhere on the site.</span>
          </div>
        </section>

        <AdSlot slot="homeTop" />

        <HeroClip />

        {/* ---------------- top by traction ---------------- */}
        <SectionTitle
          note={<>Sorted by what each launch did on its first day, not by who asked nicely. The bar is that score on our
            0-100 scale, not a traffic figure.</>}
        >
          Top by launch traction
        </SectionTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Reveal className="sm:col-span-2 lg:row-span-2">
            <LaunchCardFeatured r={top[0]} label="Highest traction right now" />
          </Reveal>
          {top.slice(1).map((r, i) => (
            <Reveal key={r.slug} delay={i * 50}>
              <LaunchCard r={r} />
            </Reveal>
          ))}
        </div>
        <p className="mt-4 text-[12px] text-dim">
          <Link href="/rankings/" className="link-u text-mut hover:text-txt">See the full ranking of {ROWS.length}</Link>
          {' · '}
          <Link href="/top/" className="link-u text-mut hover:text-txt">Top by traction</Link>
          {' · '}
          <Link href="/tiers/" className="link-u text-mut hover:text-txt">Tiers S to D</Link>
        </p>

        {/* ---------------- ranking preview ---------------- */}
        <SectionTitle
          note={`The first ten rows, each with the score on the 0-100 scale and the platform's own raw count under it. Change is the move in that raw count since the snapshot this page was built from on ${prettyDate(TODAY)} (IST), so most rows show a dash until the next refresh. No traffic estimates anywhere on this site.`}
        >
          The top ten, and the number behind each
        </SectionTitle>
        <div className="overflow-hidden border-t border-line">
          {rank10.map((r, i) => (
            <Link
              key={r.slug}
              href={`/site/${r.slug}/`}
              className="group grid grid-cols-[28px_1fr_auto] items-center gap-3 border-b border-line px-4 py-3 transition-colors last:border-b-0 hover:bg-surf2 sm:grid-cols-[34px_1fr_150px_110px]"
            >
              <span className="num text-[12px] text-dim">{i + 1}</span>
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold text-txt group-hover:text-accent">{r.name}</span>
                <span className="block truncate text-[10.5px] text-dim">{r.domain}</span>
              </span>
              <span className="hidden sm:block">
                <span className="bar block">
                  <i style={{ width: `${Math.min(100, Math.max(4, Math.round(r.score || 0)))}%` }} />
                </span>
              </span>
              <span className="text-right text-[11.5px] text-mut">
                {metricLabel(r).replace(' Hacker News points', ' pts').replace(' GitHub stars', ' stars')}
              </span>
            </Link>
          ))}
        </div>


        {/* ---------------- how it works ---------------- */}
        <SectionTitle note="Three steps, and nothing hidden: the sources, the score and the date are on every page.">
          How NaukriQ ranks a launch
        </SectionTitle>
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-3">
          {[
            ['01', 'It collects public launches', `Every morning the build reads Show HN, Launch HN, Lobsters, toolhype.dev and new GitHub repositories, then keeps the ones that actually got a launch response.`],
            ['02', 'It reads the platform\'s own number', 'Points, stars, scores and buzz are taken from the platform itself, with the date they were read. A launch with no platform score is listed as having none, not given an estimate.'],
            ['03', 'It scores them within their platform', 'A 0-100 percentile inside each source (a Lobsters story is ranked against Lobsters stories, a repo against repos) makes a Hacker News thread and a GitHub repository comparable. The original number stays visible next to it, so you can check the maths yourself.'],
          ].map(([n, t, d], i) => (
            <Reveal key={n} delay={i * 60}>
              <div className="h-full border-t-2 border-txt pt-3">
                <span className="num text-[11.5px] text-accent">{n}</span>
                <p className="mt-2 text-[14.5px] font-semibold text-txt">{t}</p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-mut">{d}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* ---------------- source proof + favicon wall ---------------- */}
        <SectionTitle note="Each source, the number it publishes, and how many launches in this directory came from it.">
          Where the numbers come from
        </SectionTitle>
        <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
          {SOURCE_TALLY.map(([name, n], i) => (
            <Reveal key={name} delay={i * 40}>
              <div className="h-full border-t border-line pt-3">
                <p className="num text-[22px] leading-none text-txt">{n}</p>
                <p className="mt-2 text-[12.5px] font-semibold text-txt">{name}</p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-dim">{SOURCE_WHAT[name] || 'its own published figure'}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="mt-4 border-t border-line pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[12px] font-semibold text-txt">The first {wall.length} launches in the directory</p>
            <Link href="/site/" className="text-[11.5px] text-dim hover:text-txt">Browse all {ROWS.length}</Link>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-2 sm:grid-cols-10 lg:grid-cols-[repeat(14,minmax(0,1fr))]">
            {wall.map((r) => (
              <Link
                key={r.slug}
                href={`/site/${r.slug}/`}
                title={r.name}
                className="grid place-items-center rounded-[12px] border border-line bg-surf2 p-1.5 transition-transform hover:-translate-y-0.5 hover:border-line2"
              >
                <Mark40 domain={r.domain} name={r.name} slug={r.slug} size={30} />
              </Link>
            ))}
          </div>
          <p className="mt-3 text-[10.5px] text-dim">
            Favicons are fetched from each launch&apos;s own domain. A launch with no favicon shows its first letter.
          </p>
        </div>

        {/* ---------------- trending this week ---------------- */}
        <SectionTitle
          note={<>The strongest launches of the last seven days. <Link href="/latest/?range=week" className="text-mut underline decoration-line underline-offset-2 hover:text-txt">All {weekN} from this week</Link>.</>}
        >
          Trending this week
        </SectionTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {week.map((r, i) => (
            <Reveal key={r.slug} delay={i * 50}>
              <LaunchCard r={r} />
            </Reveal>
          ))}
        </div>

        {/* ---------------- AI models ---------------- */}
        <SectionTitle note={<>What each big AI family charges per 1M tokens, read from OpenRouter&apos;s public model list.</>}>
          AI models compared
        </SectionTitle>
        <ModelCompare />

        {/* ---------------- categories ---------------- */}
        <SectionTitle>Browse by category</SectionTitle>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {CATS.map(([c, n], i) => (
            <Reveal key={c} delay={i * 40}>
              <Link
                href={`/category/${c}/`}
                className="group flex h-full items-center justify-between border-t border-line py-3 transition-colors hover:border-line2"
              >
                <span>
                  <span className="block text-[13.5px] font-semibold text-txt group-hover:text-accent">{n}</span>
                  <span className="mt-0.5 block text-[11px] text-dim">{ROWS.filter((r) => r.category === c).length} launches</span>
                </span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 text-dim transition-transform group-hover:translate-x-0.5">
                  <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </Reveal>
          ))}
        </div>

        {/* ---------------- AI news + repos + APIs ---------------- */}
        <SectionTitle note="AI launches in the last ten days, plus the guides that explain the tools behind them.">
          AI news
        </SectionTitle>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1.4fr_1fr]">
          <div className="border-t border-line pt-5">
            <div className="space-y-2.5">
              {ORDER.filter((r) => r.category === 'ai')
                .sort((a, b) => (a.date === b.date ? a.trank - b.trank : a.date < b.date ? 1 : -1))
                .slice(0, 5)
                .map((r) => (
                <div key={r.slug} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-line pb-2.5 last:border-b-0 last:pb-0">
                  <Link href={`/site/${r.slug}/`} className="text-[13px] font-semibold text-txt hover:text-accent">{r.name}</Link>
                  <span className="text-[11px] text-dim">{prettyDate(r.date)} · {metricLabel(r)}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 flex flex-wrap gap-1.5">
              {[['gemini', 'Gemini'], ['chatgpt', 'ChatGPT'], ['claude', 'Claude'], ['perplexity', 'Perplexity'], ['deepseek', 'DeepSeek']].map(([slug, label]) => (
                <Link key={slug} href={`/ai/${slug}/`} className="rounded-full border border-line bg-surf2 px-3 py-1.5 text-[11px] text-mut hover:text-txt">
                  How to use {label}
                </Link>
              ))}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <div className="border-t border-line pt-4">
              <p className="text-[13.5px] font-semibold text-txt">{REPO_COUNT} GitHub repositories</p>
              <p className="mt-1 text-[12px] leading-relaxed text-mut">
                Stars, language and description straight from the GitHub search API. Search a plain phrase like &quot;video
                generator&quot; or &quot;voice cloning&quot;.
              </p>
              <Link href="/repos/" className="mt-3 inline-flex rounded-full bg-ink px-3.5 py-1.5 text-[11.5px] font-semibold text-onink">
                Browse repositories
              </Link>
            </div>
            <div className="border-t border-line pt-4">
              <p className="text-[13.5px] font-semibold text-txt">{API_ROWS.length} free APIs</p>
              <p className="mt-1 text-[12px] leading-relaxed text-mut">
                Each with the free tier the provider documents and whether a key is needed. {nosignup} need no key at all.
                Checked {prettyDate(APIS.updated)}.
              </p>
              <Link href="/apis/" className="mt-3 inline-flex rounded-full border border-line px-3.5 py-1.5 text-[11.5px] text-mut hover:text-txt">
                Open the API directory
              </Link>
            </div>
          </div>
        </div>

        {GAMES.length ? (
          <>
            <SectionTitle note="Three small browser games, made for this site. No download, no login, no ads inside the games.">
              Play something while you wait
            </SectionTitle>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {GAMES.map((g) => (
                <Link
                  key={g.slug}
                  href={g.path}
                  className="group rounded-[12px] bg-[#0F1626] p-5 text-[#E9EEFB] transition-colors hover:bg-[#131C30]"
                >
                  <p className="text-[10px] uppercase tracking-[0.14em] text-[#6EE7FF]">{g.category}</p>
                  <p className="disp mt-2 text-[18px] text-[#E9EEFB]">{g.name}</p>
                  <p className="mt-1 text-[12px] text-[#93A1BD]">Play in the browser</p>
                </Link>
              ))}
            </div>
            <p className="mt-3 text-[12px] text-dim">
              <Link href="/games/" prefetch={false} className="link-u text-mut hover:text-txt">All games</Link>
            </p>
          </>
        ) : null}

        <AdSlot slot="homeMid" />

        {/* ---------------- latest ---------------- */}
        <SectionTitle note="Newest first. The number on the left is the launch's all-time traction rank, not its place in this list.">
          Latest launches
        </SectionTitle>
        <div className="border-t border-line">
          {latest.map((r) => (
            <div key={r.slug} className="group grid grid-cols-[34px_1fr_auto] items-center gap-3 border-b border-line py-3 last:border-b-0">
              <span className="num text-[11px] text-dim">{r.trank}</span>
              <span className="min-w-0">
                <Link href={`/site/${r.slug}/`} className="block truncate text-[13.5px] font-semibold text-txt group-hover:text-accent">{r.name}</Link>
                <span className="block truncate text-[10.5px] text-dim">{metricLabel(r)}</span>
              </span>
              <span className="whitespace-nowrap text-[10.5px] text-dim">{prettyDate(r.date)}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[12px] text-dim">
          <Link href="/latest/" className="link-u text-mut hover:text-txt">Everything, newest first</Link>
          {' · '}
          <Link href="/latest/" className="link-u text-mut hover:text-txt">What is new</Link>
          {' · '}
          <Link href="/feed.xml" className="link-u text-mut hover:text-txt">RSS feed</Link>
        </p>

        {/* ---------------- FAQ ---------------- */}
        <SectionTitle>Questions about NaukriQ</SectionTitle>
        <div className="divide-y divide-line border-t border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13.5px] font-semibold text-txt">
                {q}
                <span className="text-dim transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 max-w-[72ch] text-[13px] leading-relaxed text-mut">{a}</p>
            </details>
          ))}
        </div>

        <Foot />
      </main>
      <BottomNav />
    </>
  );
}
