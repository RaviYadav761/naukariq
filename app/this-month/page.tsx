import type { Metadata } from 'next';
import Link from 'next/link';
import { ROWS, TODAY, monthName, prettyDate } from '@/lib/data';
import { CatNav, Crumbs, Eyebrow, H1, Lede, Note, RowList, Shell, Tagline } from '@/components/ui';

export const metadata: Metadata = {
  title: 'New websites and AI tools this month, ranked | NaukriQ',
  description: 'Websites and tools launched this month, ranked by launch traction, rebuilt every day.',
  alternates: { canonical: '/this-month/' },
};

export default function ThisMonth() {
  const ym = TODAY.slice(0, 7);
  const rows = ROWS.filter((r) => r.date.slice(0, 7) === ym).sort((a, b) => (a.date === b.date ? a.trank - b.trank : a.date < b.date ? 1 : -1));
  return (
    <Shell active="/latest/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'New websites and AI tools launched this month']]} />
      <Eyebrow>This month</Eyebrow>
      <H1>New websites and AI tools launched this month</H1>
      <Lede>
        {rows.length} websites and tools have been announced in {monthName(ym)} so far, ordered by the traction each one got
        at launch. The page rebuilds every day, so it fills up as the month goes on.
      </Lede>
      <CatNav />
      <div className="mt-4"><RowList items={rows} /></div>
      <Note>
        The month view keeps its address for the whole month, so a link to it stays correct as launches are added. The
        archive starts at {prettyDate(ROWS.reduce((m, r) => (r.date < m ? r.date : m), ROWS[0].date))}.
      </Note>
      <Tagline>
        <Link href="/latest/" className="hover:text-txt">Everything, newest first</Link>
        {' · '}
        <Link href={`/month/${ym}/`} className="hover:text-txt">{monthName(ym)}</Link>
        {' · '}
        <Link href="/this-week/" className="hover:text-txt">This week</Link>
      </Tagline>
    </Shell>
  );
}
