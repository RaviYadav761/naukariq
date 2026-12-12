'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

export type TrafficDay = { date: string; views: number; clicks: number; impressions: number };
export type Traffic = {
  generated_at?: string;
  daily?: TrafficDay[];
  last7?: { views?: number; clicks?: number; impressions?: number };
  last28?: { views?: number; clicks?: number; impressions?: number };
  top_pages?: { path: string; views: number; clicks?: number }[];
  top_queries?: { query: string; clicks: number; impressions: number; ctr?: number }[];
  sources?: { name: string; views: number }[];
};

const C = {
  accent: '#46610F',
  accentSoft: '#B9E64A',
  grey: '#B8B2A6',
  grid: '#EFEBE2',
  ink: '#141414',
  mut: '#6B665C',
  up: '#1F7A3D',
  upBg: '#E9F3EA',
  down: '#B42318',
  downBg: '#FDECEC',
};

function useCountUp(value: number, ms = 400) {
  const [n, setN] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (value === from) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setN(Math.round(from + (value - from) * (1 - (1 - p) * (1 - p))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return n;
}

function fmt(n: number) {
  return n.toLocaleString('en-US');
}

function pct(cur: number, prev: number): number | null {
  if (!prev) return cur > 0 ? 100 : null;
  return Math.round(((cur - prev) / prev) * 1000) / 10;
}

function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-[11px] text-[#8A857B]">no earlier data</span>;
  const up = value >= 0;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={{ color: up ? C.up : C.down, background: up ? C.upBg : C.downBg }}
    >
      <span aria-hidden>{up ? '▲' : '▼'}</span>
      {Math.abs(value)}%
    </span>
  );
}

function Kpi({ label, value, delta, hint }: { label: string; value: number; delta: number | null; hint: string }) {
  const shown = useCountUp(value);
  return (
    <div className="rounded-[20px] border border-[#EAE5DC] bg-white p-4 shadow-[0_1px_2px_rgba(20,20,20,0.04)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-[#6B665C]">{label}</span>
        <Delta value={delta} />
      </div>
      <div className="mt-1.5 text-[26px] font-semibold leading-none tabular-nums text-[#141414]">{fmt(shown)}</div>
      <div className="mt-1.5 text-[11px] text-[#8A857B]">{hint}</div>
    </div>
  );
}

function Skeleton({ h = 220 }: { h?: number }) {
  return (
    <div className="animate-pulse" style={{ height: h }}>
      <div className="flex h-full flex-col justify-between">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[1px] w-full" style={{ background: C.grid }} />
        ))}
      </div>
    </div>
  );
}

function LineChart({ days, metric, loading }: { days: TrafficDay[]; metric: 'views' | 'clicks'; loading: boolean }) {
  const W = 720;
  const H = 200;
  const pad = { l: 8, r: 8, t: 12, b: 22 };
  const series = days.map((d) => d[metric]);
  const max = Math.max(1, ...series);
  const stepX = days.length > 1 ? (W - pad.l - pad.r) / (days.length - 1) : 0;
  const x = (i: number) => pad.l + i * stepX;
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const line = series.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${line} L${x(days.length - 1).toFixed(1)},${H - pad.b} L${x(0).toFixed(1)},${H - pad.b} Z`;
  const clicksLine = days.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.clicks).toFixed(1)}`).join(' ');
  const labels = days.filter((_, i) => i === 0 || i === days.length - 1 || i === Math.floor((days.length - 1) / 2));

  if (loading) return <Skeleton />;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[200px] w-full" role="img" aria-label={`Daily ${metric} chart`}>
      <defs>
        <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={C.accentSoft} stopOpacity="0.55" />
          <stop offset="100%" stopColor={C.accentSoft} stopOpacity="0.04" />
        </linearGradient>
      </defs>
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <line key={f} x1={pad.l} x2={W - pad.r} y1={pad.t + f * (H - pad.t - pad.b)} y2={pad.t + f * (H - pad.t - pad.b)} stroke={C.grid} strokeWidth="1" />
      ))}
      <path d={area} fill="url(#areaFill)" />
      <path d={clicksLine} fill="none" stroke={C.grey} strokeWidth="1.6" strokeDasharray="4 3" />
      <path d={line} fill="none" stroke={C.accent} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      {labels.map((d) => {
        const i = days.indexOf(d);
        return (
          <text key={d.date} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'} fontSize="10" fill={C.mut}>
            {d.date.slice(5)}
          </text>
        );
      })}
    </svg>
  );
}

function BarChart({ buckets, loading }: { buckets: { label: string; views: number }[]; loading: boolean }) {
  const max = Math.max(1, ...buckets.map((b) => b.views));
  const anyData = buckets.some((b) => b.views > 0);
  if (loading) return <Skeleton h={180} />;
  return (
    <div className="flex h-[180px] items-end gap-2">
      {buckets.map((b) => (
        <div key={b.label} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-[10px] tabular-nums text-[#6B665C]">{b.views ? fmt(b.views) : ''}</span>
          <div
            className="w-full rounded-t-[6px]"
            style={{ height: anyData ? `${Math.max(2, (b.views / max) * 120)}px` : '18px', background: b.views ? '#CFE4A2' : '#EFEBE2' }}
            title={`${b.label}: ${fmt(b.views)} views`}
          />
          <span className="truncate text-[10px] text-[#8A857B]">{b.label}</span>
        </div>
      ))}
    </div>
  );
}

function Bar({ value, max, color = '#CFE4A2' }: { value: number; max: number; color?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1EFE8]">
      <div className="h-full rounded-full" style={{ width: `${Math.max(2, (value / Math.max(1, max)) * 100)}%`, background: color }} />
    </div>
  );
}

export default function TrafficDashboard({ traffic, loading, error }: { traffic: Traffic | null; loading: boolean; error?: string | null }) {
  const [range, setRange] = useState<7 | 28 | 90>(28);
  const [metric, setMetric] = useState<'views' | 'clicks'>('views');
  const [bucket, setBucket] = useState<'week' | 'month'>('week');

  const daily: TrafficDay[] = useMemo(() => {
    const raw = [...(traffic?.daily || [])].sort((a, b) => (a.date < b.date ? -1 : 1));
    return raw.map((d) => ({ date: d.date, views: Number(d.views || 0), clicks: Number(d.clicks || 0), impressions: Number(d.impressions || 0) }));
  }, [traffic]);

  const slice = useMemo(() => daily.slice(-range), [daily, range]);
  const sum = (arr: TrafficDay[], k: keyof TrafficDay) => arr.reduce((a, d) => a + Number(d[k] || 0), 0);

  const today = daily.length ? daily[daily.length - 1].views : 0;
  const yesterday = daily.length > 1 ? daily[daily.length - 2].views : 0;
  const week = daily.length ? sum(daily.slice(-7), 'views') : (traffic?.last7?.views ?? 0);
  const prevWeek = daily.length > 7 ? sum(daily.slice(-14, -7), 'views') : 0;
  const month = daily.length ? sum(daily.slice(-30), 'views') : (traffic?.last28?.views ?? 0);
  const prevMonth = daily.length > 30 ? sum(daily.slice(-60, -30), 'views') : 0;
  const total = daily.length ? sum(daily, 'views') : (traffic?.last28?.views ?? 0);

  const buckets = useMemo(() => {
    if (!daily.length) return [];
    if (bucket === 'week') {
      const out: { label: string; views: number }[] = [];
      for (let i = daily.length; i > 0; i -= 7) {
        const chunk = daily.slice(Math.max(0, i - 7), i);
        out.unshift({ label: chunk[0].date.slice(5), views: chunk.reduce((a, d) => a + d.views, 0) });
      }
      return out.slice(-8);
    }
    const byMonth = new Map<string, number>();
    daily.forEach((d) => {
      const k = d.date.slice(0, 7);
      byMonth.set(k, (byMonth.get(k) || 0) + d.views);
    });
    return [...byMonth.entries()].sort().slice(-6).map(([k, v]) => ({ label: k.slice(5) + '/' + k.slice(2, 4), views: v }));
  }, [daily, bucket]);

  const totalViews = (traffic?.top_pages || []).reduce((a, p) => a + Number(p.views || 0), 0) || total || 1;
  const maxPage = Math.max(1, ...(traffic?.top_pages || []).map((p) => Number(p.views || 0)));
  const maxQuery = Math.max(1, ...(traffic?.top_queries || []).map((q) => Number(q.impressions || 0)));
  const maxSource = Math.max(1, ...(traffic?.sources || []).map((s) => Number(s.views || 0)));
  const empty = !loading && !daily.length;

  const card = 'rounded-[20px] border border-[#EAE5DC] bg-white p-4 shadow-[0_1px_2px_rgba(20,20,20,0.04)]';

  return (
    <div className="mt-4 space-y-3">
      {error ? (
        <div className="rounded-[20px] border border-[#EAE5DC] bg-[#FDECEC] px-4 py-3 text-[12.5px] text-[#B42318]">{error}</div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Today" value={today} delta={pct(today, yesterday)} hint="views, vs yesterday" />
        <Kpi label="This week" value={week} delta={pct(week, prevWeek)} hint="last 7 days, vs the 7 before" />
        <Kpi label="This month" value={month} delta={pct(month, prevMonth)} hint="last 30 days, vs the 30 before" />
        <Kpi label="Total" value={total} delta={null} hint={daily.length ? `since ${daily[0].date}` : 'all tracked days'} />
      </div>

      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[14px] font-semibold text-[#141414]">Daily traffic</h2>
            <p className="mt-0.5 text-[11.5px] text-[#8A857B]">
              <span className="inline-flex items-center gap-1"><span className="inline-block h-[2px] w-4 rounded" style={{ background: C.accent }} /> views</span>
              <span className="ml-3 inline-flex items-center gap-1"><span className="inline-block h-[2px] w-4 rounded" style={{ background: C.grey }} /> clicks</span>
            </p>
          </div>
          <div className="flex gap-1.5">
            {([7, 28, 90] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`rounded-full px-3 py-1 text-[11.5px] font-medium ${range === r ? 'bg-[#171717] text-white' : 'border border-[#EAE5DC] text-[#3D3A34] hover:bg-[#FBFAF7]'}`}
              >
                {r}d
              </button>
            ))}
            <div className="ml-1 flex gap-1">
              {(['views', 'clicks'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMetric(m)}
                  className={`rounded-full px-3 py-1 text-[11.5px] font-medium ${metric === m ? 'bg-[#F1EFE8] text-[#141414]' : 'text-[#6B665C] hover:bg-[#FBFAF7]'}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2">
          {slice.length ? (
            <LineChart days={slice} metric={metric} loading={loading} />
          ) : (
            <div>
              <LineChart days={Array.from({ length: range }, (_, i) => ({ date: `2026-01-${String((i % 28) + 1).padStart(2, '0')}`, views: 0, clicks: 0, impressions: 0 }))} metric={metric} loading={false} />
              <p className="mt-1 text-center text-[11.5px] text-[#8A857B]">No daily data yet. The chart fills in as site/traffic.json gets its daily array.</p>
            </div>
          )}
        </div>
      </div>

      <div className={card}>
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-[#141414]">Views by {bucket}</h2>
          <div className="flex gap-1">
            {(['week', 'month'] as const).map((b) => (
              <button
                key={b}
                onClick={() => setBucket(b)}
                className={`rounded-full px-3 py-1 text-[11.5px] font-medium ${bucket === b ? 'bg-[#171717] text-white' : 'border border-[#EAE5DC] text-[#3D3A34] hover:bg-[#FBFAF7]'}`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3">
          <BarChart buckets={buckets.length ? buckets : [{ label: '—', views: 0 }, { label: '—', views: 0 }, { label: '—', views: 0 }, { label: '—', views: 0 }]} loading={loading} />
        </div>
      </div>

      <div className="grid gap-3">
        <div className={card}>
          <h2 className="text-[14px] font-semibold text-[#141414]">Top pages</h2>
          <div className="mt-2">
            {loading ? <Skeleton h={160} /> : (traffic?.top_pages || []).length ? (
              <table className="w-full table-fixed text-[12.5px]">
                <thead>
                  <tr className="text-left text-[10.5px] uppercase tracking-wide text-[#8A857B]">
                    <th className="w-[52%] pb-1.5 font-medium">Page</th>
                    <th className="w-[16%] pb-1.5 text-right font-medium">Views</th>
                    <th className="w-[32%] pb-1.5 pl-3 text-right font-medium">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {(traffic?.top_pages || []).slice(0, 8).map((p) => {
                    const share = Math.round((Number(p.views || 0) / totalViews) * 1000) / 10;
                    return (
                      <tr key={p.path} className="border-t border-[#F1EFE8]">
                        <td className="truncate py-2 pr-2 text-[#141414]" title={p.path}>{p.path}</td>
                        <td className="py-2 text-right tabular-nums text-[#3D3A34]">{fmt(Number(p.views || 0))}</td>
                        <td className="py-2 pl-3">
                          <div className="flex items-center gap-2">
                            <span className="w-11 shrink-0 text-right tabular-nums text-[#6B665C]">{share}%</span>
                            <span className="w-14 shrink-0"><Bar value={Number(p.views || 0)} max={maxPage} /></span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="py-4 text-[12px] text-[#8A857B]">No page data yet.</p>
            )}
          </div>
        </div>

        <div className={card}>
          <h2 className="text-[14px] font-semibold text-[#141414]">Search queries</h2>
          <div className="mt-2">
            {loading ? <Skeleton h={160} /> : (traffic?.top_queries || []).length ? (
              <table className="w-full table-fixed text-[12.5px]">
                <thead>
                  <tr className="text-left text-[10.5px] uppercase tracking-wide text-[#8A857B]">
                    <th className="w-[44%] pb-1.5 font-medium">Query</th>
                    <th className="w-[14%] pb-1.5 text-right font-medium">Clicks</th>
                    <th className="w-[18%] pb-1.5 pl-2 text-right font-medium">Impr.</th>
                    <th className="w-[24%] pb-1.5 pl-3 text-right font-medium">CTR</th>
                  </tr>
                </thead>
                <tbody>
                  {(traffic?.top_queries || []).slice(0, 8).map((q) => {
                    const ctr = q.ctr ?? (q.impressions ? Math.round((q.clicks / q.impressions) * 1000) / 10 : 0);
                    return (
                      <tr key={q.query} className="border-t border-[#F1EFE8]">
                        <td className="truncate py-2 pr-2 text-[#141414]" title={q.query}>{q.query}</td>
                        <td className="py-2 text-right tabular-nums text-[#3D3A34]">{fmt(q.clicks)}</td>
                        <td className="py-2 pl-2 text-right tabular-nums text-[#3D3A34]">{fmt(q.impressions)}</td>
                        <td className="py-2 pl-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <span className="tabular-nums text-[#6B665C]">{ctr}%</span>
                            <span className="hidden w-8 shrink-0 sm:block"><Bar value={q.impressions} max={maxQuery} /></span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="py-4 text-[12px] text-[#8A857B]">No query data yet.</p>
            )}
          </div>
        </div>
      </div>

      <div className={card}>
        <h2 className="text-[14px] font-semibold text-[#141414]">Where visits come from</h2>
        <div className="mt-2 space-y-2.5">
          {loading ? <Skeleton h={110} /> : (traffic?.sources || []).length ? (
            (traffic?.sources || []).slice(0, 8).map((s) => (
              <div key={s.name}>
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="truncate text-[#141414]">{s.name}</span>
                  <span className="ml-3 shrink-0 tabular-nums text-[#6B665C]">{fmt(Number(s.views || 0))}</span>
                </div>
                <div className="mt-1"><Bar value={Number(s.views || 0)} max={maxSource} /></div>
              </div>
            ))
          ) : (
            <p className="py-3 text-[12px] text-[#8A857B]">No source data yet.</p>
          )}
        </div>
      </div>

      <p className="px-1 text-[11px] text-[#8A857B]">
        From site/traffic.json{traffic?.generated_at ? `, generated ${traffic.generated_at}` : ''}. Views are page views; clicks and impressions come from Search Console.
        {empty ? ' Nothing is tracked yet, so every number reads zero until the file arrives.' : ''}
      </p>
    </div>
  );
}
