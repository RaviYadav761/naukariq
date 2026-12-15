import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  API_BY_CAT, API_CATS, API_CATNAME, API_GUIDE, API_ROWS, API_SIGNUP, APIS, prettyDate,
} from '@/lib/data';
import {
  ApiCatNav, ApiLaunchBlock, ApiRow, Btn, Crumbs, Eyebrow, Facts, H1, Lede, Note, RelCard, SectionTitle, Shell, Tagline,
} from '@/components/ui';
import AffiliateSlot from '@/components/AffiliateSlot';
import { JsonLd, listLd } from '@/components/JsonLd';

export const dynamicParams = false;

export function generateStaticParams() {
  const cats = API_CATS.filter(([c]) => API_BY_CAT[c]).map(([c]) => ({ slug: c }));
  const apis = API_ROWS.map((a) => ({ slug: a.slug }));
  return [...cats, ...apis];
}

function resolve(slug: string) {
  if (API_BY_CAT[slug]) return { kind: 'cat' as const, cat: slug };
  const api = API_ROWS.find((a) => a.slug === slug);
  if (api) return { kind: 'api' as const, api };
  return null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const hit = resolve(slug);
  if (!hit) return {};
  if (hit.kind === 'cat') {
    const n = API_CATNAME[hit.cat];
    const rows = API_BY_CAT[hit.cat];
    return {
      title: `Free ${n} APIs (${rows.length}) | NaukriQ`,
      description: `${rows.length} ${n.toLowerCase()} APIs with a free tier, with the free tier each one documents, whether signup is needed, and a checked docs link.`,
      alternates: { canonical: `/apis/${hit.cat}/` },
    };
  }
  const a = hit.api;
  const c = API_CATNAME[a.category] || 'web';
  return {
    title: `${a.name}: free tier, docs and what it does | NaukriQ`,
    description: `${a.name} is a ${c} API. ${a.what} Free tier: ${a.free}`,
    alternates: { canonical: `/apis/${a.slug}/` },
  };
}

export default async function ApiRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const hit = resolve(slug);
  if (!hit) notFound();

  if (hit.kind === 'cat') {
    const c = hit.cat;
    const n = API_CATNAME[c];
    const rows = API_BY_CAT[c];
    return (
      <Shell active="/apis/">
        <JsonLd
          data={listLd({
            name: `Free ${n} APIs`,
            description: `${rows.length} ${n.toLowerCase()} APIs with a free tier, with the free tier each one documents and whether signup is needed.`,
            url: `https://naukriq.me/apis/${c}/`,
            items: rows.map((a) => ({ name: a.name, url: `https://naukriq.me/apis/${a.slug}/` })),
          })}
        />
        <Crumbs items={[['/', 'NaukriQ'], ['/apis/', 'Free APIs'], ['', n]]} />
        <Eyebrow>Free APIs · {n}</Eyebrow>
        <H1>Free {n} APIs</H1>
        <Lede>
          {rows.length} {n.toLowerCase()} APIs with a free tier. Each card gives the free tier the provider documents,
          whether you need to sign up, and the docs link.
        </Lede>
        <ApiCatNav active={c} />
        <Note><b className="font-semibold text-txt">How to choose:</b> {API_GUIDE[c] || ''}</Note>
        <div className="mt-2">{rows.map((a) => <ApiRow key={a.slug} a={a} />)}</div>
        <ApiLaunchBlock apiCat={c} />
        <Tagline>
          <Link href="/apis/" className="hover:text-txt">All {API_ROWS.length} APIs</Link>
          {' · '}
          <Link href="/apis/free-no-signup/" className="hover:text-txt">No signup</Link>
          {' · '}
          <Link href="/tiers/" className="hover:text-txt">Launch tiers</Link>
        </Tagline>
      </Shell>
    );
  }

  const a = hit.api;
  const c = a.category;
  const n = API_CATNAME[c] || 'Other';
  const siblings = (API_BY_CAT[c] || []).filter((x) => x.slug !== a.slug).slice(0, 6);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'WebAPI',
    name: a.name,
    description: a.what,
    documentation: a.docs,
    applicationCategory: n,
    isAccessibleForFree: true,
    isPartOf: { '@type': 'WebSite', name: 'NaukriQ', url: 'https://naukriq.me/' },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Shell active="/apis/">
        <Crumbs items={[['/', 'NaukriQ'], ['/apis/', 'Free APIs'], [`/apis/${c}/`, n], ['', a.name]]} />
        <Eyebrow>Free API · {n}</Eyebrow>
        <H1>{a.name}</H1>
        <Lede>{a.what}</Lede>
        <Facts
          items={[
            ['Free tier', a.free],
            ['Signup', a.signup ? 'Needs an account or API key' : 'No account needed'],
            ['Category', <Link key="c" href={`/apis/${c}/`} className="text-txt underline decoration-line underline-offset-2 hover:text-accent">{n} APIs</Link>],
            ['Docs', <a key="d" href={a.docs} rel="nofollow noopener" target="_blank" className="hover:text-accent">{a.docs.split('//').pop()?.slice(0, 46)} ↗</a>],
          ]}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn href={a.docs} primary external>Open the docs ↗</Btn>
          <Btn href={`/apis/${c}/`}>All {n} APIs</Btn>
        </div>
        <AffiliateSlot pageKey={`apis/${a.slug}`} />
        <Note>
          Free tiers change without notice. This page records what the provider documented when the link was checked; read
          the provider&apos;s pricing page before you build on a limit.
        </Note>
        <SectionTitle>More {n} APIs</SectionTitle>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {siblings.map((x) => (
            <RelCard key={x.slug} href={`/apis/${x.slug}/`} title={x.name} sub={x.what.slice(0, 70)} />
          ))}
        </div>
        <ApiLaunchBlock apiCat={c} />
        <Tagline>
          Docs links across this directory were checked on {prettyDate(APIS.updated)}. {API_SIGNUP} of {API_ROWS.length} entries
          need a signup.
        </Tagline>
      </Shell>
    </>
  );
}
