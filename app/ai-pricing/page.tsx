import Link from 'next/link';
import modelsData from '@/data/models.json';
import rankingsData from '@/data/rankings.json';
import { AI_TOOLS } from '@/lib/ai-tools';
import { PriceChart, UsageChart } from '@/components/AiCharts';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle } from '@/components/ui';

export const metadata = {
  title: 'AI Model Pricing Comparison: Cost per 1M Tokens | NaukriQ',
  description: 'What the big AI models charge per million tokens, side by side, plus what each chat subscription costs. Every number carries its source and the date it was read.',
  alternates: { canonical: '/ai-pricing/', types: { 'application/rss+xml': '/feed.xml' } },
};

const MODELS = modelsData as { models: { vendor: string; name: string; input: number; output: number; context: number; url: string }[]; fetched_at: string; source: string };
const RANK = rankingsData as { models: { rank: number; model: string; tokens: string; tokens_num: number; change: string }[]; usage_through: string; source: string };

function money(n: number) {
  return `$${n % 1 === 0 ? n : n.toFixed(2)}`;
}

export default function AiPricing() {
  const rows = [...MODELS.models].sort((a, b) => b.output - a.output);
  const cheapest = rows[rows.length - 1];
  const dearest = rows[0];
  const subs = AI_TOOLS.flatMap((t) => t.plans.filter(([, price]) => price.startsWith('$')).map(([plan, price]) => ({ tool: t.name, plan, price, source: t.plansSource, checked: t.checked })));

  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What does an AI model cost per million tokens?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: `On the list read from OpenRouter on ${MODELS.fetched_at}, output prices run from ${money(cheapest.output)} per million tokens (${cheapest.name}) to ${money(dearest.output)} (${dearest.name}), with input priced lower.`,
        },
      },
      {
        '@type': 'Question',
        name: 'Is a token the same as a word?',
        acceptedAnswer: { '@type': 'Answer', text: 'No. A token is roughly three quarters of a word in English, so a million tokens is around 750,000 words of text, less for code and numbers.' },
      },
      {
        '@type': 'Question',
        name: 'Which is cheaper, a subscription or paying per token?',
        acceptedAnswer: { '@type': 'Answer', text: 'It depends on volume. A chat subscription is a flat monthly price for personal use with usage limits. Paying per token is for building something on top of an API, and the cost scales with every request.' },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />
      <Nav active="/ai-pricing" />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16">
        <Crumbs items={[['/', 'NaukriQ'], ['', 'AI pricing']]} />
        <Eyebrow>AI pricing</Eyebrow>
        <H1>AI model pricing comparison.</H1>
        <Lede>
          What each big model charges per million tokens, and what each chat subscription costs. Every figure below was
          read from the vendor or from OpenRouter&apos;s public model list on the date printed next to it. Nothing here is
          estimated.
        </Lede>

        <SectionTitle>Cost per 1M tokens</SectionTitle>
        <PriceChart vendor="" />

        <div className="mt-3 overflow-hidden rounded-2xl border border-line">
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-surf2 text-[10px] uppercase tracking-wide text-dim">
              <tr>
                <th className="px-3 py-2">Model</th>
                <th className="px-3 py-2">Input / 1M</th>
                <th className="px-3 py-2">Output / 1M</th>
                <th className="px-3 py-2">Context</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.name} className="border-t border-line bg-surf">
                  <td className="px-3 py-2 font-medium text-txt">{m.name}</td>
                  <td className="px-3 py-2 text-mut">{money(m.input)}</td>
                  <td className="px-3 py-2 text-mut">{money(m.output)}</td>
                  <td className="px-3 py-2 text-dim">{Math.round(m.context / 1000)}k</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-dim">
          Source:{' '}
          <a href="https://openrouter.ai/models" rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">{MODELS.source}</a>,
          read {MODELS.fetched_at}. One model per vendor, the newest listed there. A token is roughly three quarters of an
          English word, so a million tokens is around 750,000 words.
        </p>

        <SectionTitle>OpenRouter pricing</SectionTitle>
        <p className="text-[13.5px] leading-relaxed text-mut">
          OpenRouter is a single API in front of many models, and it publishes a price per model. That list is the source of
          the table above, which is why the numbers match what a developer would see there. OpenRouter also lists free
          models; those change often, so this page does not repeat them - the list itself is the authority.
        </p>

        <SectionTitle>What the chat subscriptions cost</SectionTitle>
        <div className="overflow-hidden rounded-2xl border border-line">
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-surf2 text-[10px] uppercase tracking-wide text-dim">
              <tr>
                <th className="px-3 py-2">Tool</th>
                <th className="px-3 py-2">Plan</th>
                <th className="px-3 py-2">Price</th>
              </tr>
            </thead>
            <tbody>
              {subs.map((s) => (
                <tr key={`${s.tool}-${s.plan}`} className="border-t border-line bg-surf">
                  <td className="px-3 py-2 font-medium text-txt">{s.tool}</td>
                  <td className="px-3 py-2 text-mut">{s.plan}</td>
                  <td className="px-3 py-2 text-mut">{s.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-dim">
          Only prices a vendor publishes as a fixed number are listed here. Where a vendor does not publish one on its plan
          page, the row is left out rather than guessed - see{' '}
          {AI_TOOLS.map((t, i) => (
            <span key={t.slug}>
              {i > 0 ? ', ' : ''}
              <Link href={`/ai/${t.slug}/`} className="underline decoration-line underline-offset-2 hover:text-txt">{t.name}</Link>
            </span>
          ))}
          {' '}for the full plan list with sources.
        </p>
        <p className="mt-2 text-[11.5px] text-dim">
          Newest guides:{' '}
          <Link href="/ai/deepseek/" className="underline decoration-line underline-offset-2 hover:text-txt">
            How to use DeepSeek
          </Link>
          {' '}- per-token API prices at peak and off-peak, with the peak window converted to IST - and{' '}
          <Link href="/ai/perplexity/" className="underline decoration-line underline-offset-2 hover:text-txt">
            How to use Perplexity
          </Link>
          {' '}- free plan, and Pro and Max at the annual-billing prices its pricing page prints. Both checked 13 December 2026.
        </p>

        <SectionTitle>Which models are actually being used</SectionTitle>
        <UsageChart vendor="" />
        <p className="mt-1 text-[11px] text-dim">
          {RANK.models.length} models ranked by tokens processed through OpenRouter in the week to {RANK.usage_through}.
          That is API traffic, not consumer app usage.
        </p>

        <SectionTitle>Reading these numbers honestly</SectionTitle>
        <ul className="space-y-1.5">
          {[
            'Input tokens (what you send) and output tokens (what the model writes) are priced differently, and output is usually several times the input price.',
            'A cheap model that needs three attempts to get an answer right can cost more than an expensive one that gets it right first time.',
            'Context length affects what you can send in one request, not the price per token.',
            'Prices change. Each table above carries the date it was read; treat anything older than a few weeks as a hint, not a quote.',
          ].map((t) => (
            <li key={t} className="flex gap-2 text-[13px] leading-relaxed text-mut">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink" />
              <span>{t}</span>
            </li>
          ))}
        </ul>

        <p className="mt-4 text-[11.5px] text-dim">
          <Link href="/ai/" className="hover:text-txt">AI tool guides</Link>
          {' · '}
          <Link href="/ai-news/" className="hover:text-txt">AI news</Link>
          {' · '}
          <Link href="/apis/" className="hover:text-txt">Free APIs</Link>
        </p>

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
