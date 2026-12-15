import type { Metadata } from 'next';
import Link from 'next/link';
import { TOOLS, hasToolArt } from '@/lib/tools';
import ToolsGrid from '@/components/ToolsGrid';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell, Tagline } from '@/components/ui';
import { JsonLd, listLd } from '@/components/JsonLd';

export const metadata: Metadata = {
  title: 'Free online tools: image to PDF, JSON, Base64, EMI, QR code | NaukriQ',
  description: 'Free browser tools from NaukriQ: image to PDF, image compressor, JPG to PNG, JSON formatter, Base64, EMI and GST calculators, password generator, QR code, word counter and more. No signup, nothing uploaded.',
  alternates: { canonical: '/tools/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function ToolsPage() {
  return (
    <Shell active="/tools/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Tools']]} />
      <JsonLd
        data={listLd({
          name: 'Free online tools',
          description: 'Free browser tools from NaukriQ: image to PDF, image compressor, JSON formatter, Base64, calculators, QR code and more. No signup, nothing uploaded.',
          url: 'https://naukriq.me/tools/',
          items: TOOLS.map((t) => ({ name: t.name, url: `https://naukriq.me/tools/${t.slug}/` })),
        })}
      />      <Eyebrow>Tools</Eyebrow>
      <H1>Free tools that run in your browser</H1>
      <Lede>
        {TOOLS.length} small tools, grouped by what they do. Nothing is uploaded to a server and nothing needs an account:
        the work happens in the page itself.
      </Lede>
      <ToolsGrid tools={TOOLS.map((t) => ({ ...t, art: hasToolArt(t.slug) }))} />

      <Note>Har tool browser me chalta hai, isliye kuch upload nahi hota aur koi account nahi chahiye.</Note>
      <Tagline>
        <Link href="/latest/?range=week" className="hover:text-txt">New launches this week</Link>
        {' · '}
        <Link href="/apis/" className="hover:text-txt">Free APIs</Link>
        {' · '}
        <Link href="/about/" className="hover:text-txt">About NaukriQ</Link>
      </Tagline>
    </Shell>
  );
}
