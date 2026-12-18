import fs from 'node:fs';
import path from 'node:path';
import Link from 'next/link';
import { ORDER, sourceLabel } from '@/lib/data';

/**
 * The homepage strip: eight launch homepages from this directory.
 *
 * Each tile shows only the top of the launch's own screenshot - the hero band
 * where the product's name and first visual sit - instead of the whole page
 * squeezed into a thumbnail, which reads as a smear at this size. The list of
 * eight comes from data/hero-picks.json: the top of the traction order, minus
 * the launches whose screenshot is a near-empty page with nothing to look at.
 */
const PICKS: string[] = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data/hero-picks.json'), 'utf8'));
  } catch {
    return [];
  }
})();

export default function HeroClip() {
  const bySlug = new Map(ORDER.map((r) => [r.slug, r]));
  const eight = PICKS.map((s) => bySlug.get(s)).filter((r): r is NonNullable<typeof r> => Boolean(r));
  return (
    <figure className="mt-10 overflow-hidden rounded-[22px] border border-line bg-surf p-3 sm:p-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {eight.map((r) => (
          <Link
            key={r.slug}
            href={`/site/${r.slug}/`}
            className="group relative block overflow-hidden rounded-[14px] border border-line/70 bg-surf2"
            aria-label={`${r.name}: open its page`}
          >
            {/* height 210% keeps the top ~45% of the screenshot in frame */}
            <img
              src={`/shots-w/${r.slug}.webp`}
              srcSet={`/shots-w/${r.slug}-400.webp 400w, /shots-w/${r.slug}-600.webp 600w, /shots-w/${r.slug}.webp 760w`}
              sizes="(max-width: 640px) 46vw, 22vw"
              alt={`${r.name} homepage, top of the page`}
              loading="lazy"
              decoding="async"
              className="absolute inset-x-0 top-0 h-[210%] w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
            <span className="block aspect-[3/2] w-full" aria-hidden />
            <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-2.5 pb-2 pt-8">
              <span className="min-w-0 truncate text-[11px] font-semibold text-white">{r.name}</span>
              <span className="shrink-0 rounded-full bg-white/85 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.06em] text-ink">
                {sourceLabel(r.source)}
              </span>
            </span>
          </Link>
        ))}
      </div>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2 px-1 pb-1 pt-3 text-[11.5px] text-dim">
        <span>Eight launch homepages from this directory, each one a link. Every image is the launch&rsquo;s own.</span>
        <Link href="/latest/" className="text-mut underline decoration-line2 underline-offset-2 hover:text-txt">
          Browse all {ORDER.length}
        </Link>
      </figcaption>
    </figure>
  );
}
