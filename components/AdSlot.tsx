'use client';

import { useEffect } from 'react';
import { ADS, slotId } from '@/lib/ads';

type Props = {
  slot: string;
  label?: string;
  minHeight?: number;
  className?: string;
};

// One reserved box per placement. The box keeps its height whether or not an ad
// fills it, so turning ads on cannot shift the page under the reader.
export default function AdSlot({ slot, label = 'Advertisement', minHeight = 250, className = '' }: Props) {
  const id = slotId(slot);
  const live = ADS.enabled && !!id;
  const show = live || ADS.preview;

  useEffect(() => {
    if (!live) return;
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      w.adsbygoogle = w.adsbygoogle || [];
      w.adsbygoogle.push({});
    } catch {
      /* ad code not ready yet: the box simply stays empty */
    }
  }, [live]);

  if (!show) return null;

  return (
    <div className={`my-6 ${className}`}>
      <p className="mb-1.5 text-[9.5px] uppercase tracking-[0.14em] text-dim">{label}</p>
      <div
        className="flex items-center justify-center overflow-hidden rounded-2xl border border-line bg-surf2"
        style={{ minHeight }}
      >
        {live ? (
          <ins
            className="adsbygoogle block w-full"
            style={{ display: 'block' }}
            data-ad-client={ADS.client}
            data-ad-slot={id}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        ) : (
          <span className="px-4 text-center text-[11.5px] text-dim">
            Ad slot &quot;{slot}&quot; reserved &middot; {minHeight}px &middot; hidden until AdSense approves the site
          </span>
        )}
      </div>
    </div>
  );
}
