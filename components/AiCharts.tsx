import modelsData from '@/data/models.json';
import rankingsData from '@/data/rankings.json';

// Every number on these charts comes from the JSON files in data/, which are
// refreshed from the public sources named under each chart. Nothing is estimated:
// a value the source does not publish is shown as "not listed", never filled in.

type Model = { vendor: string; name: string; input: number; output: number; context: number; url: string };
type Ranked = { rank: number; model: string; tokens: string; tokens_num: number; change: string };

const MODELS = (modelsData as { models: Model[]; fetched_at: string; source: string }).models;
const RANKED = (rankingsData as { models: Ranked[]; usage_through: string; read_at: string; source: string }).models;

const SOURCE_MODELS = (modelsData as { source: string }).source;
const FETCHED = (modelsData as { fetched_at: string }).fetched_at;
const SOURCE_USAGE = (rankingsData as { source: string }).source;
const USAGE_THROUGH = (rankingsData as { usage_through: string }).usage_through;

function money(n: number) {
  return `$${n % 1 === 0 ? n : n.toFixed(2)}`;
}

export function PriceChart({ vendor }: { vendor: string }) {
  const rows = [...MODELS].sort((a, b) => b.output - a.output);
  const max = Math.max(...rows.map((r) => Math.max(r.input, r.output)), 1);
  return (
    <div>
      <div className="space-y-2">
        {rows.map((m) => {
          const mine = m.vendor === vendor;
          return (
            <div key={m.name} className={`rounded-xl border p-2.5 ${mine ? 'border-ink bg-surf2' : 'border-line bg-surf'}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className={`text-[12.5px] ${mine ? 'font-semibold text-txt' : 'text-mut'}`}>{m.name}</span>
                <span className="text-[11px] text-dim">
                  input {money(m.input)} · output {money(m.output)} / 1M tokens
                </span>
              </div>
              <div className="mt-1.5 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-10 shrink-0 text-[9.5px] uppercase tracking-wide text-dim">in</span>
                  <span className="h-2 rounded-full bg-ink/70" style={{ width: `${Math.max(2, (m.input / max) * 100)}%` }} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-10 shrink-0 text-[9.5px] uppercase tracking-wide text-dim">out</span>
                  <span className="h-2 rounded-full bg-accent" style={{ width: `${Math.max(2, (m.output / max) * 100)}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-dim">
        Source: <a href="https://openrouter.ai/models" rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">{SOURCE_MODELS}</a>,
        read {FETCHED}. One model per vendor, the newest listed there. Bars are scaled to the highest output price on this list.
      </p>
    </div>
  );
}

export function UsageChart({ vendor }: { vendor: string }) {
  const top = RANKED.slice(0, 6);
  const max = Math.max(...top.map((r) => r.tokens_num), 1);
  const mine = RANKED.filter((r) => new RegExp(vendor, 'i').test(r.model));
  return (
    <div>
      <div className="space-y-1.5">
        {top.map((r) => (
          <div key={r.model} className="flex items-center gap-2">
            <span className="w-4 shrink-0 text-[10px] text-dim">{r.rank}</span>
            <span className="w-[38%] shrink-0 truncate text-[12px] text-mut sm:w-[34%]">{r.model}</span>
            <span className="h-2.5 rounded-full bg-ink/70" style={{ width: `${Math.max(3, (r.tokens_num / max) * 100)}%` }} />
            <span className="ml-auto shrink-0 text-[11px] text-dim">{r.tokens}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-dim">
        {mine.length
          ? `${mine.map((m) => m.model).join(', ')} is on this list at #${mine[0].rank} with ${mine[0].tokens} tokens in the week to ${USAGE_THROUGH}.`
          : `No ${vendor} model appears in OpenRouter's top ${RANKED.length} for the week to ${USAGE_THROUGH}. That measures API traffic through OpenRouter, not the vendor's own app, so it is not a claim that nobody uses it.`}
      </p>
      <p className="mt-1 text-[11px] text-dim">
        Source: <a href="https://openrouter.ai/rankings" rel="nofollow noopener" target="_blank" className="underline decoration-line underline-offset-2">{SOURCE_USAGE}</a>,
        week to {USAGE_THROUGH}. OpenRouter publishes token volume per model; it does not publish a coding / writing / image split, so this page does not invent one.
      </p>
    </div>
  );
}

export function PlanTable({ plans }: { plans: [string, string, string][] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line">
      <table className="w-full text-left text-[12.5px]">
        <thead className="bg-surf2 text-[10px] uppercase tracking-wide text-dim">
          <tr>
            <th className="px-3 py-2">Plan</th>
            <th className="px-3 py-2">Price</th>
            <th className="px-3 py-2">What it adds</th>
          </tr>
        </thead>
        <tbody>
          {plans.map(([name, price, note]) => (
            <tr key={name} className="border-t border-line bg-surf">
              <td className="px-3 py-2 font-semibold text-txt">{name}</td>
              <td className="px-3 py-2 text-mut">{price}</td>
              <td className="px-3 py-2 text-mut">{note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
