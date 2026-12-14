import type { Metadata } from 'next';
import Link from 'next/link';
import { TOOLS } from '@/lib/tools';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell, Tagline } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Free online tools that run in your browser | NaukriQ',
  description: 'Free browser tools from NaukriQ: calculator, image to PDF, percentage, age calculator, unit converter, QR code, word counter, password generator and text case.',
  alternates: { canonical: '/tools/' },
};

export default function ToolsPage() {
  return (
    <Shell active="/tools/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Tools']]} />
      <Eyebrow>Tools</Eyebrow>
      <H1>Free tools that run in your browser</H1>
      <Lede>
        {TOOLS.length} small tools. Nothing is uploaded to a server and nothing needs an account: the work happens in the
        page itself.
      </Lede>
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {TOOLS.map((t) => (
          <Link
            key={t.slug}
            href={`/tools/${t.slug}/`}
            className="group flex min-w-0 flex-col gap-2 rounded-xl border border-line bg-surf p-3 shadow-[0_1px_2px_rgba(20,20,20,0.04)] transition-colors hover:border-[#CFC9BC] hover:bg-surf2"
          >
            <span
              aria-hidden
              className="grid h-10 w-10 place-items-center rounded-lg bg-[#F1EFE8] text-[18px] leading-none"
            >
              {t.icon}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold text-txt group-hover:text-accent">{t.name}</span>
              <span className="mt-0.5 block text-[11px] text-dim">{t.tag}</span>
            </span>
          </Link>
        ))}
      </div>
      <Note>Har tool browser me chalta hai, isliye kuch upload nahi hota aur koi account nahi chahiye.</Note>
      <Tagline>
        <Link href="/this-week/" className="hover:text-txt">New launches this week</Link>
        {' · '}
        <Link href="/apis/" className="hover:text-txt">Free APIs</Link>
        {' · '}
        <Link href="/about/" className="hover:text-txt">About NaukriQ</Link>
      </Tagline>
    </Shell>
  );
}
