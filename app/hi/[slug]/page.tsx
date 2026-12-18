import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';

type Hi = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  lede: string;
  sections: { h: string; p: string }[];
  gamesCount: number;
  filter?: { kind: 'category'; value: string } | { kind: 'tags'; values: string[] };
  faq: { q: string; a: string }[];
};
type Game = { slug: string; name: string; category: string; path: string; logo: string; tagline: string; tags?: string[] };

const HI = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'hi-pages.json'), 'utf8')) as Record<string, Hi>;
const PAGES = Object.values(HI).filter((p) => 'slug' in p && p.slug);
const bySlug = new Map(PAGES.map((p) => [p.slug, p]));
const GAMES = (
  JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'games', 'games.json'), 'utf8')) as { games: Game[] }
).games;

// The English page each Hindi page is the alternate of, for the hreflang pair.
const EN: Record<string, string> = {
  'free-games': '/games/',
  'puzzle-games': '/free/puzzle-games/',
};

export const dynamicParams = false;
export function generateStaticParams() {
  return PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = bySlug.get(slug);
  if (!page) return {};
  const en = EN[page.slug] || '/games/';
  return {
    title: page.title,
    description: page.description.slice(0, 158),
    alternates: {
      canonical: `/hi/${page.slug}/`,
      languages: { hi: `/hi/${page.slug}/`, en, 'x-default': en },
    },
  };
}

export default async function HindiPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = bySlug.get(slug);
  if (!page) notFound();

  const picked = page.filter
    ? GAMES.filter((g) =>
        page.filter!.kind === 'category' ? g.category === page.filter!.value : (g.tags || []).some((t) => (page.filter as { values: string[] }).values.includes(t)),
      )
    : GAMES;
  const games = picked.slice(0, page.gamesCount);
  const en = EN[page.slug] || '/games/';

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'hi',
    mainEntity: page.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };

  return (
    <Shell active="/games/">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <Crumbs items={[['/', 'NaukriQ'], ['/hi/', 'हिन्दी'], ['', page.h1]]} />
      <Eyebrow>फ्री, बिना डाउनलोड</Eyebrow>
      <H1>{page.h1}</H1>
      <Lede>{page.lede}</Lede>

      <h2 className="mt-10 text-[13px] font-semibold uppercase tracking-[0.14em] text-dim">{games.length} गेम्स</h2>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {games.map((g) => (
          <Link key={g.slug} href={g.path} className="lift group flex min-w-0 items-start gap-3 rounded-[12px] border border-line bg-surf2 p-3">
            <img src={g.logo} alt="" width={44} height={44} loading="lazy" decoding="async" className="h-11 w-11 shrink-0 rounded-[10px] border border-line bg-surf p-1" />
            <span className="min-w-0">
              <span className="block truncate text-[13.5px] font-semibold text-txt group-hover:text-accent">{g.name}</span>
              <span className="mt-0.5 block text-[11.5px] leading-snug text-dim">{g.tagline}</span>
              <span className="mt-1 inline-block rounded-full border border-line px-1.5 py-[1px] text-[9.5px] uppercase tracking-[0.08em] text-mut">{g.category}</span>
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
        <h2 className="disp text-[24px] leading-[1.1] sm:text-[28px]">आम सवाल</h2>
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
        <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-dim">और पेज</h2>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          <li>
            <Link href="/hi/" className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-3.5 text-[12px] text-mut hover:text-txt">
              हिन्दी होम
            </Link>
          </li>
          {PAGES.filter((p) => p.slug !== page.slug).map((p) => (
            <li key={p.slug}>
              <Link href={`/hi/${p.slug}/`} className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-3.5 text-[12px] text-mut hover:text-txt">
                {p.h1}
              </Link>
            </li>
          ))}
          <li>
            <Link href={en} className="inline-flex min-h-[44px] items-center rounded-full border border-line bg-surf2 px-3.5 text-[12px] text-mut hover:text-txt">
              English version
            </Link>
          </li>
        </ul>
      </section>
    </Shell>
  );
}
