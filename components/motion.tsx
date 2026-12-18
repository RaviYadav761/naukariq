'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Reveal: fades and lifts its children once when they scroll into view.
 * CSS does the animation (.reveal / .is-in); this only adds the class.
 * If JS never runs, the <noscript> style in layout.tsx keeps everything visible,
 * and a 1.6s safety timer clears anything the observer missed.
 */
export function Reveal({
  children,
  delay = 0,
  className = '',
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'section' | 'li' | 'span';
}) {
  const ref = useRef<HTMLElement | null>(null);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const show = () => el.classList.add('is-in');
    if (!('IntersectionObserver' in window)) {
      show();
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            show();
            io.disconnect();
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    io.observe(el);
    timerRef.current = window.setTimeout(show, 1600);
    return () => {
      io.disconnect();
      window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={`reveal ${className}`}
      style={{ ['--d' as string]: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}

/**
 * Stage: pointer tilt for the hero panel. Writes the transform straight to the
 * node (no React re-render). Touch devices and reduced-motion users get the
 * flat panel, which is the design's default state anyway.
 */
export function Stage({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(hover: none)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(1100px) rotateY(${(px * 9).toFixed(2)}deg) rotateX(${(-py * 9).toFixed(2)}deg)`;
      });
    };
    const reset = () => {
      cancelAnimationFrame(raf);
      el.style.transform = '';
    };

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', reset);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', reset);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={`stage ${className}`}>
      {children}
    </div>
  );
}

/** A favicon that falls back to the launch's first letter, with a skeleton behind it. */
export function Mark40({
  domain,
  name,
  slug,
  size = 40,
  eager = false,
}: {
  domain: string;
  name: string;
  slug?: string;
  size?: number;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  // A favicon already cached in this build is served from this domain: one cross-origin
  // request fewer, and the tile paints on the first frame.
  const remote = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
  const local = slug ? `/favicons/${slug}.png` : '';
  const [src, setSrc] = useState(local || remote);
  const letter = (name || '?').trim().charAt(0).toUpperCase();
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-[11px] border border-line bg-surf2"
      style={{ width: size, height: size }}
    >
      <span className="text-[13px] font-bold text-dim">{letter}</span>
      {!failed ? (
        // Painted straight away rather than waiting for an onLoad callback: a cached
        // image can finish loading before React attaches the handler, and the tile
        // would then stay blank.
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => {
            if (src !== remote) setSrc(remote);
            else setFailed(true);
          }}
          className="absolute inset-0 h-full w-full object-contain p-[15%]"
        />
      ) : null}
    </span>
  );
}
