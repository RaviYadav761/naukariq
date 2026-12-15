'use client';

import { useState } from 'react';

const CATS = [
  ['ai', 'AI'],
  ['design', 'Design'],
  ['dev', 'Dev tools'],
  ['video', 'Video'],
  ['productivity', 'Productivity'],
  ['security', 'Security'],
  ['other', 'Other'],
];

const field =
  'mt-1 w-full rounded-xl border border-line bg-surf px-3 py-2 text-[13.5px] text-txt outline-none focus:border-ink';

export default function SubmitForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  const [openedAt] = useState(() => Date.now());

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const body = {
      name: String(data.get('name') || '').trim(),
      url: String(data.get('url') || '').trim(),
      tagline: String(data.get('tagline') || '').trim(),
      category: String(data.get('category') || 'other'),
      email: String(data.get('email') || '').trim(),
      thread: String(data.get('thread') || '').trim(),
      trap: String(data.get('company_website') || ''),
      elapsed_ms: Date.now() - openedAt,
    };
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
      setState('done');
      form.reset();
    } catch (err) {
      setState('error');
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  if (state === 'done') {
    return (
      <div className="rounded-2xl border border-line bg-surf p-5">
        <p className="text-[14px] font-semibold text-txt">Got it.</p>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-mut">
          A person reads every submission. If your launch fits the directory, it gets added with the score its own
          platform reported - we do not estimate or invent one. Listing is free, and there is no guarantee of inclusion.
        </p>
        <p className="mt-3 text-[12.5px] text-dim">
          <a href="/latest/" className="underline decoration-line underline-offset-2">See what is already listed</a>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div>
        <label htmlFor="name" className="text-[12.5px] font-semibold text-txt">Launch name *</label>
        <input id="name" name="name" required maxLength={90} className={field} placeholder="Haraka" />
      </div>
      <div>
        <label htmlFor="url" className="text-[12.5px] font-semibold text-txt">Website URL *</label>
        <input id="url" name="url" required type="url" maxLength={300} className={field} placeholder="https://example.com" />
      </div>
      <div>
        <label htmlFor="tagline" className="text-[12.5px] font-semibold text-txt">One line about it *</label>
        <input id="tagline" name="tagline" required maxLength={80} className={field} placeholder="A mail server in TypeScript you can run in one command." />
        <p className="mt-1 text-[11px] text-dim">80 characters. What it is, not what it will change the world into.</p>
      </div>
      <div>
        <label htmlFor="category" className="text-[12.5px] font-semibold text-txt">Category *</label>
        <select id="category" name="category" required className={field} defaultValue="dev">
          {CATS.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="email" className="text-[12.5px] font-semibold text-txt">Your email</label>
        <input id="email" name="email" type="email" maxLength={200} className={field} placeholder="you@example.com" />
        <p className="mt-1 text-[11px] text-dim">Optional. Only used to reply about this submission, never published.</p>
      </div>
      <div>
        <label htmlFor="thread" className="text-[12.5px] font-semibold text-txt">Where it launched</label>
        <input id="thread" name="thread" type="url" maxLength={300} className={field} placeholder="https://news.ycombinator.com/item?id=..." />
        <p className="mt-1 text-[11px] text-dim">Optional. A Show HN, Launch HN, Lobsters or Product Hunt link helps us place it.</p>
      </div>

      {/* honeypot: real people never fill this */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="company_website">Company website</label>
        <input id="company_website" name="company_website" tabIndex={-1} autoComplete="off" />
      </div>

      <button
        type="submit"
        disabled={state === 'sending'}
        className="rounded-xl bg-ink px-4 py-2.5 text-[12.5px] font-semibold text-onink hover:opacity-90 disabled:opacity-60"
      >
        {state === 'sending' ? 'Sending...' : 'Submit for review'}
      </button>
      {state === 'error' ? <p className="text-[12.5px] text-red-600">{error}</p> : null}
      <p className="text-[11px] text-dim">
        Free, one person reviews it. We do not sell placement and we do not publish estimates.
      </p>
    </form>
  );
}
