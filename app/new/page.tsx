import type { Metadata } from 'next';
import Link from 'next/link';
import { ROWS, TODAY, WEEK_START, monthName, prettyDate } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Note, RowList, SectionTitle, Shell, StatStrip, Tagline } from '@/components/ui';

export const metadata: Metadata = {
  title: 'New launches: what shipped today, this week and this month | NaukriQ',
  description: 'The newest additions to the directory, refreshed on every build: today, yesterday, the last seven days and this month, each in launch traction order.',
  alternates: { canonical: '/new/' },
};

export default function NewPage() {
  const yday = new Date(Date.parse(`${TODAY}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
  const todayRows = ROWS.filter((r) => r.date === TODAY).sort((a, b) => a.trank - b.trank);
  const ydayRows = ROWS.filter((r) => r.date === yday).sort((a, b) => a.trank - b.trank);
  const weekRows = ROWS.filter((r) => r.date >= WEEK_START).sort((a, b) => (a.date === b.date ? a.trank - b.trank : a.date < b.date ? 1 : -1));
  const monthRows = ROWS.filter((r) => r.date.slice(0, 7) === TODAY.slice(0, 7)).sort((a, b) => (a.date === b.date ? a.trank - b.trank : a.date < b.date ? 1 : -1));
  return (
    <Shell active="/this-week/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'New']]} />
      <Eyebrow>New</Eyebrow>
      <H1>What is new.</H1>
      <Lede>
        The newest launches in the directory, rebuilt on every update. Today, yesterday, the last seven days and the
        current month, each in launch traction order. There is also an{' '}
        <Link className="text-txt underline decoration-line underline-offset-2" href="/feed.xml">Atom feed</Link> if you
        would rather follow it that way.
      </Lede>
      <div className="mt-5"><StatStrip /></div>
      {todayRows.length ? (
        <>
          <SectionTitle>Launched today</SectionTitle>
          <RowList items={todayRows} />
        </>
      ) : null}
      {ydayRows.length ? (
        <>
          <SectionTitle>Launched yesterday</SectionTitle>
          <RowList items={ydayRows} />
        </>
      ) : null}
      <SectionTitle>Last seven days</SectionTitle>
      <RowList items={weekRows} />
      <SectionTitle>{monthName(TODAY.slice(0, 7))} so far</SectionTitle>
      <RowList items={monthRows} />
      <Note>
        New pages appear here as soon as a build picks up a launch, and the week always means the seven days back from{' '}
        {prettyDate(TODAY)}.
      </Note>
      <Tagline>
        <Link href="/this-week/" className="hover:text-txt">This week page</Link>
        {' · '}
        <Link href="/this-month/" className="hover:text-txt">This month page</Link>
        {' · '}
        <Link href="/latest/" className="hover:text-txt">Everything, newest first</Link>
        {' · '}
        <Link href="/day/" className="hover:text-txt">By day</Link>
      </Tagline>
    </Shell>
  );
}
