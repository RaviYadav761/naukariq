import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';

type SeoPage = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  lede: string;
  sections: { h: string; p: string }[];
  faq: { q: string; a: string }[];
  filter:
    | { kind: 'category'; value: string }
    | { kind: 'terms'; values: string[] }
    | { kind: 'categories'; values: string[] }
    | { kind: 'categoryTerms'; categories: string[]; terms: string[] };
};

type Game = {
  slug: string;
  name: string;
  category: string;
  path: string;
  logo: string;
  tagline: string;
  searchTerms?: string[];
};

function readJson<T>(file: string): T {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', file), 'utf8')) as T;
}

const PAGES = readJson<SeoPage[]>('seo-pages.json');
const GAMES = (
  JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'games', 'games.json'), 'utf8')) as { games: Game[] }
).games;

const bySlug = new Map(PAGES.map((p) => [p.slug, p]));

function termsOf(g: Game): string {
  return (g.searchTerms || []).join(' ').toLowerCase();
}

function gamesFor(page: SeoPage): Game[] {
  const f = page.filter;
  if (f.kind === 'category') return GAMES.filter((g) => g.category === f.value);
  if (f.kind === 'terms') return GAMES.filter((g) => f.values.some((w) => termsOf(g).includes(w)));
  if (f.kind === 'categories') return GAMES.filter((g) => f.values.includes(g.category));
  return GAMES.filter((g) => f.categories.includes(g.category) && f.terms.some((w) => termsOf(g).includes(w)));
}

export const dynamicParams = false;

export function generateStaticParams() {
  return PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = bySlug.get(slug);
  if (!page) return {};
  return {
    title: `${page.title} | NaukriQ`,
    description: page.description.slice(0, 158),
    alternates: { canonical: `/free/${page.slug}/` },
    openGraph: { title: page.title, description: page.description.slice(0, 158), url: `/free/${page.slug}/` },
  };
}

export default async function FreeGamesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = bySlug.get(slug);
  if (!page) notFound();

  const games = gamesFor(page).slice(0, 15);
  const others = PAGES.filter((p) => p.slug !== page.slug).slice(0, 12);
  const url = `https://naukriq.me/free/${page.slug}/`;

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: page.faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
  const crumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'NaukriQ', item: 'https://naukriq.me/' },
      { '@type': 'ListItem', position: 2, name: 'Free games', item: 'https://naukriq.me/games/' },
      { '@type': 'ListItem', position: 3, name: page.h1, item: url },
    ],
  };
  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: page.h1,
    numberOfItems: games.length,
    itemListElement: games.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.name,
      url: `https://naukriq.me${g.path}`,
    })),
  };

  return (
    <Shell active="/games/">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />

      <Crumbs items={[['/', 'NaukriQ'], ['/games/', 'Games'], ['', page.h1]]} />
      <Eyebrow>Free to play, nothing to install</Eyebrow>
      <H1>{page.h1}</H1>
      <Lede>{page.lede}</Lede>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((g) => (
          <Link
            key={g.slug}
            href={g.path}
            className="lift group flex min-w-0 items-start gap-3 rounded-[12px] border border-line bg-surf2 p-3"
          >
            <img src={g.logo} alt="" width={44} height={44} loading="lazy" decoding="async" className="h-11 w-11 shrink-0 rounded-[10px] border border-line bg-surf p-1" />
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] font-semibold text-txt group-hover:text-accent">{g.name}</span>
              <span className="mt-0.5 block text-[11.5px] leading-snug text-dim">{g.tagline}</span>
              <span className="mt-1 inline-block rounded-full border border-line px-1.5 py-[1px] text-[9.5px] uppercase tracking-[0.08em] text-mut">
                {g.category}
              </span>
            </span>
          </Link>
        ))}
      </div>

      {page.sections.map((s) => (
        <section key={s.h} className="mt-10">
          <h2 className="disp text-[24px] leading-[1.1] sm:text-[28px]">{s.h}</h2>
          <p className="mt-2 max-w-[70ch] text-[14.5px] leading-[1.65] text-mut">{s.p}</p>
        </section>
      ))}

      <section className="mt-12 border-t border-line pt-6">
        <h2 className="disp text-[24px] leading-[1.1] sm:text-[28px]">Questions people ask</h2>
        <div className="mt-3 divide-y divide-line">
          {page.faq.map((f) => (
            <details key={f.q} className="group py-3">
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold text-txt">
                {f.q}
                <span aria-hidden className="text-mut transition-transform group-open:rotate-180">⌄</span>
              </summary>
              <p className="mt-1 max-w-[70ch] text-[13.5px] leading-relaxed text-mut">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-12 border-t border-line pt-6">
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-dim">More free game lists</h2>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          <li>
            <Link href="/games/" className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-3.5 text-[12px] text-mut hover:text-txt">
              All {GAMES.length} games
            </Link>
          </li>
          {others.map((p) => (
            <li key={p.slug}>
              <Link href={`/free/${p.slug}/`} className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-3.5 text-[12px] text-mut hover:text-txt">
                {p.h1}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}
