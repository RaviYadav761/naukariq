'use client';

import { useEffect, useState } from 'react';

export default function HeroSearch({ count }: { count: number }) {
  // Phones get a short placeholder so it never gets cut off at 360px.
  const [placeholder, setPlaceholder] = useState('Search launches');

  useEffect(() => {
    const set = () => {
      setPlaceholder(
        window.innerWidth < 640 ? 'Search launches' : `Search ${count} launches by name, category or date`,
      );
    };
    set();
    window.addEventListener('resize', set);
    return () => window.removeEventListener('resize', set);
  }, [count]);

  return (
    <form action="/search/" method="get" role="search" className="mt-5 flex flex-col gap-2 sm:flex-row">
      <input
        type="search"
        name="q"
        placeholder={placeholder}
        aria-label={`Search ${count} launches by name, category or date`}
        className="min-w-0 flex-1 rounded-xl border border-line bg-surf px-4 py-3 text-[13px] text-txt placeholder:text-dim focus:border-ink focus:outline-none"
      />
      <button
        type="submit"
        className="shrink-0 rounded-xl bg-ink px-5 py-3 text-[13px] font-semibold text-onink hover:opacity-90 sm:w-auto"
      >
        Search
      </button>
    </form>
  );
}
