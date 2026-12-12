import Link from 'next/link';
import Favicon from './Favicon';
import type { Row } from '@/lib/data';
import { SITE_CONFIG } from '@/lib/site-config';
import {
  API_BY_CAT, API_CATS, API_CATNAME, API_TO_LAUNCH, BRAND_NAME, BRAND_TLD, BY_MONTH, CATNAME, CATS, MONTHS,
  NAME_COUNT, ORDER, PRICING, ROWS, metaLine, metricLabel, monthName, prettyDate, type Api,
} from '@/lib/data';

export const NAV_LINKS: [string, string][] = [
  ['/', 'Directory'],
  ['/new/', 'New'],
  ['/this-week/', 'This week'],
  ['/latest/', 'Latest'],
  ['/apis/', 'Free APIs'],
  ['/tiers/', 'Tiers'],
  ['/top/', 'Top'],
  ['/search/', 'Search'],
  ['/about/', 'About'],
];

export function Mark() {
  return (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-ink text-sm font-extrabold text-white">
      {BRAND_NAME[0].toUpperCase()}
    </span>
  );
}

export function Nav({ active = '' }: { active?: string }) {
  return (
    <header className="sticky top-0 z-20 mb-6 flex flex-nowrap items-center gap-x-4 border-b border-line bg-bg/95 pb-3 pt-3 backdrop-blur">
      <Link href="/" className="flex shrink-0 items-center gap-2 text-[17px] font-bold tracking-tight">
        <Mark />
        <span>{BRAND_NAME}</span>
        <span className="font-medium text-dim">{BRAND_TLD}</span>
      </Link>
      <nav className="-mx-1 flex min-w-0 flex-1 gap-3.5 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none] sm:gap-[18px] [&::-webkit-scrollbar]:hidden">
        {NAV_LINKS.map(([href, label]) => {
          const on = active === href;
          return (
            <Link
              key={href}
              href={href}
              className={`shrink-0 whitespace-nowrap py-1.5 text-[12px] transition-colors sm:text-[12.5px] ${
                on ? 'border-b-2 border-ink font-semibold text-txt' : 'text-mut hover:text-txt'
              }`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      <form action="/search/" method="get" role="search" className="ml-auto hidden md:block">
        <input
          type="search"
          name="q"
          placeholder="Search launches"
          aria-label="Search launches"
          className="w-[170px] rounded-[10px] border border-line bg-surf px-2.5 py-[7px] text-[12px] text-txt placeholder:text-dim focus:border-ink focus:outline-none"
        />
      </form>
    </header>
  );
}

export function Foot() {
  return (
    <footer className="mt-10 border-t border-line pt-5 text-[11px] leading-relaxed text-dim">
      <p className="mb-2">
        {['ai', 'design', 'dev', 'video', 'productivity', 'security', 'other'].map((c, i) => (
          <span key={c}>
            {i > 0 && ' · '}
            <Link href={`/category/${c}/`} className="hover:text-txt">
              {CATNAME[c]}
            </Link>
          </span>
        ))}
      </p>
      <p className="mb-2">
        {[
          ['/', 'Directory'],
          ['/new/', 'What is new'],
          ['/apis/', 'Free APIs'],
          ['/tiers/', 'Tiers'],
          ['/top/', 'Top by traction'],
          ['/latest/', 'Latest'],
          ['/search/', 'Search'],
          ['/sitemap.xml', 'Sitemap'],
          ['/feed.xml', 'Feed'],
        ].map(([h, l], i) => (
          <span key={h}>
            {i > 0 && ' · '}
            <Link href={h} className="hover:text-txt">
              {l}
            </Link>
          </span>
        ))}
      </p>
      <p>
        NaukriQ tracks launches announced on Show HN, Launch HN, Lobsters, toolhype.dev and GitHub, ordered by launch
        traction. A Tranco figure is a domain popularity rank aggregated over about 30 days, not a visit count.
      </p>
      {Object.entries(SITE_CONFIG.social).filter(([, url]) => url).length ? (
        <p className="mt-2">
          {Object.entries(SITE_CONFIG.social)
            .filter(([, url]) => url)
            .map(([key, url], i) => (
              <span key={key}>
                {i > 0 && ' \u00b7 '}
                <a href={String(url)} rel="noopener" target="_blank" className="hover:text-txt">
                  {key === 'x' ? 'X' : key === 'producthunt' ? 'Product Hunt' : key.charAt(0).toUpperCase() + key.slice(1)}
                </a>
              </span>
            ))}
        </p>
      ) : null}
    </footer>
  );
}

export function BottomNav() {
  const items: [string, string][] = [
    ['/', 'Directory'],
    ['/new/', 'New'],
    ['/apis/', 'APIs'],
    ['/search/', 'Search'],
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-line bg-white/95 py-2.5 text-[11px] backdrop-blur md:hidden">
      {items.map(([href, label]) => (
        <Link key={href} href={href} className="px-3 py-1 text-mut hover:text-txt">
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function Avatar({ r }: { r: Row }) {
  return <Favicon domain={r.domain} name={r.name} />;
}

export function LaunchCard({ r }: { r: Row }) {
  const price = PRICING[r.pricing] || '';
  return (
    <Link
      href={`/site/${r.slug}/`}
      className="group flex min-w-0 items-center gap-3 rounded-xl border border-line bg-surf p-3 shadow-[0_1px_2px_rgba(20,20,20,0.04)] transition-colors hover:border-[#CFC9BC] hover:bg-surf2"
    >
      <Avatar r={r} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold text-txt group-hover:text-accent">{r.name}</span>
        <span className="mt-0.5 block truncate text-[11px] text-dim">
          {CATNAME[r.category] || 'Other'}
          {price ? ` · ${price}` : ''}
        </span>
      </span>
      <span className="shrink-0 rounded-lg bg-[#F1EFE8] px-2 py-0.5 text-[12px] font-semibold tabular-nums text-ink">#{r.trank}</span>
    </Link>
  );
}

export function LaunchRow({ r }: { r: Row }) {
  return (
    <div className="grid grid-cols-[44px_1fr_auto] items-baseline gap-3 border-b border-line py-2.5">
      <span className="text-[11px] tabular-nums text-dim">{String(r.trank).padStart(2, '0')}</span>
      <Link href={`/site/${r.slug}/`} className="truncate text-[13.5px] font-semibold text-txt hover:text-accent">
        {r.name}
      </Link>
      <span className="whitespace-nowrap text-[11px] text-dim">
        {CATNAME[r.category] || 'Other'} · {prettyDate(r.date)}
      </span>
    </div>
  );
}

export function StatStrip() {
  const stats: [string, string][] = [
    ['336', 'launches tracked'],
    ['5', 'sources'],
    ['7', 'categories'],
    ['108', 'free APIs listed'],
  ];
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-5 border-y border-line py-5 sm:grid-cols-4">
      {stats.map(([n, l]) => (
        <div key={l}>
          <div className="text-[30px] font-bold leading-none tracking-tight tabular-nums">{n}</div>
          <div className="mt-1.5 text-[10px] uppercase tracking-[0.12em] text-dim">{l}</div>
        </div>
      ))}
    </div>
  );
}

export function SectionTitle({ children, note }: { children: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="mt-9 mb-3">
      <h2 className="text-[17px] font-semibold tracking-tight">{children}</h2>
      {note ? <p className="mt-1 text-[11.5px] text-dim">{note}</p> : null}
    </div>
  );
}

export function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1.5 mr-1.5 inline-flex items-center gap-1.5 rounded-xl border border-line bg-surf2 px-2.5 py-1 text-[10.5px] text-mut">
      {children}
    </span>
  );
}

export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="my-5 grid gap-4 rounded-xl border border-line bg-surf p-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(([dt, dd]) => (
        <div key={dt} className="min-w-0">
          <dt className="mb-1 text-[9.5px] uppercase tracking-[0.1em] text-dim">{dt}</dt>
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
  return (
    <div>
      {items.map((r) => {
        return (
          <div key={r.slug} className="grid grid-cols-[36px_1fr_auto] items-baseline gap-3 border-b border-line py-2.5">
            <span className="text-[11px] tabular-nums text-dim">{String(r.trank).padStart(2, '0')}</span>
            <Link href={`/site/${r.slug}/`} className="min-w-0 truncate text-[13.5px] font-semibold text-txt hover:text-accent">
              {r.name}
              {NAME_COUNT[r.name] > 1 ? <span className="ml-1.5 text-[11px] font-normal text-dim">{r.domain}</span> : null}
            </Link>
            <span className="whitespace-nowrap text-[11px] text-dim">{metaLine(r, showCat)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function CatNav({ active = '' }: { active?: string }) {
  return (
    <nav className="mt-4 flex flex-wrap gap-2">
      {CATS.map(([c, n]) => (
        <Link
          key={c}
          href={`/category/${c}/`}
          className={`rounded-xl border px-2.5 py-1.5 text-[11.5px] ${
            active === c ? 'border-ink text-txt' : 'border-line bg-surf text-mut hover:text-txt'
          }`}
        >
          {n} <span className="ml-1 text-dim">{ROWS.filter((r) => r.category === c).length}</span>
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
          className={`rounded-xl border px-2.5 py-1.5 text-[11.5px] ${
            active === m ? 'border-ink text-txt' : 'border-line bg-surf text-mut hover:text-txt'
          }`}
        >
          {monthName(m)} <span className="ml-1 text-dim">{n}</span>
        </Link>
      ))}
    </nav>
  );
}

export function RelCard({ href, title, sub }: { href: string; title: string; sub: string }) {
  return (
    <Link href={href} className="rounded-xl border border-line bg-surf p-3 shadow-[0_1px_2px_rgba(20,20,20,0.04)] transition-colors hover:border-[#CFC9BC] hover:bg-surf2">
      <b className="block truncate text-[12.5px] text-txt">{title}</b>
      <span className="mt-1 block truncate text-[11px] text-dim">{sub}</span>
    </Link>
  );
}

export function ApiRow({ a }: { a: Api }) {
  return (
    <div className="border-t border-line py-3.5">
      <div className="flex flex-wrap items-baseline gap-2.5">
        <Link href={`/apis/${a.slug}/`} className="text-[14.5px] font-semibold text-txt hover:text-accent">{a.name}</Link>
        <span className="ml-auto flex flex-wrap gap-1.5">
          <span className="rounded-lg border border-line bg-surf2 px-2 py-0.5 text-[10.5px] text-mut">
            {API_CATNAME[a.category] || 'Other'}
          </span>
          <span className="rounded-lg border border-line bg-surf2 px-2 py-0.5 text-[10.5px] text-mut">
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
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((x) => <RelCard key={x.slug} href={`/site/${x.slug}/`} title={x.name} sub={metricLabel(x)} />)}
      </div>
    </>
  );
}

export function ApiCatNav({ active = '' }: { active?: string }) {
  return (
    <nav className="mt-4 flex flex-wrap gap-2">
      {API_CATS.filter(([c]) => API_BY_CAT[c]).map(([c, n]) => (
        <Link
          key={c}
          href={`/apis/${c}/`}
          className={`rounded-xl border px-2.5 py-1.5 text-[11.5px] ${
            active === c ? 'border-ink text-txt' : 'border-line bg-surf text-mut hover:text-txt'
          }`}
        >
          {n} <span className="ml-1 text-dim">{API_BY_CAT[c].length}</span>
        </Link>
      ))}
    </nav>
  );
}

export function Crumbs({ items }: { items: [string, string][] }) {
  return (
    <p className="mb-3.5 text-[11.5px] text-dim">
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
  return <p className="max-w-[62ch] text-[14px] leading-relaxed text-mut">{children}</p>;
}

export function H1({ children }: { children: React.ReactNode }) {
  return <h1 className="mb-2.5 text-[28px] font-bold leading-[1.12] tracking-[-0.02em] sm:text-[34px]">{children}</h1>;
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-accent">{children}</p>;
}

export function Tagline({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 text-[11.5px] text-dim">{children}</p>;
}

export function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-5 rounded-r-xl border-l-2 border-[#B9E64A] bg-surf p-4">
      <p className="text-[12px] leading-relaxed text-mut">{children}</p>
    </div>
  );
}

export function Btn({ href, children, primary = false, external = false }: { href: string; children: React.ReactNode; primary?: boolean; external?: boolean }) {
  const cls = primary
    ? 'rounded-xl bg-ink px-4 py-2 text-[12px] font-semibold text-white hover:bg-black hover:opacity-90'
    : 'rounded-xl border border-line bg-surf px-4 py-2 text-[12px] text-mut hover:text-txt';
  if (external) {
    return <a href={href} rel="nofollow noopener" target="_blank" className={cls}>{children}</a>;
  }
  return <Link href={href} className={cls}>{children}</Link>;
}

export function Shell({ children, active = '' }: { children: React.ReactNode; active?: string }) {
  return (
    <>
      <div className="mx-auto max-w-[920px] px-5 pb-24 pt-5 sm:px-6 md:pb-16">
        <Nav active={active} />
        {children}
        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
