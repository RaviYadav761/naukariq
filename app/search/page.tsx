import type { Metadata } from 'next';
import { CATS, CATNAME, ORDER, ROWS, metricLabel, rowLabel } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';
import SearchClient, { type SearchRow } from '@/components/SearchClient';

export const metadata: Metadata = {
  title: 'Search the launch directory | NaukriQ',
  description: `Search ${ROWS.length} newly launched websites and tools by name, category or date. Results show the launch traction rank, the platform score and the launch date.`,
  alternates: { canonical: '/search/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function SearchPage() {
  const rows: SearchRow[] = ORDER.map((r) => ({
    slug: r.slug,
    // Two launches can share a name (open.bot and openbot.run are both "OpenBot"),
    // which reads as a duplicate result. When a name is not unique, the domain is
    // shown next to it so the two rows are tellable apart.
    name: rowLabel(r).name,
    domain: rowLabel(r).domain,
    category: r.category,
    catLabel: CATNAME[r.category] || 'Other',
    date: r.date,
    metric: metricLabel(r),
    score: Math.floor(r.score || 0),
    trank: r.trank,
  }));
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Search']]} />
      <Eyebrow>Search</Eyebrow>
      <H1>Search the directory.</H1>
      <Lede>Type a name, a category or a date. All {ROWS.length} launches are listed below, best traction first.</Lede>
      <SearchClient rows={rows} cats={CATS as [string, string][]} />
    </Shell>
  );
}
