import Link from 'next/link';
import type { Metadata } from 'next';
import { aiTool } from '@/lib/ai-tools';
import { PlanTable } from '@/components/AiCharts';
import { ORDER } from '@/lib/data';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle } from '@/components/ui';

const t = aiTool('perplexity')!;

export const metadata: Metadata = {
  title: 'How to use Perplexity: free plan, Pro and Max prices | NaukriQ',
  description:
    'What Perplexity is, what the free plan gives you, what Pro and Max add, and how to use it in four steps. Prices checked 13 December 2026 against Perplexity\'s own pricing page.',
  alternates: { canonical: '/ai/perplexity/', types: { 'application/rss+xml': '/feed.xml' } },
};

// Prices as the vendor page prints them: annual billing only. Monthly billing is
// offered on that page but the amount is not printed, so no monthly figure and no
// rupee figure appear here.
const PRINTED: [string, number][] = [
  ['Max, billed annually', 167],
  ['Pro, billed annually', 17],
];

const MODELS: [string, string][] = [
  ['GPT-6.2 Sol', "OpenAI's versatile model"],
  ['Gemini 4 Neon', "Google's latest model"],
  ['Gemini 4 Hydrogen', 'Gemini 4 Hydrogen from Google'],
  ['Claude Sonnet 5.5', "Anthropic's fast model"],
  ['Kimi K3', 'Moonshot AI\'s latest model. Hosted in the US.'],
  ['GLM 5.3', 'Z.ai\'s most advanced model. Hosted in the US.'],
];

export default function PerplexityGuide() {
  const related = ORDER.filter((r) => r.category === 'ai').slice(0, 6);
  const max = Math.max(...PRINTED.map(([, v]) => v));

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'How to use Perplexity',
    about: 'Perplexity',
    dateModified: t.checked,
    publisher: { '@type': 'Organization', name: 'NaukriQ', url: 'https://naukriq.me/' },
    mainEntityOfPage: 'https://naukriq.me/ai/perplexity/',
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: t.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <Nav active="/ai" />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16">
        <Crumbs items={[['/', 'NaukriQ'], ['/ai/', 'AI tools'], ['', 'Perplexity']]} />
        <Eyebrow>AI tool guide</Eyebrow>
        <H1>How to use Perplexity.</H1>
        <Lede>{t.tagline}</Lede>
        <p className="mt-2 text-[11.5px] text-dim">
          Checked {t.checked} against{' '}
          <a href={t.plansSource} rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">
            Perplexity&apos;s own pricing page
          </a>
          . Plans and prices change; the vendor page is the authority, not this page.
        </p>

        <SectionTitle>What it is</SectionTitle>
        <p className="text-[13.5px] leading-relaxed text-mut">{t.what}</p>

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
          <p className="mt-2 text-[11px] text-dim">
            Source:{' '}
            <a href={t.plansSource} rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">
              perplexity.ai/pro
            </a>
            , checked {t.checked}. Prices are the US dollar figures the page prints for annual billing; the page also
            offers monthly billing but does not print that amount, so this page does not quote one.
          </p>
        </div>

        <SectionTitle>Monthly price, as printed</SectionTitle>
        <div className="space-y-2">
          {PRINTED.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-line bg-surf p-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="text-[12.5px] font-semibold text-txt">{label}</span>
                <span className="text-[11px] text-dim">${value} /month</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="h-2 rounded-full bg-ink/70" style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-dim">
          Both figures are the annual-billing price the page prints. Max costs about 9.8 times Pro. Source:{' '}
          <a href={t.plansSource} rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">
            perplexity.ai/pro
          </a>
          , checked {t.checked}.
        </p>

        <SectionTitle>Which models the page lists</SectionTitle>
        <div className="space-y-2">
          {MODELS.map(([name, note]) => (
            <div key={name} className="rounded-xl border border-line bg-surf p-3">
              <p className="text-[12.5px] font-semibold text-txt">{name}</p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-mut">{note}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-dim">
          The Pro page names the models it can route a question to. Which of them you can pick depends on your plan; the
          page lists model choice as a Pro feature. Source:{' '}
          <a href={t.plansSource} rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">
            perplexity.ai/pro
          </a>
          , checked {t.checked}.
        </p>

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

        <SectionTitle>Other AI guides</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['/ai/gemini/', 'How to use Gemini'],
            ['/ai/chatgpt/', 'How to use ChatGPT'],
            ['/ai/claude/', 'How to use Claude'],
            ['/ai-pricing/', 'AI model pricing'],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-full border border-line bg-surf px-3 py-1.5 text-[11.5px] text-mut hover:text-txt">
              {label}
            </Link>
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
              <a href={t.docs} rel="nofollow noopener" target="_blank" className="hover:text-txt">Official help centre</a>
            </p>
          </>
        ) : null}

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
