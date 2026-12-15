'use client';

import { useEffect } from 'react';

/**
 * Press "/" anywhere to jump to the site search box, the way documentation
 * sites do. Ignored while the person is typing in a field.
 */
export default function SlashFocus() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      const tag = (t?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || t?.isContentEditable) return;
      const input = document.querySelector<HTMLInputElement>('input[type="search"], input[name="q"]');
      if (input) {
        e.preventDefault();
        input.focus();
        input.select();
      } else {
        e.preventDefault();
        window.location.href = '/search/';
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return null;
}
