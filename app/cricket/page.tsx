import type { Metadata } from 'next';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle } from '@/components/ui';
import cricket from '@/data/cricket.json';
import news from '@/data/news.json';

export const metadata: Metadata = {
  title: 'Cricket aaj: fixtures, scores aur headlines',
  description:
    'Aaj ke cricket matches ek page pe: kaun khel raha hai, kahan, kitna score, aur live scorecard ke link. Saath me cricket ki taaza headlines.',
  alternates: { canonical: '/cricket/', types: { 'application/rss+xml': '/feed.xml' } },
};

type Event = {
  name: string;
  league: string;
  home: string;
  away: string;
  homeScore: string | null;
  awayScore: string | null;
  status: string;
  venue: string;
  time: string;
  id: string;
};

const STATUS: Record<string, string> = {
  NS: 'Not started',
  '1H': 'In progress',
  '2H': 'In progress',
  FT: 'Finished',
  AET: 'Finished',
  PST: 'Postponed',
  CANC: 'Cancelled',
};

function istTime(t: string): string {
  if (!t) return '';
  const [h, m] = t.split(':');
  if (h === undefined) return '';
  const d = new Date(Date.UTC(2026, 0, 1, Number(h), Number(m || 0)));
  return d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function CricketPage() {
  const events = (cricket.events as Event[]) || [];
  const updated = new Date(cricket.updated);
  const day = cricket.day as string;
  const cricketNews = ((news.items as { title: string; link: string; source: string; topic: string }[]) || []).filter(
    (i) => i.topic === 'cricket',
  );

  return (
    <>
      <Nav active="/cricket/" />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16">
        <Crumbs items={[['/', 'NaukriQ'], ['', 'Cricket']]} />
        <Eyebrow>Today</Eyebrow>
        <H1>Cricket aaj</H1>
        <Lede>
          Aaj ke matches ek jagah: kaun khel raha hai, kahan, kitna score, aur live scorecard ka seedha link. Scores site
          ke build ke waqt ke hain, isliye ball-by-ball ke liye neeche diye link hi kholiye.
        </Lede>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-dim">
          <span>{events.length} fixtures for {day}</span>
          <span aria-hidden>·</span>
          <span>Scores as of {updated.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST</span>
          <span aria-hidden>·</span>
          <span>Source: {cricket.source as string} (free public key, one call per build)</span>
        </div>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'ItemList',
              name: 'Cricket fixtures today',
              itemListElement: events.map((e, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                item: {
                  '@type': 'SportsEvent',
                  name: e.name,
                  startDate: e.time ? `${day}T${e.time}Z` : undefined,
                  eventStatus: 'https://schema.org/EventScheduled',
                  location: e.venue ? { '@type': 'Place', name: e.venue } : undefined,
                  competitor: [
                    { '@type': 'SportsTeam', name: e.home },
                    { '@type': 'SportsTeam', name: e.away },
                  ].filter((c) => c.name),
                },
              })),
            }),
          }}
        />

        <SectionTitle>Aaj ke matches</SectionTitle>
        {events.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {events.map((e) => (
              <li key={e.id} className="rounded-[18px] border border-line bg-surf p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[11px] uppercase tracking-[0.1em] text-dim">{e.league}</p>
                  <span className="rounded-full bg-chip px-2 py-0.5 text-[10.5px] text-mut">
                    {STATUS[e.status] || (e.status ? e.status : 'Scheduled')}
                  </span>
                </div>
                <p className="mt-2 text-[15px] font-semibold text-txt">{e.name}</p>
                {e.homeScore || e.awayScore ? (
                  <p className="mt-1 text-[12.5px] tabular-nums text-mut">
                    {e.home} {e.homeScore ?? '-'} · {e.away} {e.awayScore ?? '-'}
                  </p>
                ) : null}
                <p className="mt-1 text-[11.5px] text-dim">
                  {e.venue ? `${e.venue} · ` : ''}
                  {e.time ? `${istTime(e.time)} IST` : ''}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-[13px] text-mut">
            Aaj ke liye fixtures nahi mile. Neeche live scorecard ke link hain.
          </p>
        )}

        <SectionTitle>Live score, ball by ball</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['https://www.espncricinfo.com/live-cricket-score', 'ESPNcricinfo live scores'],
            ['https://www.cricbuzz.com/cricket-match/live-scores', 'Cricbuzz live scores'],
            ['https://www.bcci.tv/', 'BCCI'],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              rel="nofollow noopener"
              target="_blank"
              className="rounded-full border border-line bg-surf px-3 py-1.5 text-[11.5px] text-mut hover:border-line2 hover:text-txt"
            >
              {label} ↗
            </a>
          ))}
        </div>

        <SectionTitle>Cricket headlines</SectionTitle>
        {cricketNews.length ? (
          <ul className="border-t border-line">
            {cricketNews.map((i) => (
              <li key={i.link} className="flex items-baseline gap-3 border-b border-line py-3">
                <a href={i.link} rel="nofollow noopener" target="_blank" className="min-w-0 flex-1 text-[14px] font-medium leading-snug text-txt hover:text-accent">
                  {i.title}
                </a>
                <span className="shrink-0 text-[11px] text-dim">{i.source}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-[13px] text-mut">
            Aaj ke feeds me cricket ki koi headline nahi aayi. Poora digest{' '}
            <a href="/news/" className="underline decoration-line underline-offset-2 hover:text-txt">/news/</a> pe hai.
          </p>
        )}

        <p className="mt-6 max-w-[70ch] text-[11.5px] leading-relaxed text-dim">
          Fixtures TheSportsDB ke free public endpoint se aate hain, ek call per build, aur scores wahin tak sahi hain
          jahan tak wo feed deta hai. Ball-by-ball commentary kisi free source se reliably nahi milti, isliye uske liye
          upar diye publisher links hi sabse bharosemand hain.
        </p>

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
