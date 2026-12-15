import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ARTICLES, articleBySlug } from '@/lib/articles';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle } from '@/components/ui';

export const dynamicParams = false;

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = articleBySlug(slug);
  if (!a) return {};
  return {
    title: `${a.title} | NaukriQ`,
    description: a.dek.slice(0, 158),
    alternates: { canonical: `/ai-news/${a.slug}/` },
    openGraph: { type: 'article', title: a.title, description: a.dek },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = articleBySlug(slug);
  if (!a) notFound();

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.title,
    description: a.dek,
    datePublished: a.date,
    dateModified: a.checked,
    author: { '@type': 'Organization', name: 'NaukriQ' },
    publisher: { '@type': 'Organization', name: 'NaukriQ', url: 'https://naukriq.me/' },
    mainEntityOfPage: `https://naukriq.me/ai-news/${a.slug}/`,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Nav active="/ai-news" />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16">
        <Crumbs items={[['/', 'NaukriQ'], ['/ai-news/', 'AI news'], ['', a.tool.name]]} />
        <Eyebrow>AI news · {a.date}</Eyebrow>
        <H1>{a.title}</H1>
        <Lede>{a.dek}</Lede>
        <p className="mt-2 text-[11.5px] text-dim">
          Facts checked {a.checked} against{' '}
          <a href={a.tool.url} rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">
            {a.tool.name}&apos;s own site
          </a>
          . Screenshots are of that public site, taken the same day.
        </p>

        {a.intro.map((p) => (
          <p key={p} className="mt-3 text-[13.5px] leading-relaxed text-mut">{p}</p>
        ))}

        <SectionTitle>What it is</SectionTitle>
        <ul className="space-y-1.5">
          {a.what.map((w) => (
            <li key={w} className="flex gap-2 text-[13.5px] leading-relaxed text-mut">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink" />
              <span>{w}</span>
            </li>
          ))}
        </ul>

        <SectionTitle>How to use it</SectionTitle>
        <ol className="space-y-3">
          {a.steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-line bg-surf p-4">
              <div className="flex gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[11.5px] font-semibold text-onink">
                  {i + 1}
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold text-txt">{s.title}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-mut">{s.body}</p>
                </div>
              </div>
              {s.image ? (
                <figure className="mt-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.image.src} alt={s.image.alt} loading="lazy" className="w-full rounded-xl border border-line" />
                  <figcaption className="mt-1.5 text-[11px] leading-relaxed text-dim">{s.image.caption}</figcaption>
                </figure>
              ) : null}
            </li>
          ))}
        </ol>

        <SectionTitle>What it costs</SectionTitle>
        <p className="text-[13.5px] leading-relaxed text-mut">{a.cost}</p>

        <SectionTitle>What to keep in mind</SectionTitle>
        <ul className="space-y-1.5">
          {a.caveats.map((c) => (
            <li key={c} className="flex gap-2 text-[13px] leading-relaxed text-mut">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink" />
              <span>{c}</span>
            </li>
          ))}
        </ul>

        <SectionTitle>Sources</SectionTitle>
        <ul className="space-y-1">
          {a.sources.map((s) => (
            <li key={s.url} className="text-[12.5px]">
              {s.url.startsWith('http') ? (
                <a href={s.url} rel="nofollow noopener" target="_blank" className="text-mut underline decoration-line underline-offset-2 hover:text-txt">
                  {s.label}
                </a>
              ) : (
                <Link href={s.url} className="text-mut underline decoration-line underline-offset-2 hover:text-txt">
                  {s.label}
                </Link>
              )}
            </li>
          ))}
        </ul>

        {a.related?.length ? (
          <>
            <SectionTitle>Next</SectionTitle>
            <div className="flex flex-wrap gap-1.5">
              {a.related.map((r) => (
                <Link key={r.href} href={r.href} className="rounded-full border border-line bg-surf px-3 py-1.5 text-[11.5px] text-mut hover:text-txt">
                  {r.label}
                </Link>
              ))}
            </div>
          </>
        ) : null}

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
