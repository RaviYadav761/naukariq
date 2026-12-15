import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { APIS, CATS, MONTHS, ROWS, UPDATED } from '@/lib/data';
import { TOOLS } from '@/lib/tools';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Sitemap: every section of NaukriQ | NaukriQ',
  description: `Every section of NaukriQ in one place: ${ROWS.length} launches, ${TOOLS.length} browser tools, the games shelf, the AI guides, the news desk and ${APIS.length} free APIs, plus the XML sitemap search engines read.`,
  alternates: { canonical: '/sitemap/', types: { 'application/rss+xml': '/feed.xml' } },
};

// The games shelf ships its own manifest, so the count here is the number of
// games that actually exist rather than a hand-written figure.
const GAMES: { slug: string; name: string; category: string }[] = (() => {
  try {
    const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/games/games.json'), 'utf8'));
    return raw.games || [];
  } catch {
    return [];
  }
})();

type Group = { title: string; note?: string; links: [string, string][] };

export default function SitemapPage() {
  const groups: Group[] = [
    {
      title: 'Launches',
      note: `${ROWS.length} launches, each with the platform score that placed it.`,
      links: [
        ['/latest/', 'Latest launches'],
        ['/rankings/', 'Full ranking'],
        ['/top/', 'Top by traction'],
        ['/tiers/', 'Tiers S to D'],
        ['/category/', 'Every category'],
        ['/month/', 'By month'],
        ['/from/', 'By source'],
        ['/use/', 'By use case'],
        ['/site/', 'Browse all launches'],
      ],
    },
    {
      title: 'Categories',
      links: CATS.map(([slug, name]) => [`/category/${slug}/`, name] as [string, string]),
    },
    {
      title: 'Months',
      note: 'One page per launch month, newest first.',
      links: MONTHS.slice(0, 12).map((m) => [`/month/${m}/`, m] as [string, string]),
    },
    {
      title: 'Games',
      note: `${GAMES.length} browser games, all built to run on a phone with no download.`,
      links: [
        ['/games/', 'All games'],
        ['/play/', 'Games built here'],
        ['/play/neon-coast/', 'Neon Coast'],
        ['/play/eternity/', 'Project Eternity'],
      ],
    },
    {
      title: 'Tools',
      note: `${TOOLS.length} tools that run in the tab.`,
      links: [
        ['/tools/', 'Every tool'],
        ...TOOLS.slice(0, 10).map((t) => [`/tools/${t.slug}/`, t.name] as [string, string]),
      ],
    },
    {
      title: 'AI',
      links: [
        ['/ai/', 'AI tool guides'],
        ['/ai-pricing/', 'Model prices'],
        ['/ai-news/', 'AI news'],
        ['/apis/', 'Free APIs'],
        ['/apis/free-no-signup/', 'APIs with no signup'],
        ['/repos/', 'GitHub repos'],
      ],
    },
    {
      title: 'News and cricket',
      links: [
        ['/news/', 'News desk'],
        ['/cricket/', 'Cricket scores'],
        ['/latest/?range=week', 'This week'],
        ['/feed.xml', 'RSS feed'],
      ],
    },
    {
      title: 'The site',
      links: [
        ['/', 'Home'],
        ['/about/', 'About'],
        ['/contact/', 'Contact'],
        ['/privacy-policy/', 'Privacy'],
        ['/terms/', 'Terms'],
        ['/submit/', 'Submit a launch'],
        ['/sitemap.xml', 'XML sitemap for search engines'],
        ['/robots.txt', 'robots.txt'],
      ],
    },
  ];

  return (
    <Shell active="/sitemap/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Sitemap']]} />
      <Eyebrow>Sitemap</Eyebrow>
      <H1>Everything on the site, in one place.</H1>
      <Lede>
        {ROWS.length} launches, {TOOLS.length} tools, {GAMES.length} games, the AI guides, the news desk and the free API
        list. Every section below is a page you can open. Search engines read the XML version at{' '}
        <Link href="/sitemap.xml" className="underline decoration-line underline-offset-2 hover:text-accent">
          /sitemap.xml
        </Link>
        , which lists every URL with the date it last changed.
      </Lede>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {groups.map((g) => (
          <section key={g.title} className="rounded-[18px] border border-line bg-surf p-5">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-dim">{g.title}</h2>
            {g.note ? <p className="mt-1.5 text-[12px] leading-snug text-mut">{g.note}</p> : null}
            <ul className="mt-3 space-y-1.5">
              {g.links.map(([href, label]) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-[13px] text-txt underline decoration-line underline-offset-2 hover:text-accent"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Note>
        Launch pages, tool pages, API pages and day pages all appear in the XML sitemap too, so anything you can reach from
        here is also reachable for a crawler. Last data update: {UPDATED || 'not recorded'}.
      </Note>
    </Shell>
  );
}
