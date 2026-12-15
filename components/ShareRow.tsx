'use client';

import { useState } from 'react';

/** Copy-link button with the native share sheet where the browser has one. */
export default function ShareRow({ title, compact = false }: { title: string; compact?: boolean }) {
  const [done, setDone] = useState('');
  const url = typeof window === 'undefined' ? '' : window.location.href;

  // Clipboard API first, then the old execCommand route. The API rejects in more
  // cases than people expect (no permission, no user activation left after an
  // await, an in-app browser with a partial implementation), and a share button
  // that only says "copy failed" is worse than no button.
  const legacyCopy = (text: string) => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const copy = async () => {
    const url = window.location.href;
    let ok = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(url);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (!ok) ok = legacyCopy(url);
    setDone(ok ? 'Link copied' : 'Copy failed, select the address bar');
    window.setTimeout(() => setDone(''), 2500);
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url: window.location.href });
        return;
      } catch {
        /* user cancelled */
      }
    }
    void copy();
  };

  const base =
    'inline-flex items-center gap-1.5 rounded-full border border-line bg-surf px-4 py-[9px] text-[12.5px] text-mut transition-colors hover:border-line2 hover:text-txt focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg';

  return (
    <span className={compact ? 'inline-flex items-center gap-2' : 'inline-flex flex-wrap items-center gap-2'}>
      <button type="button" onClick={share} className={base} aria-label={`Share ${title}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden>
          <path d="M12 16V4m0 0L8 8m4-4 4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Share
      </button>
      <button type="button" onClick={copy} className={base} aria-label={`Copy link to ${title}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden>
          <path d="M9 9h9v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Copy link
      </button>
      <span aria-live="polite" className="text-[11.5px] text-dim">{done}</span>
      <noscript>
        <span className="text-[11.5px] text-dim">Copy the address bar to share this page.</span>
      </noscript>
    </span>
  );
}
