import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  CATNAME, DAY_SET, DOMAIN, NAME_COUNT, PRICING, ROWS, SRC_SLUG, alternatives, metricLabel, monthName,
  prettyDate, rankLine, shortDesc, tierOf, type Row,
} from '@/lib/data';
import { BottomNav, Facts, Foot, Nav, SectionTitle, Tag } from '@/components/ui';

export const dynamicParams = false;

export function generateStaticParams() {
  return ROWS.map((r) => ({ slug: r.slug }));
}

function get(slug: string): Row | undefined {
  return ROWS.find((r) => r.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const r = get(slug);
  if (!r) return {};
  const cname = CATNAME[r.category] || 'Other';
  const shown = NAME_COUNT[r.name] === 1 ? r.name : `${r.name} (${r.domain})`;
  const tail = `Launched ${prettyDate(r.date)}, ${metricLabel(r)}, ` +
    (r.traffic && !r.hosted_on ? `Tranco domain popularity rank #${r.traffic.toLocaleString('en-US')}.` : 'no domain rank of its own.');
  const d = (r.desc || '').trim().replace(/^(Show HN|Launch HN):\s*/, '');
  let first = d ? d.split(/(?<=[.!?])\s+/)[0] : r.name;
  const room = 158 - r.name.length - tail.length - 3;
  if (first.length > room) first = first.slice(0, Math.max(40, room)).split(' ').slice(0, -1).join(' ') + '…';
  return {
    title: `${shown} — ${cname} launch | NaukriQ`,
    description: `${r.name}: ${first} ${tail}`,
    alternates: { canonical: `/site/${r.slug}/` },
    openGraph: { title: shown, description: shortDesc(r), url: `${DOMAIN}/site/${r.slug}/` },
  };
}

export default async function LaunchPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = get(slug);
  if (!r) notFound();
  const cname = CATNAME[r.category] || 'Other';
  const rel = alternatives(r, 6);
  const app = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: r.name,
    url: r.url,
    applicationCategory: cname,
    datePublished: r.date,
    description: shortDesc(r),
    ...(r.pricing === 'free' ? { offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } } : {}),
    isPartOf: { '@type': 'WebSite', name: 'NaukriQ', url: `${DOMAIN}/` },
  };
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'NaukriQ', item: `${DOMAIN}/` },
      { '@type': 'ListItem', position: 2, name: `${cname} launches`, item: `${DOMAIN}/category/${r.category}/` },
      { '@type': 'ListItem', position: 3, name: r.name, item: `${DOMAIN}/site/${r.slug}/` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(app) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <div className="mx-auto max-w-[920px] px-5 pb-24 pt-5 sm:px-6 md:pb-16">
        <Nav />
        <p className="mb-3.5 text-[11.5px] text-dim">
          <Link href="/" className="text-mut hover:text-txt">NaukriQ</Link>
          {' / '}
          <Link href={`/category/${r.category}/`} className="text-mut hover:text-txt">{cname}</Link>
          {' / '}
          {r.name}
        </p>
        <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-accent">
          {cname} launch · {prettyDate(r.date)}
        </p>
        <h1 className="mb-2.5 text-[30px] font-bold leading-[1.12] tracking-[-0.02em] sm:text-[36px]">{r.name}</h1>
        <p className="max-w-[62ch] text-[14px] leading-relaxed text-mut">{shortDesc(r)}</p>

        <div className="mt-4">
          <Tag><b className="font-semibold text-txt">Tier {tierOf(r)}</b> by launch traction</Tag>
          <Tag><b className="font-semibold text-txt">{r.source}</b> {metricLabel(r)}</Tag>
          <Tag>{cname}</Tag>
          <Tag>{PRICING[r.pricing] || 'Pricing not stated'}</Tag>
          {r.traffic && !r.hosted_on ? <Tag>Tranco #{r.traffic.toLocaleString('en-US')}</Tag> : null}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={r.url}
            rel="nofollow noopener"
            target="_blank"
            className="rounded-xl bg-ink px-4 py-2 text-[12px] font-semibold text-white hover:bg-black hover:opacity-90"
          >
            Visit {r.domain} ↗
          </a>
          <Link href={`/category/${r.category}/`} className="rounded-xl border border-line bg-surf px-4 py-2 text-[12px] text-mut hover:text-txt">
            All {cname} launches
          </Link>
          <Link href="/" className="rounded-xl border border-line bg-surf px-4 py-2 text-[12px] text-mut hover:text-txt">
            Open the directory
          </Link>
        </div>

        <Facts
          items={[
            ['Category', <Link key="c" href={`/category/${r.category}/`} className="text-txt underline decoration-line underline-offset-2 hover:text-accent">{cname} launches</Link>],
            ['Launched', prettyDate(r.date)],
            ['Pricing', PRICING[r.pricing] || 'Not stated'],
            ['Platform score', <>{metricLabel(r)} <em className="not-italic text-dim">from {r.source}</em></>],
            ['Traction rank', <>#{r.trank} of {ROWS.length} <em className="not-italic text-dim">by launch traction</em></>],
            ['Tranco popularity rank', rankLine(r)],
            ['Announced on', <a key="s" href={r.source_url} rel="nofollow noopener" target="_blank" className="hover:text-accent">{r.source} ↗</a>],
            ['Website', <a key="w" href={r.url} rel="nofollow noopener" target="_blank" className="hover:text-accent">{r.domain} ↗</a>],
          ]}
        />

        <div className="rounded-r-xl border-l-2 border-[#B9E64A] bg-surf p-4">
          <p className="text-[12px] leading-relaxed text-mut">
            How this rank works: the position is this launch&apos;s place in our traction order, built from the score its
            own platform reports ({metricLabel(r)}), never from an estimate. The Tranco figure, where there is one, is a
            domain popularity rank aggregated over about 30 days of public browsing data. It is a popularity ranking, not
            a visit count, and a launch on a shared platform keeps no rank of its own.
          </p>
        </div>

        <p className="mt-4 text-[11.5px] text-dim">
          {DAY_SET.has(r.date) ? (
            <Link href={`/day/${r.date}/`} className="hover:text-txt">Everything launched on {prettyDate(r.date)}</Link>
          ) : (
            <Link href="/latest/" className="hover:text-txt">Everything launched that week</Link>
          )}
          {' · '}
          <Link href={`/month/${r.date.slice(0, 7)}/`} className="hover:text-txt">{monthName(r.date.slice(0, 7))}</Link>
          {' · '}
          <Link href={`/from/${SRC_SLUG[r.source] || 'other'}/`} className="hover:text-txt">More from {r.source}</Link>
          {' · '}
          <Link href={`/category/${r.category}/`} className="hover:text-txt">All {cname} launches</Link>
        </p>

        <SectionTitle note={`Other ${cname.toLowerCase()} launches in this directory, closest in traction first. Same category, not a claim that they do the same job.`}>
          Alternatives in {cname}
        </SectionTitle>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {rel.map((x) => (
            <Link key={x.slug} href={`/site/${x.slug}/`} className="rounded-xl border border-line bg-surf p-3 shadow-[0_1px_2px_rgba(20,20,20,0.04)] transition-colors hover:border-[#CFC9BC] hover:bg-surf2">
              <b className="block truncate text-[12.5px] text-txt">{x.name}</b>
              <span className="mt-1 block truncate text-[11px] text-dim">{metricLabel(x)} · {x.date}</span>
            </Link>
          ))}
        </div>

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
