import Link from 'next/link';
import { SaveButton } from '@/components/Save';
import Favicon from './Favicon';
import MobileNav from './MobileNav';
import ThemeToggle from './ThemeToggle';
import type { Row } from '@/lib/data';
import AdSlot from './AdSlot';
import { SITE_CONFIG } from '@/lib/site-config';
import { Mark40, Reveal } from './motion';
import {
  API_BY_CAT, API_CATS, API_CATNAME, API_ROWS, API_TO_LAUNCH, BRAND_NAME, BRAND_TLD, BY_MONTH, CATNAME, CATS, MONTHS,
  ORDER, PRICING, ROWS, metaLine, metricLabel, monthName, prettyDate, sourceLabel, type Api,
} from '@/lib/data';

/** One container width for the whole site. */
export const WRAP = 'mx-auto w-full max-w-[1180px] px-5 sm:px-7';

export const NAV_LINKS: [string, string][] = [
  ['/latest/?range=week', 'This week'],
  ['/latest/', 'Latest'],
  ['/rankings/', 'Rankings'],
  ['/ai/', 'AI tools'],
  ['/ai-news/', 'AI news'],
  ['/ai-pricing/', 'AI pricing'],
  ['/games/', 'Games'],
  ['/play/', 'Play'],
  ['/news/', 'News'],
  ['/cricket/', 'Cricket'],
  ['/demo/', 'Demo'],
  ['/saved/', 'Saved'],
  ['/apis/', 'Free APIs'],
  ['/tiers/', 'Tiers'],
  ['/top/', 'Top'],
  ['/search/', 'Search'],
  ['/about/', 'About'],
  ['/tools/', 'Tools'],
  ['/submit/', 'Submit a launch'],
];

// The header keeps six; the drawer above carries all of them.
// [href, label, wide-only]. Wide-only items appear from xl up so the bar never
// runs under the search box between 1024 and 1280px.
const NAV_TOP: [string, string, boolean?][] = [
  ['/latest/', 'Latest'],
  ['/rankings/', 'Rankings'],
  ['/tools/', 'Tools'],
  ['/games/', 'Games'],
  ['/play/', 'Play'],
  ['/news/', 'News'],
  ['/saved/', 'Saved'],
  ['/cricket/', 'Cricket', true],
  ['/demo/', 'Demo', true],
  ['/apis/', 'Free APIs', true],
];

export function Mark() {
  // The brand mark is the same file the favicon uses, so the tab icon and the
  // header can never drift apart.
  return (
    <>
      <img
        src="/brand/naukriq-mark.svg"
        alt=""
        width={30}
        height={30}
        className="brand-mark-light h-[30px] w-[30px] shrink-0 select-none"
        aria-hidden="true"
      />
      <img
        src="/brand/naukriq-mark-dark.svg"
        alt=""
        width={30}
        height={30}
        className="brand-mark-dark h-[30px] w-[30px] shrink-0 select-none"
        aria-hidden="true"
      />
    </>
  );
}

export function Nav({ active = '' }: { active?: string }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-bg/80 backdrop-blur-md">
      <div className={`${WRAP} flex h-[64px] items-center gap-3`}>
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <Mark />
          <span className="disp text-[19px] leading-none tracking-[-0.04em]">
            {BRAND_NAME}
            <span className="font-medium text-dim">{BRAND_TLD}</span>
          </span>
        </Link>

        <nav className="ml-2 hidden min-w-0 items-center gap-0.5 overflow-hidden md:flex xl:ml-4">
          {NAV_TOP.map(([href, label, wideOnly]) => {
            const on = active === href;
            return (
              <Link
                key={href}
                href={href}
                // /games/ is a static page, not a Next route: prefetching it asks
                // for an RSC payload that does not exist and logs a 404.
                prefetch={href === '/games/' ? false : undefined}
                className={`whitespace-nowrap rounded-full px-2.5 py-[7px] text-[12px] transition-colors ${wideOnly ? 'hidden 2xl:block ' : ''}${
                  on ? 'bg-chip font-semibold text-txt' : 'text-mut hover:bg-chip/70 hover:text-txt'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <form action="/search/" method="get" role="search" className="hidden lg:block">
            <div className="flex items-center gap-2 rounded-full border border-line bg-surf px-3 py-[6px] focus-within:border-ink">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-[14px] w-[14px] text-dim">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.2-3.2" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                name="q"
                placeholder="Search launches"
                aria-label="Search launches"
                className="w-[104px] bg-transparent text-[12.5px] text-txt placeholder:text-dim focus:outline-none xl:w-[132px]"
              />
            </div>
          </form>
          <ThemeToggle />
          <Link
            href="/submit/"
            className="hidden min-h-[38px] rounded-full bg-ink px-4 py-[9px] text-[12.5px] font-semibold text-onink transition-all hover:bg-[#2A2C22] active:translate-y-px sm:block"
          >
            Submit a launch
          </Link>
          <MobileNav links={NAV_LINKS} active={active} />
        </div>
      </div>
    </header>
  );
}

const FOOT_COLS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Explore',
    links: [
      ['/latest/?range=week', 'This week'],
      ['/latest/', 'Latest'],
      ['/rankings/', 'Rankings'],
      ['/top/', 'Top by traction'],
      ['/tiers/', 'Tiers S to D'],
      ['/category/', 'Categories'],
      ['/month/', 'By month'],
      ['/from/', 'By source'],
    ],
  },
  {
    title: 'Data',
    links: [
      ['/apis/', 'Free APIs'],
      ['/apis/free-no-signup/', 'APIs with no signup'],
      ['/repos/', 'GitHub repos'],
      ['/ai-pricing/', 'AI model prices'],
      ['/ai-news/', 'AI news'],
      ['/ai/', 'AI tool guides'],
      ['/games/', 'Browser games'],
      ['/tools/', 'Every tool page'],
      ['/feed.xml', 'RSS feed'],
    ],
  },
  {
    title: 'NaukriQ',
    links: [
      ['/about/', 'About'],
      ['/contact/', 'Contact'],
      ['/privacy-policy/', 'Privacy'],
      ['/terms/', 'Terms'],
      ['/submit/', 'Submit a launch'],
      ['/sitemap/', 'Sitemap'],
    ],
  },
];

export function Foot() {
  return (
    <footer className="mt-20 border-t border-line pt-10">
      <div className="grid gap-9 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex items-center gap-2.5">
            <Mark />
            <span className="disp text-[19px] leading-none tracking-[-0.04em]">
              {BRAND_NAME}
              <span className="font-medium text-dim">{BRAND_TLD}</span>
            </span>
          </Link>
          <p className="mt-3 max-w-[34ch] text-[12.5px] leading-relaxed text-dim">
            A directory of newly launched websites and tools, ordered by the traction each one got at launch. Every score
            shows the platform that reported it.
          </p>
          <p className="mt-3 text-[11.5px] text-dim">
            {['ai', 'design', 'dev', 'video', 'productivity', 'security', 'other'].map((c, i) => (
              <span key={c}>
                {i > 0 && ' · '}
                <Link href={`/category/${c}/`} className="hover:text-txt">
                  {CATNAME[c]}
                </Link>
              </span>
            ))}
          </p>
        </div>

        {FOOT_COLS.map((col) => (
          <div key={col.title}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-dim">{col.title}</p>
            <ul className="mt-3 space-y-[7px]">
              {col.links.map(([href, label]) => (
                <li key={`${href}-${label}`}>
                  <Link href={href} className="link-u text-[12.5px] text-mut hover:text-txt">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-9 flex flex-col gap-3 border-t border-line py-5 text-[11.5px] text-dim sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-[70ch] leading-relaxed">
          NaukriQ tracks launches announced on Show HN, Launch HN, Lobsters, toolhype.dev and GitHub, ordered by launch
          traction. A Tranco figure is a domain popularity rank aggregated over about 30 days, not a visit count.
        </p>
        {Object.entries(SITE_CONFIG.social).filter(([, url]) => url).length ? (
          <p className="shrink-0">
            {Object.entries(SITE_CONFIG.social)
              .filter(([, url]) => url)
              .map(([key, url], i) => (
                <span key={key}>
                  {i > 0 && ' · '}
                  <a href={String(url)} rel="noopener" target="_blank" className="hover:text-txt">
                    {key === 'x' ? 'X' : key === 'producthunt' ? 'Product Hunt' : key.charAt(0).toUpperCase() + key.slice(1)}
                  </a>
                </span>
              ))}
          </p>
        ) : null}
      </div>
    </footer>
  );
}

export function BottomNav() {
  const items: [string, string][] = [
    ['/', 'Home'],
    ['/latest/', 'Latest'],
    ['/rankings/', 'Rankings'],
    ['/ai/', 'AI tools'],
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surf/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="flex justify-around">
        {items.map(([href, label]) => (
          <Link key={href} href={href} className="px-4 py-2.5 text-[11.5px] text-mut hover:text-txt">
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function Avatar({ r }: { r: Row }) {
  return <Favicon domain={r.domain} name={r.name} />;
}

/** The tool card used across the directory: logo, name, one line, category, score. */
export function LaunchCard({ r }: { r: Row }) {
  const price = PRICING[r.pricing] || '';
  const pct = Math.max(4, Math.min(100, Math.round((r.score || 0))));
  return (
    <Link
      href={`/site/${r.slug}/`}
      className="lift group flex min-w-0 flex-col gap-3 overflow-hidden rounded-[18px] border border-line bg-surf p-4 shadow-[0_1px_2px_rgba(18,20,15,0.04)]"
    >
      {r.hasShot ? (
        // Only the top of the screenshot is shown: at card size the whole page
        // turns into a smear, while the hero band still reads as a picture.
        <div className="relative mb-1 aspect-[3/2] w-full overflow-hidden rounded-[14px] border border-line/70 bg-surf2">
          <img
            src={`/shots-w/${r.slug}.webp`}
            alt={`${r.name} homepage, top of the page`}
            loading="lazy"
            decoding="async"
            className="absolute inset-x-0 top-0 h-[210%] w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/75 via-black/25 to-transparent px-2 pb-1.5 pt-6">
            <span className="min-w-0 truncate text-[10.5px] font-semibold text-white">{r.name}</span>
            <span className="shrink-0 rounded-full bg-white/85 px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.06em] text-ink">
              {sourceLabel(r.source)}
            </span>
          </span>
        </div>
      ) : (
        <div
          aria-hidden
          className="mb-1 grid aspect-[3/2] w-full place-items-center rounded-[14px] border border-line/70 bg-surf2"
        >
          <Mark40 domain={r.domain} name={r.name} size={40} />
        </div>
      )}
      <div className="flex items-start gap-3">
        <Avatar r={r} />
        <div className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[14px] font-semibold tracking-[-0.01em] text-txt">{r.name}</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-3.5 w-3.5 shrink-0 -translate-x-1 text-dim opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
            >
              <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="mt-0.5 block truncate text-[11.5px] text-dim">{r.domain}</span>
        </div>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-full bg-chip px-2 py-0.5 text-[11px] font-semibold tabular-nums text-mut">
            #{r.trank}
          </span>
          <SaveButton slug={r.slug} name={r.name} />
        </span>
      </div>

      <p className="line-clamp-2 min-h-[2.6em] text-[12.5px] leading-[1.45] text-mut">{shortLine(r)}</p>

      <div className="mt-auto flex items-center gap-2">
        <span className="rounded-full border border-line bg-surf2 px-2 py-[3px] text-[10.5px] text-mut">
          {CATNAME[r.category] || 'Other'}
        </span>
        {price ? <span className="rounded-full border border-line bg-surf2 px-2 py-[3px] text-[10.5px] text-mut">{price}</span> : null}
        <span className="ml-auto text-[10.5px] tabular-nums text-dim">{metricShort(r)}</span>
      </div>
      <span className="bar">
        <i style={{ width: `${pct}%` }} />
      </span>
    </Link>
  );
}

/** The one card in a section that gets room: bigger mark, bigger name, the score spelled out. */
export function LaunchCardFeatured({ r, label, note }: { r: Row; label?: string; note?: string }) {
  const pct = Math.min(100, Math.max(4, Math.round(r.score || 0)));
  return (
    <Link
      href={`/site/${r.slug}/`}
      className="lift group relative flex h-full flex-col gap-4 overflow-hidden rounded-[22px] border border-line bg-surf p-6"
    >
      <span aria-hidden className="absolute -right-6 -top-8 h-28 w-28 rounded-full bg-lime/25 blur-2xl" />
      {label ? (
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">{label}</span>
      ) : null}
      {r.hasShot ? (
        <img
          src={`/shots-w/${r.slug}.webp`}
          alt={`${r.name} preview`}
          loading="lazy"
          decoding="async"
          width={760}
          height={475}
          className="relative aspect-[16/9] w-full rounded-[14px] border border-line/70 object-cover object-top"
        />
      ) : null}
      <div className="relative flex items-start gap-4">
        <Mark40 domain={r.domain} name={r.name} size={54} eager />
        <div className="min-w-0">
          <p className="disp truncate text-[20px] tracking-[-0.03em] text-txt group-hover:text-accent">{r.name}</p>
          <p className="mt-0.5 truncate text-[12px] text-dim">{r.domain}</p>
          <p className="mt-2 line-clamp-3 max-w-[42ch] text-[13px] leading-relaxed text-mut">{shortLine(r)}</p>
        </div>
      </div>
      <div className="relative mt-auto">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[12px] text-mut">{metricLabel(r)}</p>
          <p className="disp text-[22px] leading-none tabular-nums text-txt">#{r.trank}</p>
        </div>
        <span className="bar mt-2 block">
          <i style={{ width: `${pct}%` }} />
        </span>
        <p className="mt-2 text-[10.5px] text-dim">
          {CATNAME[r.category] || 'Other'} · {prettyDate(r.date)} · reported by {sourceLabel(r.source)}
        </p>
        <p className="mt-4 border-t border-line pt-3 text-[11.5px] leading-relaxed text-dim">
          {note || `Why it sits here: it is the highest score in the directory right now, not the most visited site. The number above is the one ${sourceLabel(r.source)} published.`}
        </p>
      </div>
    </Link>
  );
}

function shortLine(r: Row) {
  const d = (r.desc || '').trim().replace(/^(Show HN|Launch HN):\s*/, '');
  if (!d) return 'No description was given on the launch thread.';
  if (d.length <= 104) return d;
  return `${d.slice(0, 104).split(' ').slice(0, -1).join(' ').replace(/[,;:·-]+$/, '')}…`;
}

function metricShort(r: Row) {
  const v = r.metric_value || 0;
  if (!v) return 'no platform score';
  if (r.metric === 'GitHub stars') return `${v.toLocaleString('en-US')} stars`;
  if (r.metric === 'HN points') return `${v.toLocaleString('en-US')} pts`;
  if (r.metric === 'X Buzz Score') return `${v}/100 buzz`;
  if (r.metric === 'Lobsters score') return `${v} score`;
  return `${v.toLocaleString('en-US')} ${r.metric}`;
}

export function LaunchRow({ r }: { r: Row }) {
  return (
    <div className="group grid grid-cols-[38px_1fr_auto] items-center gap-3 border-b border-line py-3 transition-colors hover:bg-surf/60">
      <span className="disp text-[13px] tabular-nums text-dim">{r.trank}</span>
      <span className="min-w-0">
        <Link href={`/site/${r.slug}/`} className="block truncate text-[14px] font-semibold text-txt group-hover:text-accent">
          {r.name}
        </Link>
        <span className="mt-0.5 block truncate text-[11px] text-dim">{metricLabel(r)}</span>
      </span>
      <span className="whitespace-nowrap text-[11px] text-dim">
        {CATNAME[r.category] || 'Other'} · {prettyDate(r.date)}
      </span>
    </div>
  );
}

export function StatStrip() {
  // Every number here is counted from the data at build time, so the strip can never
  // drift from the hero line above it.
  // sourceLabel() is the one mapping the whole site uses, so this count can never
  // disagree with the source strip or the rankings page.
  const sources = new Set(ROWS.map((r) => sourceLabel(r.source)));
  const stats: [string, string][] = [
    [String(ROWS.length), 'launches tracked'],
    [String(sources.size), 'sources'],
    [String(CATS.length), 'categories'],
    [String(API_ROWS.length), 'free APIs listed'],
  ];
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-6 border-y border-line py-6 sm:grid-cols-4">
      {stats.map(([n, l], i) => (
        <Reveal key={l} delay={i * 60}>
          <div className="disp text-[34px] leading-none tabular-nums tracking-[-0.05em]">{n}</div>
          <div className="mt-2 text-[10.5px] uppercase tracking-[0.13em] text-dim">{l}</div>
        </Reveal>
      ))}
    </div>
  );
}

export function SectionTitle({ children, note, num }: { children: React.ReactNode; note?: React.ReactNode; num?: string }) {
  return (
    <Reveal className="mt-14 mb-4">
      <h2 className="disp flex items-baseline gap-3 text-[25px] tracking-[-0.035em] sm:text-[30px]">
        {num ? <span className="text-[11px] font-semibold tabular-nums text-dim">{num}</span> : null}
        <span>{children}</span>
      </h2>
      {note ? <p className="mt-2 max-w-[68ch] text-[13px] leading-relaxed text-dim">{note}</p> : null}
    </Reveal>
  );
}

export function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1.5 mr-1.5 inline-flex items-center gap-1.5 rounded-full border border-line bg-surf2 px-3 py-1 text-[11px] text-mut">
      {children}
    </span>
  );
}

export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="my-6 grid gap-px overflow-hidden rounded-[18px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
      {items.map(([dt, dd]) => (
        <div key={dt} className="min-w-0 bg-surf p-4">
          <dt className="mb-1.5 text-[9.5px] uppercase tracking-[0.12em] text-dim">{dt}</dt>
          <dd className="text-[12.5px] leading-snug text-txt">{dd}</dd>
        </div>
      ))}
    </dl>
  );
}

export function metricText(r: Row) {
  return metricLabel(r);
}

// ---------- list building blocks shared by the long-tail pages ----------

export function RowList({ items, showCat = true }: { items: Row[]; showCat?: boolean }) {
  const [first, ...rest] = items;
  if (items.length >= 4) {
    return (
      <>
        <AdSlot slot="listTop" minHeight={250} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Reveal>
            <LaunchCardFeatured
              r={first}
              label="Top of this list"
              note={`Why it is first here: this list is in launch-traction order, and ${first.name} has the highest score in it. That score is the number ${sourceLabel(first.source)} published, not a traffic figure.`}
            />
          </Reveal>
          {rest.map((r, i) => (
            <Reveal key={r.slug} delay={Math.min(i, 8) * 40}>
              <LaunchCard r={r} />
            </Reveal>
          ))}
        </div>
      </>
    );
  }
  return (
    <>
      <AdSlot slot="listTop" minHeight={250} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((r, i) => (
          <Reveal key={r.slug} delay={Math.min(i, 8) * 40}>
            <LaunchCard r={r} />
          </Reveal>
        ))}
      </div>
    </>
  );
}

export function CatNav({ active = '' }: { active?: string }) {
  return (
    <nav className="mt-5 flex flex-wrap gap-2">
      {CATS.map(([c, n]) => (
        <Link
          key={c}
          href={`/category/${c}/`}
          aria-current={active === c ? 'page' : undefined}
          className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
            active === c ? 'border-ink bg-ink text-onink' : 'border-line bg-surf text-mut hover:border-line2 hover:text-txt'
          }`}
        >
          {n} <span className={active === c ? 'opacity-70' : 'text-dim'}>{ROWS.filter((r) => r.category === c).length}</span>
        </Link>
      ))}
    </nav>
  );
}

export function MonthLinks({ active, scope }: { active?: string; scope?: string }) {
  const items = MONTHS.map((m) => {
    const n = BY_MONTH[m].filter((r) => (scope ? r.category === scope : true)).length;
    return { m, n };
  }).filter((x) => x.n >= (scope ? 3 : 1));
  if (!items.length) return null;
  return (
    <nav className="mt-3 flex flex-wrap gap-2">
      {items.map(({ m, n }) => (
        <Link
          key={m}
          href={scope ? `/category/${scope}/${m}/` : `/month/${m}/`}
          aria-current={active === m ? 'page' : undefined}
          className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
            active === m ? 'border-ink bg-ink text-onink' : 'border-line bg-surf text-mut hover:text-txt'
          }`}
        >
          {monthName(m)} <span className={active === m ? 'opacity-70' : 'text-dim'}>{n}</span>
        </Link>
      ))}
    </nav>
  );
}

export function RelCard({ href, title, sub }: { href: string; title: string; sub: string }) {
  return (
    <Link href={href} className="lift block rounded-[16px] border border-line bg-surf p-3.5">
      <b className="block truncate text-[12.5px] text-txt">{title}</b>
      <span className="mt-1 block truncate text-[11px] text-dim">{sub}</span>
    </Link>
  );
}

export function ApiRow({ a }: { a: Api }) {
  return (
    <div className="border-t border-line py-4">
      <div className="flex flex-wrap items-baseline gap-2.5">
        <Link href={`/apis/${a.slug}/`} className="text-[15px] font-semibold text-txt hover:text-accent">{a.name}</Link>
        <span className="ml-auto flex flex-wrap gap-1.5">
          <span className="rounded-full border border-line bg-surf2 px-2.5 py-0.5 text-[10.5px] text-mut">
            {API_CATNAME[a.category] || 'Other'}
          </span>
          <span className="rounded-full border border-line bg-surf2 px-2.5 py-0.5 text-[10.5px] text-mut">
            {a.signup ? 'Signup needed' : 'No signup'}
          </span>
        </span>
      </div>
      <p className="mt-1.5 text-[12.5px] text-mut">{a.what}</p>
      <p className="mt-1 text-[12px] text-dim"><b className="font-semibold text-mut">Free tier:</b> {a.free}</p>
      <p className="mt-1 text-[11.5px] text-dim">
        <a href={a.docs} rel="nofollow noopener" target="_blank" className="text-mut hover:text-accent">API docs ↗</a>
        {' · '}
        <Link href={`/apis/${a.slug}/`} className="text-mut hover:text-accent">Details</Link>
      </p>
    </div>
  );
}

export function ApiLaunchBlock({ apiCat }: { apiCat: string }) {
  const lc = API_TO_LAUNCH[apiCat];
  if (!lc) return null;
  const rows = ORDER.filter((r) => r.category === lc).sort((a, b) => a.trank - b.trank).slice(0, 6);
  if (!rows.length) return null;
  return (
    <>
      <SectionTitle note={<>Recent {CATNAME[lc] || lc} launches from the directory, in launch traction order.{' '}
        <Link href={`/category/${lc}/`} className="text-mut underline decoration-line underline-offset-2 hover:text-txt">
          See all {ROWS.filter((r) => r.category === lc).length}
        </Link>.</>}>
        Launches in this space
      </SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((x) => <RelCard key={x.slug} href={`/site/${x.slug}/`} title={x.name} sub={metricLabel(x)} />)}
      </div>
    </>
  );
}

export function ApiCatNav({ active = '' }: { active?: string }) {
  return (
    <nav className="mt-5 flex flex-wrap gap-2">
      {API_CATS.filter(([c]) => API_BY_CAT[c]).map(([c, n]) => (
        <Link
          key={c}
          href={`/apis/${c}/`}
          className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
            active === c ? 'border-ink bg-ink text-onink' : 'border-line bg-surf text-mut hover:text-txt'
          }`}
        >
          {n} <span className={active === c ? 'opacity-70' : 'text-dim'}>{API_BY_CAT[c].length}</span>
        </Link>
      ))}
    </nav>
  );
}

export function Crumbs({ items }: { items: [string, string][] }) {
  return (
    <p className="mb-5 text-[11.5px] text-dim">
      {items.map(([href, label], i) => (
        <span key={`${href}-${label}`}>
          {i > 0 && ' / '}
          {i === items.length - 1 || href === '' ? label : (
            <Link href={href} className="text-mut hover:text-txt">{label}</Link>
          )}
        </span>
      ))}
    </p>
  );
}

export function Lede({ children }: { children: React.ReactNode }) {
  return <p className="max-w-[62ch] text-[15px] leading-[1.65] text-mut sm:text-[16px]">{children}</p>;
}

export function H1({ children }: { children: React.ReactNode }) {
  return <h1 className="disp mb-3 text-[clamp(30px,5vw,44px)] tracking-[-0.04em]">{children}</h1>;
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-line bg-surf px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
      <span className="h-1.5 w-1.5 rounded-full bg-lime2" />
      {children}
    </p>
  );
}

export function Tagline({ children }: { children: React.ReactNode }) {
  return <p className="mt-5 text-[11.5px] text-dim">{children}</p>;
}

export function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 rounded-[18px] border border-line bg-surf p-5 shadow-[0_1px_2px_rgba(18,20,15,0.04)]">
      <div className="border-l-2 border-lime2 pl-4">
        <p className="text-[12.5px] leading-relaxed text-mut">{children}</p>
      </div>
    </div>
  );
}

export function Btn({ href, children, primary = false, external = false }: { href: string; children: React.ReactNode; primary?: boolean; external?: boolean }) {
  const cls = primary
    ? 'inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-[9px] text-[12.5px] font-semibold text-onink transition-transform hover:-translate-y-px hover:opacity-90 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg'
    : 'inline-flex items-center gap-1.5 rounded-full border border-line bg-surf px-4 py-[9px] text-[12.5px] text-mut transition-colors hover:border-line2 hover:text-txt active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg';
  if (external) {
    return <a href={href} rel="nofollow noopener" target="_blank" className={cls}>{children}</a>;
  }
  return <Link href={href} className={cls}>{children}</Link>;
}

export function Shell({ children, active = '' }: { children: React.ReactNode; active?: string }) {
  return (
    <>
      <Nav active={active} />
      <div className={`${WRAP} pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8 md:pb-16`}>
        {children}
        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
