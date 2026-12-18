'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import ThemeToggle from './ThemeToggle';

export default function MobileNav({
  links,
  more = [],
  active = '',
}: {
  links: [string, string][];
  more?: [string, string][];
  active?: string;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <div className="sm:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="grid h-11 w-11 place-items-center rounded-[8px] border border-line bg-surf text-txt hover:bg-chip"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-[18px] w-[18px]">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {open && mounted ? createPortal(
        <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setOpen(false)} role="dialog" aria-modal="true">
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-0 flex h-full w-[84%] max-w-[330px] flex-col bg-surf p-4 shadow-[0_0_60px_rgba(0,0,0,0.25)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-txt">Menu</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="grid h-11 w-11 place-items-center rounded-[8px] border border-line text-txt hover:bg-chip"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-[18px] w-[18px]">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <nav className="mt-4 flex flex-col gap-1">
              {links.map(([href, label]) => {
                const on = active === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-[44px] items-center rounded-[8px] px-3 text-[14px] transition-colors ${
                      on ? 'bg-chip font-semibold text-txt' : 'text-mut hover:bg-chip hover:text-txt'
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
              {more.length ? (
                <>
                  <button
                    type="button"
                    onClick={() => setMoreOpen((v) => !v)}
                    aria-expanded={moreOpen}
                    className="mt-1 flex min-h-[44px] items-center justify-between rounded-[8px] px-3 text-[14px] text-mut hover:bg-chip hover:text-txt"
                  >
                    More
                    <span aria-hidden className={`transition-transform ${moreOpen ? 'rotate-180' : ''}`}>⌄</span>
                  </button>
                  {moreOpen
                    ? more.map(([href, label]) => (
                        <Link
                          key={href}
                          href={href}
                          onClick={() => setOpen(false)}
                          className="flex min-h-[44px] items-center rounded-[8px] pl-6 pr-3 text-[13.5px] text-mut hover:bg-chip hover:text-txt"
                        >
                          {label}
                        </Link>
                      ))
                    : null}
                </>
              ) : null}
            </nav>

            <form action="/search/" method="get" role="search" className="mt-4">
              <input
                type="search"
                name="q"
                placeholder="Search launches"
                aria-label="Search launches"
                className="field h-11 w-full"
              />
            </form>

            <div className="mt-auto flex items-center justify-between rounded-2xl bg-surf2 px-3 py-2.5">
              <span className="text-[12.5px] text-mut">Dark mode</span>
              <ThemeToggle />
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
