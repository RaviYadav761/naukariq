import type { Metadata } from 'next';
import { BY_MONTH, MONTHS } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, RelCard, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Launches by month | NaukriQ',
  description: 'Every month in the directory, newest first, with how many launches were announced that month.',
  alternates: { canonical: '/month/', types: { 'application/rss+xml': '/feed.xml' } },
};

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  return `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(m) - 1]} ${y}`;
}

export default function MonthIndex() {
  return (
    <Shell active="/latest/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Months']]} />
      <Eyebrow>By month</Eyebrow>
      <H1>Every month we have tracked.</H1>
      <Lede>
        {MONTHS.length} months, newest first. Each month lists the launches announced in it, in launch-traction order.
      </Lede>
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {MONTHS.map((ym) => (
          <RelCard key={ym} href={`/month/${ym}/`} title={monthLabel(ym)} sub={`${(BY_MONTH[ym] || []).length} launches`} />
        ))}
      </div>
    </Shell>
  );
}
