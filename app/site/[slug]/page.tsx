import fs from 'node:fs';
import path from 'node:path';
import Link from 'next/link';
import { SaveButton } from '@/components/Save';
import ShareRow from '@/components/ShareRow';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  CATNAME, DAY_SET, DOMAIN, INDEXABLE, NAME_COUNT, NEIGHBOURS, PRICING, ROWS, SRC_SLUG, TODAY, alternatives, metricLabel, monthName, pricingLabel,
  prettyDate, rankLine, shortDesc, tierOf, type Row,
  sourceLabel,
} from '@/lib/data';
import { BottomNav, Facts, Foot, Nav, SectionTitle, Tag } from '@/components/ui';
import AdSlot from '@/components/AdSlot';
import AffiliateSlot from '@/components/AffiliateSlot';
import { Mark40 } from '@/components/motion';

/**
 * Hand-written launch notes, one entry per slug, kept in data/launch-content.json.
 * Everything in them comes from the launch's own page or from the listing that
 * announced it; where the source says nothing, the note says "Not stated".
 */
type LaunchNote = {
  what: string;
  maker: string;
  does: string[];
  who: string;
  take: string;
  checked: string;
};
const NOTES: Record<string, LaunchNote> = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data/launch-content.json'), 'utf8'));
  } catch {
    return {};
  }
})();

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
  // The written note describes the launch in a complete sentence, so it makes a
  // better description than the announcing post's first line, which is often a
  // fragment. Fall back to the stored description when there is no note.
  const note = NOTES[r.slug];
  const d = (note?.what || r.desc || '').trim().replace(/^(Show HN|Launch HN):\s*/, '');
  let first = d ? d.split(/(?<=[.!?])\s+/)[0] : r.name;
  if (!/[.!?…]$/.test(first)) first = `${first}.`;
  const room = 158 - r.name.length - tail.length - 3;
  if (first.length > room) {
    // Cut at a word boundary and mark the cut with an ellipsis. A full stop here
    // would claim the sentence ended, which is how "you drag any part of an."
    // ended up in a search result.
    first = first.slice(0, Math.max(40, room)).split(' ').slice(0, -1).join(' ').replace(/[,;:·-]+$/, '');
    first = `${first}…`;
  }
  return {
    title: `${shown} — ${cname} launch | NaukriQ`,
    description: note ? `${first} ${tail}` : `${r.name}: ${first} ${tail}`,
    alternates: { canonical: `/site/${r.slug}/` },
    robots: INDEXABLE.has(r.slug) ? undefined : { index: false, follow: true },
    openGraph: { title: shown, description: shortDesc(r), url: `${DOMAIN}/site/${r.slug}/` },
  };
}

export default async function LaunchPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = get(slug);
  if (!r) notFound();
  const cname = CATNAME[r.category] || 'Other';
  const rel = alternatives(r, 6).filter((x) => x.slug !== r.slug);
  const relatedLinks = (r.related || []).filter(
    (x, i, arr) => x.slug !== r.slug && arr.findIndex((y) => y.slug === x.slug) === i,
  );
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
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: `${r.name} - ${cname} launch`,
    description: shortDesc(r),
    url: `${DOMAIN}/site/${r.slug}/`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${DOMAIN}/site/${r.slug}/` },
    image: [`${DOMAIN}/og-image.png`],
    datePublished: r.date,
    dateModified: TODAY,
    articleSection: `${cname} launches`,
    author: { '@type': 'Organization', name: 'NaukriQ', url: `${DOMAIN}/about/` },
    publisher: {
      '@type': 'Organization',
      name: 'NaukriQ',
      url: `${DOMAIN}/`,
      logo: { '@type': 'ImageObject', url: `${DOMAIN}/icon-512.png` },
    },
    about: { '@type': 'SoftwareApplication', name: r.name, url: r.url, applicationCategory: cname },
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs) }} />
      <Nav />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16">
        <p className="mb-3.5 text-[11.5px] text-dim">
          <Link href="/" className="text-mut hover:text-txt">NaukriQ</Link>
          {' / '}
          <Link href={`/category/${r.category}/`} className="text-mut hover:text-txt">{cname}</Link>
          {' / '}
          {r.name}
        </p>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.32fr_0.68fr] lg:items-start">
          <div>
            <div className="flex items-start gap-4">
              <Mark40 domain={r.domain} name={r.name} size={56} />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-accent">
                  {cname} launch · {prettyDate(r.date)}
                </p>
                <h1 className="disp mt-1 text-[clamp(28px,4.6vw,44px)] tracking-[-0.04em]">{r.name}</h1>
                <p className="mt-1 truncate text-[12.5px] text-dim">{r.domain}</p>
              </div>
            </div>

            <p className="mt-4 max-w-[62ch] text-[14.5px] leading-[1.65] text-mut">{shortDesc(r, 2000)}</p>

            <div className="mt-4">
              <Tag><b className="font-semibold text-txt">Tier {tierOf(r)}</b> by launch traction</Tag>
              <Tag>
                {metricLabel(r).toLowerCase().includes(sourceLabel(r.source).toLowerCase()) ? (
                  metricLabel(r)
                ) : (
                  <>
                    <b className="font-semibold text-txt">{sourceLabel(r.source)}</b> {metricLabel(r)}
                  </>
                )}
              </Tag>

            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={r.url}
                rel="nofollow noopener"
                target="_blank"
                className="btn btn-primary"
              >
                Visit {r.domain}
                <span aria-hidden>↗</span>
              </a>
              <a href={r.source_url} rel="nofollow noopener" target="_blank" className="btn">
                Read the {sourceLabel(r.source)} thread
                <span aria-hidden>↗</span>
              </a>
              <Link href={`/category/${r.category}/`} className="link-u self-center text-[12.5px] text-mut hover:text-txt">
                All {cname} launches
              </Link>
              <Link href="/rankings/" className="link-u self-center text-[12.5px] text-mut hover:text-txt">
                See the ranking
              </Link>
              <SaveButton slug={r.slug} name={r.name} size="md" />
              <ShareRow title={`${r.name} on NaukriQ`} />
            </div>

            {r.hasShot ? (
              <figure className="mt-5">
                <img
                  src={`/shots-w/${r.slug}.webp`}
                  srcSet={`/shots-w/${r.slug}-400.webp 400w, /shots-w/${r.slug}-600.webp 600w, /shots-w/${r.slug}.webp 760w`}
                  sizes="(max-width: 1024px) 92vw, 900px"
                  alt={`${r.name} homepage, top of the page`}
                  width={960}
                  height={540}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/9] w-full rounded-[12px] border border-line object-cover object-top"
                />
                <figcaption className="mt-1.5 text-[11.5px] text-dim">
                  The launch&rsquo;s own homepage, captured when this page was checked.
                </figcaption>
              </figure>
            ) : null}
          </div>

          <aside className="surface p-5">
            <div className="flex items-end justify-between">
              <div>
                <p
                className="text-[10px] font-semibold uppercase tracking-[0.15em] text-dim"
                title={`Place among ${ROWS.length} launches, ordered by the score the announcing platform published. Not a traffic rank.`}
              >
                Traction rank
              </p>
                <p className="disp mt-1 text-[40px] leading-none tabular-nums">#{r.trank}</p>
              </div>
              <p className="pb-1 whitespace-nowrap text-right text-[11px] text-dim">of {ROWS.length} launches</p>
            </div>
            <p className="mt-2 text-[10.5px] leading-snug text-dim">
              By launch traction, not traffic. Tier S is the top 3% by score, A to 10%, B to 25%, C to 50%, D the rest.
              See the <Link href="/rankings/" className="underline decoration-line underline-offset-2 hover:text-txt">method</Link>.
            </p>
            <span className="bar mt-2 block">
              <i style={{ width: `${Math.max(4, Math.round(100 - ((r.trank - 1) / Math.max(1, ROWS.length)) * 100))}%` }} />
            </span>
            <dl className="mt-4 space-y-2.5 border-t border-line pt-4">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[11px] uppercase tracking-[0.08em] text-dim">Platform score</dt>
                <dd className="text-right text-[12px] font-medium text-txt">{metricLabel(r)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[11px] uppercase tracking-[0.08em] text-dim">Reported by</dt>
                <dd className="text-right text-[12px] text-mut">{sourceLabel(r.source)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[11px] uppercase tracking-[0.08em] text-dim">Tranco rank</dt>
                <dd className="text-right text-[12px] text-mut">
                  {r.traffic && !r.hosted_on ? `#${r.traffic.toLocaleString('en-US')}` : r.hosted_on ? 'none of its own' : 'not listed'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[11px] uppercase tracking-[0.08em] text-dim">Launched</dt>
                <dd className="text-right text-[12px] text-mut">{prettyDate(r.date)}</dd>
              </div>
            </dl>
            <p className="mt-3 border-t border-line pt-3 text-[10.5px] leading-snug text-dim">
              Tranco is a domain popularity list built from the top million sites, so a lower number means a more
              visited domain. It is a rank, not a visit count.
            </p>
          </aside>
        </div>

        {/* The rank card above already shows score, source, Tranco rank and date, so this
            grid carries only what is not repeated there. */}
        <Facts
          items={[
            ['Category', <Link key="c" href={`/category/${r.category}/`} className="text-txt underline decoration-line underline-offset-2 hover:text-accent">{cname} launches</Link>],
            ['Pricing', PRICING[r.pricing] || (pricingLabel(r) === 'Pricing not stated' ? 'Not stated' : pricingLabel(r))],
            ['Announced on', <a key="s" href={r.source_url} rel="nofollow noopener" target="_blank" className="hover:text-accent">{sourceLabel(r.source)} ↗</a>],
            ['Website', <a key="w" href={r.url} rel="nofollow noopener" target="_blank" className="hover:text-accent">{r.domain} ↗</a>],
          ]}
        />

        {NOTES[r.slug] ? (
          <section className="mt-6 border-t border-line pt-5">
            <p className="eyebrow">What this is</p>
            <p className="mt-2 max-w-[78ch] text-[13.5px] leading-relaxed text-txt">{NOTES[r.slug].what}</p>

            <p className="eyebrow mt-4">Who made it</p>
            <p className="mt-2 max-w-[78ch] text-[13px] leading-relaxed text-mut">{NOTES[r.slug].maker}</p>

            <p className="eyebrow mt-4">What it does</p>
            <ul className="mt-2 max-w-[78ch] space-y-1.5">
              {NOTES[r.slug].does.map((d) => (
                <li key={d} className="flex gap-2 text-[13px] leading-relaxed text-mut">
                  <span aria-hidden className="mt-[7px] block h-1 w-1 shrink-0 rounded-full bg-line2" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>

            <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-accent">Who it is for</p>
            <p className="mt-2 max-w-[78ch] text-[13px] leading-relaxed text-mut">{NOTES[r.slug].who}</p>

            <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-accent">Our read</p>
            <p className="mt-2 max-w-[78ch] text-[13px] leading-relaxed text-mut">{NOTES[r.slug].take}</p>

            <p className="mt-4 text-[11px] text-dim">Sources checked on {prettyDate(NOTES[r.slug].checked)}.</p>
          </section>
        ) : null}

        {r.body && !NOTES[r.slug] ? (
          <div className="mt-5 space-y-2.5">
            {r.body.split(/\n{2,}/).map((para, i) => (
              <p key={i} className="text-[13.5px] leading-relaxed text-mut">{para}</p>
            ))}
          </div>
        ) : null}

        {relatedLinks.length ? (
          <div className="mt-5 rounded-[20px] border border-line bg-surf p-4">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-accent">Related launches</p>
            <ul className="mt-2 space-y-1.5">
              {relatedLinks.map((x) => (
                <li key={x.slug}>
                  <Link
                    href={`/site/${x.slug}/`}
                    className="text-[13px] text-txt underline decoration-line underline-offset-2 hover:text-accent"
                  >
                    {x.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-6 rounded-[18px] border border-line bg-surf p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-accent">How this rank works</p>
          <p className="mt-2 max-w-[78ch] text-[13px] leading-relaxed text-mut">
            #{r.trank} is this launch&apos;s place among {ROWS.length}, sorted by a 0-100 score built from the number{' '}
            {sourceLabel(r.source)} published. Two figures sit side by side on this page and they are not the same thing:
            the platform&apos;s own count, and our score, which puts Hacker News points, GitHub stars and the rest on one
            scale so they can be compared. The Tranco figure, where there is one, is a domain popularity rank over about
            30 days of public browsing data. It is a rank, not a visit count, and a launch living on someone else&apos;s
            platform does not get one.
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
          <Link href={`/from/${SRC_SLUG[r.source] || 'other'}/`} className="hover:text-txt">More from {sourceLabel(r.source)}</Link>
          {' · '}
          <Link href={`/category/${r.category}/`} className="hover:text-txt">All {cname} launches</Link>
        </p>

        {NEIGHBOURS[r.slug] && (NEIGHBOURS[r.slug].prev || NEIGHBOURS[r.slug].next) ? (
          <nav
            aria-label="Neighbouring launches"
            className={`mt-5 grid gap-2 ${NEIGHBOURS[r.slug].prev && NEIGHBOURS[r.slug].next ? 'sm:grid-cols-2' : ''}`}
          >
            {NEIGHBOURS[r.slug].prev ? (
              <Link
                href={`/site/${NEIGHBOURS[r.slug].prev!.slug}/`}
                className="rounded-2xl border border-line bg-surf px-3.5 py-2.5 text-[12.5px] hover:border-ink"
              >
                <span className="block text-[10px] uppercase tracking-[0.12em] text-dim">One rank higher</span>
                <span className="mt-0.5 block truncate font-semibold text-txt">{NEIGHBOURS[r.slug].prev!.name}</span>
              </Link>
            ) : null}
            {NEIGHBOURS[r.slug].next ? (
              <Link
                href={`/site/${NEIGHBOURS[r.slug].next!.slug}/`}
                className="rounded-2xl border border-line bg-surf px-3.5 py-2.5 text-[12.5px] hover:border-ink sm:text-right"
              >
                <span className="block text-[10px] uppercase tracking-[0.12em] text-dim">One rank lower</span>
                <span className="mt-0.5 block truncate font-semibold text-txt">{NEIGHBOURS[r.slug].next!.name}</span>
              </Link>
            ) : null}
          </nav>
        ) : null}

        <div className="mt-5 rounded-[20px] border border-line bg-surf p-4">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-accent">More in this directory</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Link href={`/category/${r.category}/`} className="rounded-full border border-line bg-surf2 px-3 py-1.5 text-[11.5px] text-mut hover:text-txt">
              All {cname} launches
            </Link>
            <Link
              href={DAY_SET.has(r.date) ? `/day/${r.date}/` : '/latest/'}
              className="rounded-full border border-line bg-surf2 px-3 py-1.5 text-[11.5px] text-mut hover:text-txt"
            >
              Launched on {prettyDate(r.date)}
            </Link>
            <Link href={`/month/${r.date.slice(0, 7)}/`} className="rounded-full border border-line bg-surf2 px-3 py-1.5 text-[11.5px] text-mut hover:text-txt">
              {monthName(r.date.slice(0, 7))}
            </Link>
            <Link href={`/from/${SRC_SLUG[r.source] || 'other'}/`} className="rounded-full border border-line bg-surf2 px-3 py-1.5 text-[11.5px] text-mut hover:text-txt">
              More from {sourceLabel(r.source)}
            </Link>
            <Link href="/latest/" className="rounded-full border border-line bg-surf2 px-3 py-1.5 text-[11.5px] text-mut hover:text-txt">
              Newest launches
            </Link>
          </div>
        </div>

        <AffiliateSlot pageKey={`site/${r.slug}`} />
        <AdSlot slot="detailMid" minHeight={250} />
        <SectionTitle note={`Other ${cname.toLowerCase()} launches in this directory, closest in traction first. Same category, not a claim that they do the same job.`}>
          <Link href={`/category/${r.category}/`} className="hover:underline">Related launches in {cname}</Link>
        </SectionTitle>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {rel.map((x) => (
            <Link key={x.slug} href={`/site/${x.slug}/`} className="rounded-[16px] border border-line bg-surf p-3 shadow-[0_1px_2px_rgba(18,20,15,0.04)] transition-colors hover:border-[#CFC9BC] hover:bg-surf2">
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
