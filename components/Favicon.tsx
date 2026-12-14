'use client';

import { useState } from 'react';

// Icons come from our own /favicons/ folder, filled by scripts/fetch-favicons.mjs from each
// launch's domain. Nothing is requested from google.com when the page loads, so the icons
// still show on a network where google.com is blocked.
//
// The image stays invisible until it has actually decoded (onLoad), so a launch without an
// icon shows its letter tile instead of a broken-image glyph.
export default function Favicon({ slug, name }: { slug: string; name: string }) {
  const [loaded, setLoaded] = useState(false);
  const letter = (name || '?').trim().charAt(0).toUpperCase();
  return (
    <span className="relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-surf2 text-[13px] font-bold text-mut">
      {letter}
      {slug ? (
        <img
          src={`/favicons/${slug}.png`}
          alt=""
          width={32}
          height={32}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          className={`absolute inset-0 h-8 w-8 object-contain transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : null}
    </span>
  );
}
