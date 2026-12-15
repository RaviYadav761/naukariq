import modelData from '@/data/models.json';
import rankingData from '@/data/rankings.json';

type Model = {
  vendor: string;
  id: string;
  name: string;
  input: number;
  output: number;
  context: number;
  released: string;
  url: string;
};

const data = modelData as { source: string; fetched_at: string; note: string; models: Model[] };
const ranking = rankingData as {
  source: string; usage_through: string; read_at: string; note: string;
  models: { rank: number; model: string; author: string; tokens: string; tokens_num: number; change: string }[];
};

export default function ModelCompare() {
  const models = data.models;
  const max = Math.max(...models.map((m) => m.output), 1);
  const cheapest = models[0];

  return (
    <div className="rounded-2xl border border-line bg-surf p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[13px] leading-relaxed text-txt">
          Which AI models were used the most this week, and what each family charges. Both read from OpenRouter&apos;s public
          pages, with the source printed under each list.
        </p>
        <span className="text-[11px] text-dim">read {data.fetched_at}</span>
      </div>

      <div className="mt-4 rounded-xl border border-line bg-surf2 p-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-[12.5px] font-bold text-txt">Most used this week</h3>
          <span className="text-[10.5px] text-dim">tokens processed, week to {ranking.usage_through}</span>
        </div>
        <div className="mt-2.5 space-y-1.5">
          {ranking.models.map((r) => {
            const top = ranking.models[0].tokens_num || 1;
            return (
              <div key={r.rank} className="grid grid-cols-[14px_1fr_auto] items-center gap-2">
                <span className="text-[10.5px] tabular-nums text-dim">{r.rank}</span>
                <span className="min-w-0">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[11.5px] font-medium text-txt">{r.model}</span>
                    <span className="shrink-0 text-[10.5px] tabular-nums text-mut">{r.tokens}</span>
                  </span>
                  <span className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-chip">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(2, (r.tokens_num / top) * 100)}%` }} />
                  </span>
                </span>
                <span className={`w-9 text-right text-[10px] tabular-nums ${r.change.startsWith('-') ? 'text-errfg' : 'text-okfg'}`}>{r.change}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-2.5 text-[10.5px] leading-relaxed text-dim">
          Source: {ranking.source}, usage data through {ranking.usage_through}. {ranking.note}
        </p>
      </div>

      <h3 className="mt-5 text-[12.5px] font-bold text-txt">What each family charges</h3>
      <div className="mt-2.5 space-y-2.5">
        {models.map((m) => {
          const width = Math.max(4, (m.output / max) * 100);
          return (
            <div key={m.id} className="grid grid-cols-[112px_1fr_auto] items-center gap-2 sm:grid-cols-[150px_1fr_110px]">
              <a href={m.url} target="_blank" rel="noopener" className="min-w-0">
                <span className="block truncate text-[12px] font-semibold text-txt hover:text-accent">{m.vendor}</span>
                <span className="block truncate text-[10.5px] text-dim">{m.name.replace(/^[^:]+:\s*/, '')}</span>
              </a>
              <span className="h-6 w-full overflow-hidden rounded-full bg-chip">
                <span className="block h-full rounded-full bg-accent" style={{ width: `${width}%` }} />
              </span>
              <span className="text-right text-[11.5px] tabular-nums text-mut">
                <span className="block font-semibold text-txt">${m.output}</span>
                <span className="block text-[10px] text-dim">out / 1M</span>
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surf2 p-3">
          <div className="text-[10.5px] uppercase tracking-wide text-dim">Cheapest output</div>
          <div className="mt-0.5 text-[12.5px] font-semibold text-txt">{cheapest.vendor}</div>
          <div className="text-[11px] text-dim">${cheapest.output} per 1M tokens</div>
        </div>
        <div className="rounded-xl border border-line bg-surf2 p-3">
          <div className="text-[10.5px] uppercase tracking-wide text-dim">Longest context</div>
          <div className="mt-0.5 text-[12.5px] font-semibold text-txt">
            {models.reduce((a, b) => (b.context > a.context ? b : a)).vendor}
          </div>
          <div className="text-[11px] text-dim">{(models.reduce((a, b) => (b.context > a.context ? b : a)).context / 1000).toFixed(0)}k tokens</div>
        </div>
        <div className="rounded-xl border border-line bg-surf2 p-3">
          <div className="text-[10.5px] uppercase tracking-wide text-dim">Input vs output</div>
          <div className="mt-0.5 text-[12.5px] font-semibold text-txt">Output costs more</div>
          <div className="text-[11px] text-dim">on every model listed</div>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-dim">
        Pricing source: {data.source}, read on {data.fetched_at}. One current model per family, the newest that family lists
        for chat use. The usage list above is what OpenRouter&apos;s public leaderboard reports; the price table below it is a
        separate read of the same site, so a model can be cheap without being the most used.
      </p>
    </div>
  );
}
