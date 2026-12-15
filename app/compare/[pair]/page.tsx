import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CATNAME, CMP_PAIRS, PRICING, ROWS, TODAY, metricLabel, prettyDate, rankLine, sourceLabel, type Row } from '@/lib/data';
import { Btn, Crumbs, Eyebrow, H1, Lede, Note, Shell } from '@/components/ui';
import { JsonLd } from '@/components/JsonLd';

export const dynamicParams = false;

export function generateStaticParams() {
  return CMP_PAIRS.map((p) => ({ pair: `${p.a.slug}-vs-${p.b.slug}` }));
}

function find(pair: string) {
  return CMP_PAIRS.find((p) => `${p.a.slug}-vs-${p.b.slug}` === pair);
}

function facts(r: Row): [string, string][] {
  return [
    ['Category', CATNAME[r.category] || 'Other'],
    ['Launched', prettyDate(r.date)],
    ['Pricing', PRICING[r.pricing] || 'Not stated'],
    ['Launch score', `${metricLabel(r)} (from ${sourceLabel(r.source)})`],
    ['Traction rank', `#${r.trank} of ${ROWS.length}`],
    ['Domain popularity', rankLine(r)],
    ['Announced on', sourceLabel(r.source)],
    ['Website', r.domain],
  ];
}

function vsPara(a: Row, b: Row): string {
  const hi = a.trank < b.trank ? a : b;
  const lo = a.trank < b.trank ? b : a;
  const bits = [`${hi.name} ranks #${hi.trank} of ${ROWS.length} on launch traction, ahead of ${lo.name} at #${lo.trank}.`];
  if (a.date !== b.date) {
    const first = a.date < b.date ? a : b;
    const second = a.date < b.date ? b : a;
    bits.push(`${first.name} launched first, on ${prettyDate(first.date)}, and ${second.name} followed on ${prettyDate(second.date)}.`);
  } else {
    bits.push(`Both launched on the same day, ${prettyDate(a.date)}.`);
  }
  const pa = a.pricing === 'free' ? 'free' : a.pricing === 'paid' ? 'paid' : a.pricing === 'freemium' ? 'freemium' : 'with pricing not stated';
  const pb = b.pricing === 'free' ? 'free' : b.pricing === 'paid' ? 'paid' : b.pricing === 'freemium' ? 'freemium' : 'with pricing not stated';
  bits.push(`${a.name} is ${pa}; ${b.name} is ${pb}.`);
  return bits.join(' ');
}

export async function generateMetadata({ params }: { params: Promise<{ pair: string }> }): Promise<Metadata> {
  const { pair } = await params;
  const p = find(pair);
  if (!p) return {};
  return {
    title: `${p.a.name} vs ${p.b.name}: launch facts side by side | NaukriQ`,
    description: `${p.a.name} and ${p.b.name} compared on the facts both published: launch date, pricing, platform score and domain popularity rank.`.slice(0, 158),
    alternates: { canonical: `/compare/${pair}/` },
  };
}

export default async function ComparePage({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const p = find(pair);
  if (!p) notFound();
  const { a, b, c, n } = p;
  const fa = facts(a);
  const fb = facts(b);
  const width = (r: Row) => Math.round(100 * (1 - (r.trank - 1) / Math.max(1, ROWS.length)));
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['/compare/', 'Compare'], ['', `${a.name} vs ${b.name}`]]} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: `${p.a.name} vs ${p.b.name}`,
          description: vsPara(p.a, p.b).slice(0, 300),
          url: `https://naukriq.me/compare/${p.a.slug}-vs-${p.b.slug}/`,
          image: ['https://naukriq.me/og-image.png'],
          datePublished: p.a.date < p.b.date ? p.a.date : p.b.date,
          dateModified: TODAY,
          author: { '@type': 'Organization', name: 'NaukriQ', url: 'https://naukriq.me/about/' },
          publisher: {
            '@type': 'Organization',
            name: 'NaukriQ',
            url: 'https://naukriq.me/',
            logo: { '@type': 'ImageObject', url: 'https://naukriq.me/icon-512.png' },
          },
          about: [
            { '@type': 'SoftwareApplication', name: p.a.name, url: p.a.url },
            { '@type': 'SoftwareApplication', name: p.b.name, url: p.b.url },
          ],
          isPartOf: { '@type': 'WebSite', name: 'NaukriQ', url: 'https://naukriq.me/' },
        }}
      />      <Eyebrow>Compare · {n}</Eyebrow>
      <H1>{a.name} vs {b.name}</H1>
      <Lede>{vsPara(a, b)}</Lede>
      <div className="mt-5 overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-[12.5px]">
          <thead>
            <tr className="bg-surf2 text-left">
              <th className="px-3 py-2 font-medium text-dim" />
              <th className="px-3 py-2 font-semibold text-txt">{a.name}</th>
              <th className="px-3 py-2 font-semibold text-txt">{b.name}</th>
            </tr>
          </thead>
          <tbody>
            {fa.map(([label], i) => (
              <tr key={label} className="border-t border-line">
                <th scope="row" className="px-3 py-2 text-left font-normal text-dim">{label}</th>
                <td className="px-3 py-2 text-txt">{fa[i][1]}</td>
                <td className="px-3 py-2 text-txt">{fb[i][1]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 space-y-3">
        {[a, b].map((r) => (
          <div key={r.slug}>
            <div className="mb-1 text-[11.5px] text-mut">{r.name} · #{r.trank} of {ROWS.length}</div>
            <div className="h-2 overflow-hidden rounded-full bg-surf2">
              <div className="h-full rounded-full bg-accent2" style={{ width: `${width(r)}%` }} />
            </div>
          </div>
        ))}
        <p className="text-[11px] text-dim">
          Longer bar means a stronger launch traction position. The number after the name is the position out of {ROWS.length}.
        </p>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Btn href={`/site/${a.slug}/`} primary>{a.name} page</Btn>
        <Btn href={`/site/${b.slug}/`}>{b.name} page</Btn>
        <Btn href={`/category/${c}/`}>All {n} launches</Btn>
      </div>
      <Note>
        This page compares only the facts each launch published. It does not score quality, and the only ordering it uses
        is the launch traction position, which comes from the score each platform reports. Open both pages and judge for
        yourself.
      </Note>
    </Shell>
  );
}
