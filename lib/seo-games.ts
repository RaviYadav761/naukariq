import fs from 'node:fs';
import path from 'node:path';

// The category lists that carry at least eight real games. Each one owns a page at
// /free/<slug>/, and the same filter decides which cards that page shows.
export type SeoPage = {
  slug: string;
  label: string;
  title: string;
  description: string;
  h1: string;
  lede: string;
  sections: { h: string; p: string }[];
  faq: { q: string; a: string }[];
  filter:
    | { kind: 'category'; value: string }
    | { kind: 'terms'; values: string[] }
    | { kind: 'categories'; values: string[] }
    | { kind: 'categoryTerms'; categories: string[]; terms: string[] }
    | { kind: 'tags'; values: string[] };
};

export type Game = {
  slug: string;
  name: string;
  category: string;
  path: string;
  logo: string;
  tagline: string;
  searchTerms?: string[];
  tags?: string[];
};

export const SEO_PAGES: SeoPage[] = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'data', 'seo-pages.json'), 'utf8'),
) as SeoPage[];

export const GAMES: Game[] = (
  JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public', 'games', 'games.json'), 'utf8')) as { games: Game[] }
).games;

function termsOf(g: Game): string {
  return (g.searchTerms || []).join(' ').toLowerCase();
}

export function gamesFor(page: SeoPage): Game[] {
  const f = page.filter;
  if (f.kind === 'category') return GAMES.filter((g) => g.category === f.value);
  if (f.kind === 'terms') return GAMES.filter((g) => f.values.some((w) => termsOf(g).includes(w)));
  if (f.kind === 'categories') return GAMES.filter((g) => f.values.includes(g.category));
  if (f.kind === 'tags') return GAMES.filter((g) => (g.tags || []).some((t) => f.values.includes(t)));
  return GAMES.filter((g) => f.categories.includes(g.category) && f.terms.some((w) => termsOf(g).includes(w)));
}

/** The 19 lists with their game counts, in the order they are linked from /free/. */
export const SEO_LISTS: { href: string; label: string; count: number }[] = SEO_PAGES.map((p) => ({
  href: `/free/${p.slug}/`,
  label: p.label,
  count: gamesFor(p).length,
}));
