'use client';

import { useEffect, useRef, useState } from 'react';

// Icons come from our own /favicons/ folder, filled by scripts/fetch-favicons.mjs from each
// launch's domain. Nothing is requested from google.com when the page loads, so the icons
// still show on a network where google.com is blocked.
//
// The image is revealed only once it has actually decoded, so a launch without an icon shows
// its letter tile instead of a broken-image glyph. A server-rendered <img> can finish loading
// before React hydrates (then onLoad never fires), so the mount check looks at img.complete.
export default function Favicon({ slug, name }: { slug: string; name: string }) {
  const img = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const letter = (name || '?').trim().charAt(0).toUpperCase();

  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth > 0) setLoaded(true);
  }, []);

  return (
    <span className="relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-surf2 text-[13px] font-bold text-mut">
      {letter}
      {slug ? (
        <img
          ref={img}
          src={`/favicons/${slug}.png`}
          alt=""
          width={32}
          height={32}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(false)}
          className={`absolute inset-0 h-8 w-8 object-contain transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : null}
    </span>
  );
}
