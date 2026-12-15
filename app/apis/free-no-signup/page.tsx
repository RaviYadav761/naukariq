import type { Metadata } from 'next';
import Link from 'next/link';
import { API_CATS, API_NOSIGNUP, API_ROWS } from '@/lib/data';
import { ApiRow, Crumbs, Eyebrow, H1, Lede, SectionTitle, Shell, Tagline } from '@/components/ui';

export const metadata: Metadata = {
  title: `${API_NOSIGNUP} free APIs with no signup and no API key | NaukriQ`,
  description: `${API_NOSIGNUP} APIs that answer without an account, an API key or a credit card, grouped by category, with a checked docs link for each.`,
  alternates: { canonical: '/apis/free-no-signup/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function NoSignupPage() {
  const rows = API_ROWS.filter((a) => !a.signup);
  return (
    <Shell active="/apis/">
      <Crumbs items={[['/', 'NaukriQ'], ['/apis/', 'Free APIs'], ['', 'No signup']]} />
      <Eyebrow>Free APIs · No signup</Eyebrow>
      <H1>{rows.length} APIs with no signup.</H1>
      <Lede>
        These {rows.length} answer without an account or an API key. Some are open-source tools you run yourself, some are
        public endpoints with fair-use limits, and a few ask you to respect a usage policy. Read the docs before you point a
        crawler at one.
      </Lede>
      {API_CATS.filter(([c]) => rows.some((a) => a.category === c)).map(([c, n]) => (
        <section key={c}>
          <SectionTitle>{n}</SectionTitle>
          {rows.filter((a) => a.category === c).map((a) => <ApiRow key={a.slug} a={a} />)}
        </section>
      ))}
      <Tagline>
        <Link href="/apis/" className="hover:text-txt">All {API_ROWS.length} APIs</Link>
        {' · '}
        <Link href="/tiers/" className="hover:text-txt">Launch tiers</Link>
      </Tagline>
    </Shell>
  );
}
