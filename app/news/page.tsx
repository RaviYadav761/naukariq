import type { Metadata } from 'next';
import Link from 'next/link';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle } from '@/components/ui';
import news from '@/data/news.json';
import TopicThumb from '@/components/TopicThumb';

export const metadata: Metadata = {
  title: 'Aaj Kya Hua: today\'s India headlines from four newsrooms',
  description:
    'Din bhar ki headlines ek jagah, topic ke hisaab se grouped: NDTV, BBC Hindi, The Hindu aur Indian Express se. Har headline apne source ki site par khulti hai.',
  alternates: { canonical: '/news/', types: { 'application/rss+xml': '/feed.xml' } },
};

type Item = {
  title: string;
  link: string;
  source: string;
  published: string | null;
  topic: string;
};

const TOPIC_LABEL: Record<string, string> = {
  india: 'India',
  politics: 'Politics',
  world: 'World',
  business: 'Business and markets',
  tech: 'Tech',
  cricket: 'Cricket',
  sports: 'Sport',
};

const ORDER = ['india', 'politics', 'world', 'business', 'tech', 'cricket', 'sports'];

function istTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true });
}

export default function NewsPage() {
  const items = (news.items as Item[]) || [];
  const feeds = (news.feeds as { id: string; name: string; count: number; error?: boolean }[]) || [];
  const updated = new Date(news.updated);
  const groups = ORDER.map((t) => ({ topic: t, items: items.filter((i) => i.topic === t) })).filter((g) => g.items.length);
  const leftover = items.filter((i) => !ORDER.includes(i.topic));

  return (
    <>
      <Nav active="/news/" />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16">
        <Crumbs items={[['/', 'NaukriQ'], ['', 'Aaj kya hua']]} />
        <Eyebrow>News digest</Eyebrow>
        <H1>Aaj kya hua</H1>
        <Lede>
          Din bhar ki headlines ek jagah, topic ke hisaab se. Har headline apne newsroom ki site par khulti hai aur
          uske saath source ka naam hai. Hum headline ke alawa kuch copy nahi karte: text, photo aur reporting sab
          original publisher ki hai.
        </Lede>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'CollectionPage',
              name: 'Aaj kya hua: headlines from four newsrooms',
              url: 'https://naukriq.me/news/',
              inLanguage: 'hi-IN',
              isPartOf: { '@type': 'WebSite', name: 'NaukriQ', url: 'https://naukriq.me/' },
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: items.length,
                itemListElement: items.slice(0, 50).map((i, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: i.title,
                  url: i.link,
                })),
              },
            }),
          }}
        />

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-dim">
          <span>
            {items.length} headlines from {feeds.filter((f) => f.count > 0).length} newsrooms
          </span>
          <span aria-hidden>·</span>
          <span>Updated {updated.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST</span>
          <span aria-hidden>·</span>
          <span>Refresh: every rebuild of the site</span>
        </div>

        <p className="mt-4 max-w-[70ch] text-[12px] leading-relaxed text-dim">
          Topic balance is decided by the headlines themselves, not by us: a day of Indian national news carries far
          more general India stories than business or world ones, so that topic is longer. Long topics show the newest
          twelve first.
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {groups.map((g) => (
            <a
              key={g.topic}
              href={`#${g.topic}`}
              className="rounded-full border border-line bg-surf px-3 py-1.5 text-[11.5px] text-mut hover:border-line2 hover:text-txt"
            >
              {TOPIC_LABEL[g.topic] || g.topic} <span className="text-dim">{g.items.length}</span>
            </a>
          ))}
        </div>

        {groups.map((g) => (
          <section key={g.topic} id={g.topic} className="scroll-mt-24">
            <SectionTitle>{TOPIC_LABEL[g.topic] || g.topic}</SectionTitle>
            <ul className="border-t border-line">
              {g.items.slice(0, 12).map((i) => (
                <li key={i.link} className="flex items-start gap-3 border-b border-line py-3">
                  <TopicThumb topic={i.topic} />
                  <div className="min-w-0 flex-1">
                    <a
                      href={i.link}
                      rel="nofollow noopener"
                      target="_blank"
                      className="block text-[14px] font-medium leading-snug text-txt hover:text-accent"
                    >
                      {i.title}
                    </a>
                    <span className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-dim">
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-line2" aria-hidden />
                      {i.source}
                      {i.published ? ` · ${istTime(i.published)}` : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            {g.items.length > 12 ? (
              <details className="group border-b border-line py-2.5">
                <summary className="cursor-pointer text-[12px] text-mut hover:text-txt">
                  Show the other {g.items.length - 12} headlines in this topic
                </summary>
                <ul>
                  {g.items.slice(12).map((i) => (
                    <li key={i.link} className="flex items-start gap-3 border-b border-line py-2.5 last:border-b-0">
                      <TopicThumb topic={i.topic} size={36} />
                      <div className="min-w-0 flex-1">
                        <a
                          href={i.link}
                          rel="nofollow noopener"
                          target="_blank"
                          className="block text-[13.5px] font-medium leading-snug text-txt hover:text-accent"
                        >
                          {i.title}
                        </a>
                        <span className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] text-dim">
                          <span className="inline-block h-1.5 w-1.5 rounded-full bg-line2" aria-hidden />
                          {i.source}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </section>
        ))}

        {leftover.length ? (
          <section className="scroll-mt-24">
            <SectionTitle>More</SectionTitle>
            <ul className="border-t border-line">
              {leftover.map((i) => (
                <li key={i.link} className="flex items-baseline gap-3 border-b border-line py-3">
                  <a href={i.link} rel="nofollow noopener" target="_blank" className="min-w-0 flex-1 text-[14px] font-medium leading-snug text-txt hover:text-accent">
                    {i.title}
                  </a>
                  <span className="shrink-0 text-[11px] text-dim">{i.source}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <SectionTitle>Sources</SectionTitle>
        <ul className="space-y-1.5 text-[12.5px] text-mut">
          {feeds.map((f) => (
            <li key={f.id}>
              {f.name}: {f.count > 0 ? `${f.count} headlines in this digest` : 'feed did not answer at the last build'}
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-[70ch] text-[12px] leading-relaxed text-dim">
          Ye page site ke har build par feeds se dobara banta hai, isliye samay-samay par headlines badalte rehte hain.
          Kisi headline par click karne se aap publisher ki site par jaate hain. Kuch headline galat lage to{' '}
          <Link href="/contact/" className="underline decoration-line underline-offset-2 hover:text-txt">batayein</Link>.
        </p>

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
