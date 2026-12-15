import { affiliateLinks } from '@/lib/affiliate';

// One small, labelled partner slot. Renders nothing at all when the page has no
// filled-in affiliate link, so readers never see an empty box.
export default function AffiliateSlot({ pageKey }: { pageKey: string }) {
  const links = affiliateLinks(pageKey);
  if (!links.length) return null;
  return (
    <div className="mt-4 rounded-2xl border border-line bg-surf p-4">
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-accent">Partner link</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {links.map((l) => (
          <a
            key={l.key}
            href={l.url}
            rel="sponsored nofollow noopener"
            target="_blank"
            className="rounded-xl border border-line bg-surf2 px-3 py-1.5 text-[12.5px] text-txt hover:border-ink"
          >
            {l.cta} ↗
          </a>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-dim">This page contains affiliate links.</p>
    </div>
  );
}
