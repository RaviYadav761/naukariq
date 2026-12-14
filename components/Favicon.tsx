'use client';

import { useState } from 'react';

// Icons come from our own /favicons/ folder, filled by scripts/fetch-favicons.mjs at build
// time from each launch's domain. Nothing is requested from google.com when the page loads,
// so the icons still show on a network where google.com is blocked.
export default function Favicon({ slug, name }: { slug: string; name: string }) {
  const [failed, setFailed] = useState(false);
  const letter = (name || '?').trim().charAt(0).toUpperCase();
  return (
    <span className="relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-surf2 text-[13px] font-bold text-mut">
      {letter}
      {!failed && slug ? (
        <img
          src={`/favicons/${slug}.png`}
          alt=""
          width={32}
          height={32}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-8 w-8 object-contain"
        />
      ) : null}
    </span>
  );
}
