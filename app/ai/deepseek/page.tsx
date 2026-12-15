import Link from 'next/link';
import type { Metadata } from 'next';
import { aiTool } from '@/lib/ai-tools';
import { ORDER } from '@/lib/data';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle } from '@/components/ui';

const t = aiTool('deepseek')!;

export const metadata: Metadata = {
  title: 'How to use DeepSeek: models, API prices and peak hours | NaukriQ',
  description:
    'DeepSeek API models, per-token prices at peak and off-peak, the peak window converted to IST, and how to point an OpenAI or Anthropic SDK at it. Checked 13 December 2026 against DeepSeek\'s own docs.',
  alternates: { canonical: '/ai/deepseek/', types: { 'application/rss+xml': '/feed.xml' } },
};

// Every number below is printed on DeepSeek's Models & Pricing page, read on the
// checked date. USD per 1M tokens.
const MODELS: [string, string, string, string, string, string][] = [
  ['deepseek-flash', 'DeepSeek-V4.1-Flash-1017', '1M', 'yes', '$0.15 / $0.30', '$0.60 / $1.20'],
  ['deepseek-v4-pro', 'DeepSeek-V4-Pro-0813', '1M', 'no', '$0.66 / $1.32', '$1.98 / $3.96'],
];

const BARS: [string, number][] = [
  ['Pro, peak', 3.96],
  ['Pro, off-peak', 1.98],
  ['Flash, peak', 1.2],
  ['Flash, off-peak', 0.6],
];

const GUIDES: [string, string][] = [
  ['/ai/gemini/', 'How to use Gemini'],
  ['/ai/chatgpt/', 'How to use ChatGPT'],
  ['/ai/claude/', 'How to use Claude'],
  ['/ai/perplexity/', 'How to use Perplexity'],
  ['/ai-pricing/', 'AI model pricing'],
];

export default function DeepSeekGuide() {
  const related = ORDER.filter((r) => r.category === 'ai').slice(0, 6);
  const max = Math.max(...BARS.map(([, v]) => v));

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'How to use DeepSeek',
    about: 'DeepSeek',
    dateModified: t.checked,
    publisher: { '@type': 'Organization', name: 'NaukriQ', url: 'https://naukriq.me/' },
    mainEntityOfPage: 'https://naukriq.me/ai/deepseek/',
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
        <Crumbs items={[['/', 'NaukriQ'], ['/ai/', 'AI tools'], ['', 'DeepSeek']]} />
        <Eyebrow>AI tool guide</Eyebrow>
        <H1>How to use DeepSeek.</H1>
        <Lede>{t.tagline}</Lede>
        <p className="mt-2 text-[11.5px] text-dim">
          Checked {t.checked} against{' '}
          <a href={t.plansSource} rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">
            DeepSeek&apos;s own API docs
          </a>
          . Prices change; the vendor page is the authority, not this page.
        </p>

        <SectionTitle>What it is</SectionTitle>
        <p className="text-[13.5px] leading-relaxed text-mut">{t.what}</p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-mut">
          The chat app is a separate product: chat.deepseek.com asks you to sign up or log in, and it does not print a price
          before you are in. Everything below is about the API, because that is what DeepSeek documents openly.
        </p>

        <SectionTitle>The two models</SectionTitle>
        <p className="text-[13.5px] leading-relaxed text-mut">
          Both models take a 1M-token context and can return up to 384K tokens. The differences that matter when you are
          choosing: flash reads images, pro does not, and pro costs about three times as much per token.
        </p>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full min-w-[620px] text-left text-[12.5px]">
            <thead className="bg-surf2 text-[10px] uppercase tracking-wide text-dim">
              <tr>
                <th className="px-3 py-2">Model</th>
                <th className="px-3 py-2">Context</th>
                <th className="px-3 py-2">Vision</th>
                <th className="px-3 py-2">Input, cache miss (off / peak)</th>
                <th className="px-3 py-2">Output (off / peak)</th>
              </tr>
            </thead>
            <tbody>
              {MODELS.map(([name, served, ctx, vision, input, output]) => (
                <tr key={name} className="border-t border-line bg-surf align-top">
                  <td className="px-3 py-2">
                    <span className="block font-medium text-txt">{name}</span>
                    <span className="mt-0.5 block text-[11px] text-dim">{served}</span>
                  </td>
                  <td className="px-3 py-2 text-mut">{ctx}</td>
                  <td className="px-3 py-2 text-mut">{vision}</td>
                  <td className="px-3 py-2 text-mut">{input}</td>
                  <td className="px-3 py-2 text-mut">{output}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-dim">
          Source:{' '}
          <a href={t.plansSource} rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">
            DeepSeek&apos;s own Models &amp; Pricing page
          </a>
          , checked {t.checked}. Prices are US dollars per 1M tokens.
        </p>

        <SectionTitle>What it costs, peak against off-peak</SectionTitle>
        <p className="text-[13.5px] leading-relaxed text-mut">
          DeepSeek charges two rates for the same model. Off-peak is half the peak rate, and the cache-hit price is for input
          the model has already seen, which is why it is so much lower than cache-miss input.
        </p>
        <p className="mt-3 text-[12.5px] font-semibold text-txt">Output price per 1M tokens</p>
        <div className="mt-2 space-y-2">
          {BARS.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-line bg-surf p-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="text-[12.5px] font-semibold text-txt">{label}</span>
                <span className="text-[11px] text-dim">${value.toFixed(2)} / 1M out</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="h-2 rounded-full bg-ink/70" style={{ width: `${Math.max(2, (value / max) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-dim">
          Off-peak is exactly half of peak on both models, so when you run matters as much as which model you pick. Source:{' '}
          <a href={t.plansSource} rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">
            DeepSeek&apos;s own Models &amp; Pricing page
          </a>
          , checked {t.checked}.
        </p>

        <SectionTitle>Peak hours in IST</SectionTitle>
        <p className="text-[13.5px] leading-relaxed text-mut">
          Peak is 01:00-04:00 and 06:00-10:00 UTC, Monday to Friday, excluding Chinese public holidays. India is UTC+5:30, so
          that is 06:30-09:30 IST and 11:30-15:30 IST on weekdays. Every other hour, including all weekend hours, is billed at
          the off-peak rate.
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-dim">
          Converted from the peak-hour definition on DeepSeek&apos;s pricing page, read {t.checked}. India has no daylight
          saving, so the IST window does not shift during the year.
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
          {GUIDES.map(([href, label]) => (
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
              <a href={t.docs} rel="nofollow noopener" target="_blank" className="hover:text-txt">Official API docs</a>
            </p>
          </>
        ) : null}

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
