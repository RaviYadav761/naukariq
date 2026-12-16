import type { Metadata } from 'next';
import { Shell } from '@/components/ui';
import { loadClips, groupByDay, dayLabel, mmss, istToday } from '@/lib/clips';

export const metadata: Metadata = {
  title: 'Clips',
  description: 'Daily viral clips with a preview and a link to the source.',
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: '/clips-ng0hnmtmx9a3/' },
};

export const dynamic = 'force-static';

function updatedLine(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
  });
}

export default function Clips() {
  const { items, updated } = loadClips();
  const today = istToday();
  const days = groupByDay(items);

  return (
    <Shell active="/clips-ng0hnmtmx9a3/">
      <header className="mb-5">
        <h1 className="text-[26px] font-extrabold tracking-tight">Clips</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-mut">
          Roz ke viral clips: thumbnail, title aur source ka link. Video file yahan host nahi hoti -
          dekhne ke liye source kholo. Roz apne aap update hota hai.
          {items.length > 0 ? ` Abhi ${items.length} ${items.length === 1 ? 'clip' : 'clips'}, pichhle 7 din ke.` : ''}
        </p>
        {updated ? (
          <p className="mt-1 text-[11px] text-dim">Last update: {updatedLine(updated)}</p>
        ) : null}
      </header>

      {items.length > 0 && !days.some(([d]) => d === today) ? (
        <p className="mb-4 rounded-lg border border-line bg-surf2 px-3 py-2 text-[12px] text-mut">
          Aaj ka batch abhi nahi aaya. Naye clips raat 9 baje ke aas-paas judte hain.
        </p>
      ) : null}

      {days.length === 0 ? (
        <div className="rounded-xl border border-line bg-surf p-6 text-[13px] text-mut">
          Pehla batch abhi aa raha hai. Roz raat 9 baje ke aas-paas naye clips yahan jud jaate hain.
        </div>
      ) : null}

      {days.map(([date, list]) => (
        <section key={date} className="mb-8">
          <div className="mb-2.5 flex items-baseline gap-2 border-b border-line pb-1.5">
            <h2 className="text-[15px] font-bold">{dayLabel(date, today)}</h2>
            <span className="text-[11px] text-dim">{date} · {list.length} {list.length === 1 ? 'clip' : 'clips'}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {list.map((c) => (
              <article key={c.id} className="overflow-hidden rounded-xl border border-line bg-surf">
                <a href={c.source_url} target="_blank" rel="noopener" className="relative block bg-surf2">
                  {c.thumb ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={c.thumb}
                      alt=""
                      loading="lazy"
                      className="aspect-[4/5] w-full object-cover"
                    />
                  ) : (
                    <div className="aspect-[4/5] w-full" />
                  )}
                  {c.duration ? (
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-ink/85 px-1.5 py-0.5 text-[11px] font-medium text-white">
                      {mmss(c.duration)}
                    </span>
                  ) : null}
                </a>
                <div className="p-2.5">
                  <h3 className="line-clamp-3 text-[12.5px] font-semibold leading-snug">{c.title}</h3>
                  <p className="mt-1 text-[10.5px] text-dim">
                    {c.source}
                  </p>
                  <a
                    href={c.source_url}
                    target="_blank"
                    rel="noopener"
                    className="mt-2 block rounded-lg bg-ink px-2 py-1.5 text-center text-[11px] font-semibold text-white"
                  >
                    Source par dekho
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      <p className="mt-8 text-[11px] leading-relaxed text-dim">
        Ye page search engines se hidden hai aur site ke menu me nahi hai. Clips apne sources ke hain:
        yahan sirf ek preview frame, title aur source ka link hai - video file hum host nahi karte.
      </p>
    </Shell>
  );
}
