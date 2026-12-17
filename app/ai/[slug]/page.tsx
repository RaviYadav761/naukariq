import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AI_TOOLS, aiTool } from '@/lib/ai-tools';
import { PlanTable, PriceChart, UsageChart } from '@/components/AiCharts';
import { ORDER } from '@/lib/data';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle, Tag } from '@/components/ui';

export function generateStaticParams() {
  // Guides with their own route file (custom: true) are not generated here.
  return AI_TOOLS.filter((t) => !t.custom).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = aiTool(slug);
  if (!t) return { title: 'Not found | NaukriQ' };
  return {
    title: `How to use ${t.name}: free tier, steps and limits | NaukriQ`,
    description: `${t.tagline} What ${t.name} is, what the free tier gives you, and how to use it in five steps. Checked ${t.checked}.`,
    alternates: { canonical: `/ai/${t.slug}/` },
  };
}

export default async function AiToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = aiTool(slug);
  if (!t) notFound();

  const related = ORDER.filter((r) => r.category === 'ai').slice(0, 6);

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: `How to use ${t.name}`,
    about: t.name,
    dateModified: t.checked,
    publisher: { '@type': 'Organization', name: 'NaukriQ', url: 'https://naukriq.me/' },
    mainEntityOfPage: `https://naukriq.me/ai/${t.slug}/`,
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: t.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
  const appLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: t.name,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: `https://naukriq.me/ai/${t.slug}/`,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appLd) }} />
      <Nav active="/ai" />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16">
        <Crumbs items={[['/', 'NaukriQ'], ['/ai/', 'AI tools'], ['', t.name]]} />
        <Eyebrow>AI tool guide</Eyebrow>
        <H1>How to use {t.name}.</H1>
        <Lede>{t.tagline}</Lede>
        <p className="mt-2 text-[11.5px] text-dim">
          Checked {t.checked} against{' '}
          <a href={t.official} rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">
            {t.name}&apos;s own site
          </a>
          . Plans and limits change; the vendor page is the authority, not this page.
        </p>

        <SectionTitle>What it is</SectionTitle>
        <p className="text-[13.5px] leading-relaxed text-mut">{t.what}</p>
        {t.deep?.length ? (
          <div className="mt-3 space-y-3">
            {t.deep.map((p) => (
              <p key={p.slice(0, 40)} className="text-[13.5px] leading-relaxed text-mut">{p}</p>
            ))}
          </div>
        ) : null}

        {t.fits?.length ? (
          <>
            <SectionTitle>Who it fits, and who it does not</SectionTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              {t.fits.map(([heading, items]) => (
                <div key={heading} className="rounded-2xl border border-line bg-surf p-4">
                  <p className="text-[12.5px] font-semibold text-txt">{heading}</p>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4">
                    {items.map((item) => (
                      <li key={item} className="text-[13px] leading-relaxed text-mut">{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        ) : null}

        <SectionTitle>Free, and what you pay for</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-surf p-4">
            <p className="text-[12.5px] font-semibold text-txt">Free tier</p>
            <p className="mt-1 text-[13px] leading-relaxed text-mut">{t.free}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surf p-4">
            <p className="text-[12.5px] font-semibold text-txt">Paid plans</p>
            <p className="mt-1 text-[13px] leading-relaxed text-mut">{t.paid}</p>
          </div>
        </div>
        <div className="mt-3">
          <PlanTable plans={t.plans} />
          {t.freeRows?.length ? (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
              <table className="w-full border-collapse text-left text-[12.5px]">
                <thead>
                  <tr className="bg-surf text-[11px] uppercase tracking-[0.06em] text-dim">
                    <th className="px-3 py-2 font-semibold">What</th>
                    <th className="px-3 py-2 font-semibold">Free plan</th>
                  </tr>
                </thead>
                <tbody>
                  {t.freeRows.map(([what, val]) => (
                    <tr key={what} className="border-t border-line">
                      <td className="px-3 py-2 text-mut">{what}</td>
                      <td className="px-3 py-2 text-mut">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <p className="mt-2 text-[11px] text-dim">
            Source:{' '}
            <a href={t.plansSource} rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">
              {t.name}&apos;s own plan page
            </a>
            , checked {t.checked}. &quot;Not listed here&quot; means the vendor does not publish a fixed number we could verify,
            so we do not print one.
          </p>
        </div>

        {t.alts?.length ? (
          <>
            <SectionTitle>Alternatives</SectionTitle>
            <ul className="list-disc space-y-1.5 pl-4">
              {t.alts.map(([name, note, href]) => (
                <li key={name} className="text-[13px] leading-relaxed text-mut">
                  <span className="font-semibold text-txt">{name}</span>: {note}
                  {href ? (
                    <>
                      {' '}
                      <Link href={href} className="underline decoration-line underline-offset-2 hover:text-txt">guide</Link>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
            {t.compare?.length ? (
              <div className="mt-3 overflow-x-auto rounded-2xl border border-line">
                <table className="w-full border-collapse text-left text-[12.5px]">
                  <thead>
                    <tr className="bg-surf text-[11px] uppercase tracking-[0.06em] text-dim">
                      {t.compare[0].map((h) => (
                        <th key={h} className="px-3 py-2 font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {t.compare.slice(1).map((row) => (
                      <tr key={row.join('|')} className="border-t border-line">
                        {row.map((cell) => (
                          <td key={cell} className="px-3 py-2 align-top text-mut">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </>
        ) : null}

        {t.charts === false ? null : (
          <>
            <SectionTitle>Price per million tokens, against the other big models</SectionTitle>
            <PriceChart vendor={t.vendor} />

            <SectionTitle>Which models are actually being used</SectionTitle>
            <UsageChart vendor={t.vendor} />
          </>
        )}

        <SectionTitle>How to use it, step by step</SectionTitle>
        <ol className="space-y-2.5">
          {t.steps.map(([title, body], i) => (
            <li key={title} className="flex gap-3 rounded-2xl border border-line bg-surf p-4">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-[11.5px] font-semibold text-onink">
                {i + 1}
              </span>
              <div>
                <p className="text-[13.5px] font-semibold text-txt">{title}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-mut">{body}</p>
              </div>
            </li>
          ))}
        </ol>

        <SectionTitle>Questions</SectionTitle>
        <div className="space-y-2.5">
          {t.faqs.map(([q, a]) => (
            <div key={q} className="rounded-2xl border border-line bg-surf p-4">
              <p className="text-[13.5px] font-semibold text-txt">{q}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-mut">{a}</p>
            </div>
          ))}
        </div>

        {related.length ? (
          <>
            <SectionTitle>New AI launches tracked here</SectionTitle>
            <div className="flex flex-wrap gap-1.5">
              {related.map((r) => (
                <Link key={r.slug} href={`/site/${r.slug}/`} className="rounded-full border border-line bg-surf px-3 py-1.5 text-[11.5px] text-mut hover:text-txt">
                  {r.name}
                </Link>
              ))}
            </div>
            <p className="mt-3 text-[11.5px] text-dim">
              <Link href="/category/ai/" className="hover:text-txt">All AI launches</Link>
              {' · '}
              <Link href="/ai/" className="hover:text-txt">Other AI guides</Link>
              {' · '}
              {t.docs ? (
                <a href={t.docs} rel="nofollow noopener" target="_blank" className="hover:text-txt">Official help centre</a>
              ) : null}
            </p>
          </>
        ) : null}

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
