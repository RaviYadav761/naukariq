import type { Metadata } from 'next';
import { Shell, WRAP } from '@/components/ui';
import { ROWS, CATNAME, metricLabel } from '@/lib/data';
import { SavedList, type SavedRow } from '@/components/Save';

export const metadata: Metadata = {
  title: 'Saved launches',
  description: 'The launches you bookmarked in this browser, kept on your device.',
  alternates: { canonical: '/saved/', types: { 'application/rss+xml': '/feed.xml' } },
  robots: { index: false, follow: true },
};

export default function SavedPage() {
  const rows: SavedRow[] = ROWS.map((r) => ({
    slug: r.slug,
    name: r.name,
    domain: r.domain,
    category: CATNAME[r.category] || 'Other',
    metric: metricLabel(r),
    score: r.score || 0,
    date: r.date,
    shot: Boolean(r.hasShot),
  }));
  return (
    <Shell active="/saved/">
      <main className={`${WRAP} pb-24`}>
        <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-line bg-surf px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
          This browser only
        </p>
        <h1 className="disp mt-3 text-[clamp(30px,4.4vw,44px)] leading-[1.05] tracking-[-0.03em] text-txt">Saved launches</h1>
        <p className="mt-3 max-w-[62ch] text-[14px] leading-relaxed text-mut">
          Bookmarks are kept in this browser&rsquo;s storage. No account, no sync, nothing sent to a server, and
          clearing site data removes them.
        </p>
        <SavedList rows={rows} />
      </main>
    </Shell>
  );
}
