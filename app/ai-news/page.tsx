import Link from 'next/link';
import { ORDER, prettyDate, shortDesc, metricLabel } from '@/lib/data';
import { AI_TOOLS } from '@/lib/ai-tools';
import { ARTICLES } from '@/lib/articles';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle } from '@/components/ui';

export const metadata = {
  title: 'AI news: what launched this week, and how to use it | NaukriQ',
  description: 'The AI tools and models that shipped recently, what each one does, and a plain guide to using it. Built from launch announcements, with the source on every entry.',
  alternates: { canonical: '/ai-news/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function AiNews() {
  const since = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10);
  const recent = ORDER.filter((r) => r.category === 'ai' && r.date >= since).slice(0, 24);
  const guides = AI_TOOLS;

  return (
    <>
      <Nav active="/ai-news" />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16">
        <Crumbs items={[['/', 'NaukriQ'], ['', 'AI news']]} />
        <Eyebrow>AI news</Eyebrow>
        <H1>What shipped in AI, and how to use it.</H1>
        <Lede>
          Every AI launch tracked in the last three weeks, newest first, with what it does in one line and the thread it
          was announced on. The how-to guides sit beside it, so a launch you find here has somewhere to go next.
        </Lede>
        <p className="mt-2 text-[11.5px] text-dim">
          Built from public launch announcements, not from a press list. Nothing here is sponsored, and a launch being
          listed is not a recommendation.
        </p>

        <SectionTitle>Articles</SectionTitle>
        <div className="space-y-2.5">
          {ARTICLES.map((a) => (
            <Link key={a.slug} href={`/ai-news/${a.slug}/`} className="block rounded-2xl border border-line bg-surf p-4 hover:border-ink">
              <p className="text-[14px] font-semibold text-txt">{a.title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-mut">{a.dek}</p>
              <p className="mt-1.5 text-[11px] text-dim">{a.date} · checked {a.checked}</p>
            </Link>
          ))}
        </div>

        <SectionTitle>How-to guides</SectionTitle>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {guides.map((t) => (
            <Link key={t.slug} href={`/ai/${t.slug}/`} className="rounded-2xl border border-line bg-surf p-4 hover:border-ink">
              <p className="text-[13.5px] font-semibold text-txt">How to use {t.name}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-mut">{t.tagline}</p>
            </Link>
          ))}
        </div>

        <SectionTitle>Recent AI launches</SectionTitle>
        <div className="space-y-2.5">
          {recent.map((r) => (
            <div key={r.slug} className="rounded-2xl border border-line bg-surf p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <Link href={`/site/${r.slug}/`} className="text-[14px] font-semibold text-txt hover:underline">
                  {r.name}
                </Link>
                <span className="text-[11px] text-dim">{prettyDate(r.date)} · {metricLabel(r)}</span>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-mut">{shortDesc(r, 190)}</p>
              <p className="mt-1.5 text-[11.5px] text-dim">
                <Link href={`/site/${r.slug}/`} className="hover:text-txt">Details and rank</Link>
                {' · '}
                <a href={r.source_url} rel="nofollow noopener" target="_blank" className="hover:text-txt">Announcement</a>
              </p>
            </div>
          ))}
          {!recent.length ? <p className="text-[13px] text-mut">Nothing new in the last three weeks.</p> : null}
        </div>

        <p className="mt-4 text-[11.5px] text-dim">
          <Link href="/category/ai/" className="hover:text-txt">All AI launches</Link>
          {' · '}
          <Link href="/ai/" className="hover:text-txt">AI guides</Link>
          {' · '}
          <Link href="/feed.xml" className="hover:text-txt">Feed</Link>
        </p>

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
