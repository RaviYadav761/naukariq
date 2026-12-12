import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TOOLS, TOOL_BY_SLUG } from '@/lib/tools';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell, Tagline } from '@/components/ui';

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const t = TOOL_BY_SLUG.get(slug);
  if (!t) return {};
  return {
    title: `${t.name} - free online tool | NaukriQ`,
    description: `${t.desc} Free, no signup, runs in your browser.`.slice(0, 158),
    alternates: { canonical: `/tools/${t.slug}/` },
    robots: { index: false, follow: true },
  };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = TOOL_BY_SLUG.get(slug);
  if (!t) notFound();
  return (
    <Shell active="/tools/">
      <Crumbs items={[['/', 'NaukriQ'], ['/tools/', 'Tools'], ['', t.name]]} />
      <Eyebrow>{t.tag}</Eyebrow>
      <H1>{t.name}</H1>
      <Lede>{t.desc}</Lede>

      <div className="mt-4 rounded-xl border border-line bg-surf p-4 shadow-[0_1px_2px_rgba(20,20,20,0.04)]">
        <h2 className="text-[13px] font-semibold text-txt">How to use it</h2>
        <ol className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-mut">
          {t.how.map((step, i) => (
            <li key={step} className="flex gap-2">
              <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#F1EFE8] text-[10px] font-semibold text-ink">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      <Note>Ye tool browser me hi chalega, kuch upload nahi hoga. Kaam abhi chal raha hai: page par tool jald chalu ho jayega.</Note>
      <Tagline>
        <Link href="/tools/" className="hover:text-txt">All tools</Link>
        {' · '}
        <Link href="/this-week/" className="hover:text-txt">New launches this week</Link>
      </Tagline>
    </Shell>
  );
}
