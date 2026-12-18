'use client';

import { useEffect, useRef, useState } from 'react';

const CATS = [
  ['ai', 'AI'],
  ['design', 'Design'],
  ['dev', 'Dev tools'],
  ['video', 'Video'],
  ['productivity', 'Productivity'],
  ['security', 'Security'],
  ['hardware', 'Hardware & robotics'],
  ['other', 'Other'],
];

const field =
  'mt-1 w-full rounded-xl border border-line bg-surf px-3 py-2 text-[13.5px] text-txt outline-none focus:border-ink';

const subject = 'NaukriQ launch submission';

export default function SubmitForm({ recipient }: { recipient: string }) {
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<{ body: string; href: string } | null>(null);
  const [copyStatus, setCopyStatus] = useState('');
  const [taglineLength, setTaglineLength] = useState(0);
  const draftText = useRef<HTMLTextAreaElement>(null);
  const mailto = `mailto:${recipient}?subject=${encodeURIComponent(subject)}`;

  useEffect(() => setReady(true), []);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    const category = CATS.find(([key]) => key === value('category'))?.[1] ?? 'Other';
    const items = [
      `Launch name: ${value('name')}`,
      `Website URL: ${value('url')}`,
      `Description: ${value('tagline')}`,
      `Category: ${category}`,
    ];
    if (value('email')) items.push(`Reply email: ${value('email')}`);
    if (value('thread')) items.push(`Launch link: ${value('thread')}`);
    const body = items.join('\r\n').replace(/[\uD800-\uDFFF]/gu, '\uFFFD');
    const href = `${mailto}&body=${encodeURIComponent(body)}`;
    setDraft({ body, href });
    setCopyStatus('');
    window.location.href = href;
  }

  async function copyDetails() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft.body);
      setCopyStatus('Details copied. Paste them into your email and press Send.');
    } catch {
      draftText.current?.focus();
      draftText.current?.select();
      setCopyStatus('Details selected. Copy them and paste them into your email.');
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-[13.5px] leading-relaxed text-mut">
        This form prepares an email. It does not send it. You will need to press Send in your email app.
      </p>
      <form onSubmit={onSubmit}>
        <fieldset disabled={!ready} className="min-w-0 space-y-3">
          <div>
            <label htmlFor="name" className="text-[12.5px] font-semibold text-txt">Launch name *</label>
            <input id="name" name="name" required pattern={'.*\\S.*'} maxLength={90} className={field} placeholder="e.g. Haraka" />
          </div>
          <div>
            <label htmlFor="url" className="text-[12.5px] font-semibold text-txt">Website URL *</label>
            <input id="url" name="url" required type="url" maxLength={300} className={field} placeholder="e.g. https://example.com" />
          </div>
          <div>
            <label htmlFor="tagline" className="text-[12.5px] font-semibold text-txt">One line about it *</label>
            <input id="tagline" name="tagline" required pattern={'.*\\S.*'} maxLength={80} className={field} placeholder="e.g. A mail server in TypeScript" onChange={(e) => setTaglineLength(e.target.value.length)} />
            <p className="mt-1 text-[11px] text-dim">Up to 80 characters. Say what it is, not what it will change the world into. <span className="num">{taglineLength}/80</span></p>
          </div>
          <div>
            <label htmlFor="category" className="text-[12.5px] font-semibold text-txt">Category *</label>
            <select id="category" name="category" required className={field} defaultValue="">
              <option value="" disabled>Select a category</option>
              {CATS.map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="email" className="text-[12.5px] font-semibold text-txt">Your email</label>
            <input id="email" name="email" type="email" maxLength={200} className={field} placeholder="you@example.com" />
            <p className="mt-1 text-[11px] text-dim">Optional, if you want a reply at a different email address. Never published.</p>
          </div>
          <div>
            <label htmlFor="thread" className="text-[12.5px] font-semibold text-txt">Where it launched</label>
            <input id="thread" name="thread" type="url" maxLength={300} className={field} placeholder="e.g. https://news.ycombinator.com/item?id=..." />
            <p className="mt-1 text-[11px] text-dim">Optional. A Show HN, Launch HN, Lobsters or Product Hunt link helps us place it.</p>
          </div>

          <div className="sticky bottom-16 z-10 -mx-1 bg-bg/95 px-1 py-2 backdrop-blur sm:static sm:bg-transparent sm:p-0">
            <button
              type="submit"
              className="w-full rounded-xl bg-ink px-4 py-3 text-[13px] font-semibold text-onink hover:opacity-90 disabled:opacity-60 sm:w-auto sm:py-2.5 sm:text-[12.5px]"
            >
              Open email draft
            </button>
          </div>
        </fieldset>
      </form>
      <noscript>
        <p className="text-[13.5px] leading-relaxed text-mut">
          To submit without JavaScript, email the launch name, website URL, a one-line description and category.
          Include a launch link if you have one.
        </p>
      </noscript>
      {draft && (
        <div className="space-y-2 rounded-2xl border border-line bg-surf p-4">
          <p role="status" className="text-[13.5px] leading-relaxed text-mut">
            Nothing has been sent. Press Send in your email app, or copy the details into your own email if the app did not open.
          </p>
          <p className="text-[12.5px] text-mut">Subject: {subject}</p>
          <label htmlFor="submission-details" className="text-[12.5px] font-semibold text-txt">Email details</label>
          <textarea id="submission-details" ref={draftText} readOnly value={draft.body} rows={6} className={field} />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={copyDetails} className="rounded-xl border border-line px-3 py-2 text-[12.5px] font-semibold text-txt">
              Copy details
            </button>
            <a href={draft.href} className="text-[12.5px] text-txt underline decoration-line underline-offset-2">Try opening the draft again</a>
          </div>
          <p role="status" className="text-[12.5px] text-mut">{copyStatus}</p>
        </div>
      )}
      <p className="text-[12.5px] leading-relaxed text-mut">
        You can also email us directly at{' '}
        <a href={mailto} className="whitespace-nowrap text-txt underline decoration-line underline-offset-2">{recipient}</a>.
      </p>
    </div>
  );
}
