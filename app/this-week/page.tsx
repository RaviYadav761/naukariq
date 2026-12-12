import type { Metadata } from 'next';
import { ROWS, WEEK_START, TODAY, prettyDate, monthName } from '@/lib/data';
import { CatNav, Crumbs, Eyebrow, H1, Lede, Note, RowList, Shell, Tagline } from '@/components/ui';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'New websites and AI tools this week, ranked | NaukriQ',
  description: 'Websites and tools launched in the last seven days, ranked by launch traction, with the day each one shipped.',
  alternates: { canonical: '/this-week/' },
};

export default function ThisWeek() {
  const rows = ROWS.filter((r) => r.date >= WEEK_START).sort((a, b) => (a.date === b.date ? a.trank - b.trank : a.date < b.date ? 1 : -1));
  return (
    <Shell active="/this-week/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'New websites and AI tools launched this week']]} />
      <Eyebrow>This week</Eyebrow>
      <H1>New websites and AI tools launched this week</H1>
      <Lede>
        {rows.length} websites and tools were announced in the last seven days ({prettyDate(WEEK_START)} to{' '}
        {prettyDate(TODAY)}), ordered by the traction each one got at launch. This page rebuilds every day, so the week
        always starts seven days back from today.
      </Lede>
      <CatNav />
      <div className="mt-4"><RowList items={rows} /></div>
      <Note>
        Everything on this page was announced inside the last seven days. Older launches stay in the{' '}
        <Link href="/latest/" className="text-txt underline decoration-line underline-offset-2">full directory</Link>, and the
        month view is <Link href={`/month/${TODAY.slice(0, 7)}/`} className="text-txt underline decoration-line underline-offset-2">{monthName(TODAY.slice(0, 7))}</Link>.
      </Note>
      <Tagline>
        <Link href="/latest/" className="hover:text-txt">Everything, newest first</Link>
        {' · '}
        <Link href={`/month/${TODAY.slice(0, 7)}/`} className="hover:text-txt">{monthName(TODAY.slice(0, 7))}</Link>
        {' · '}
        <Link href="/free/" className="hover:text-txt">Free tools</Link>
        {' · '}
        <Link href="/top/" className="hover:text-txt">Top by traction</Link>
      </Tagline>
    </Shell>
  );
}
