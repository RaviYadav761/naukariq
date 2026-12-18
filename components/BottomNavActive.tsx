'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS: [string, string][] = [
  ['/', 'Home'],
  ['/latest/', 'Latest'],
  ['/rankings/', 'Rankings'],
  ['/ai/', 'AI tools'],
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(href);
}

/** Mobile tab bar. The current tab follows the route. */
export default function BottomNavActive() {
  const pathname = usePathname() || '/';
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surf/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="flex justify-around">
        {ITEMS.map(([href, label]) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`px-4 py-3 text-[11.5px] ${active ? 'font-semibold text-txt' : 'text-mut hover:text-txt'}`}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
