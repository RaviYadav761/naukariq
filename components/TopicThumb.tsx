import type { ReactNode } from 'react';

/**
 * A topic mark for the news list: a small tinted tile with a drawn glyph, so a
 * reader can tell a cricket story from a markets story before reading the
 * headline. Nothing here comes from a publisher: no hotlinked images, no
 * scraped logos, just our own colour and icon per topic.
 */
const TOPICS: Record<string, { tint: string; ink: string; icon: ReactNode }> = {
  india: {
    tint: '#FDF1E3',
    ink: '#C96A12',
    icon: (
      <>
        <path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="12" cy="10" r="2.4" fill="currentColor" />
      </>
    ),
  },
  politics: {
    tint: '#EDEDF9',
    ink: '#4B4FA8',
    icon: (
      <>
        <path d="M4 20h16M6 20V9m4 11V9m4 11V9m4 11V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M3 9l9-5 9 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </>
    ),
  },
  world: {
    tint: '#E6F3F3',
    ink: '#1F7A7A',
    icon: (
      <>
        <circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M3.8 12h16.4M12 3.8c2.6 2.4 2.6 13.6 0 16.4M12 3.8c-2.6 2.4-2.6 13.6 0 16.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </>
    ),
  },
  business: {
    tint: '#E8F3EA',
    ink: '#2F7A3E',
    icon: (
      <>
        <path d="M4 19h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="6" y="12" width="3.2" height="7" rx="1" fill="currentColor" />
        <rect x="11" y="8" width="3.2" height="11" rx="1" fill="currentColor" />
        <rect x="16" y="5" width="3.2" height="14" rx="1" fill="currentColor" />
      </>
    ),
  },
  tech: {
    tint: '#E8EEFB',
    ink: '#2A5FD0',
    icon: (
      <>
        <rect x="7" y="7" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M10 3.6v3.4M14 3.6v3.4M10 17v3.4M14 17v3.4M3.6 10H7M3.6 14H7M17 10h3.4M17 14h3.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  cricket: {
    tint: '#EFF5DC',
    ink: '#6B8E23',
    icon: (
      <>
        <path d="M5 19l9-9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M13.4 5.6l5 5-2.4 2.4-5-5z" fill="currentColor" />
        <circle cx="17.4" cy="17.4" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </>
    ),
  },
  sports: {
    tint: '#FBEDE4',
    ink: '#C2571A',
    icon: (
      <>
        <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8 5H5.5v2A3.5 3.5 0 0 0 8 10.4M16 5h2.5v2A3.5 3.5 0 0 1 16 10.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M12 13v4m-3 3h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
};

const FALLBACK = {
  tint: '#F1EEE7',
  ink: '#6B6B63',
  icon: <circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" />,
};

export default function TopicThumb({ topic, size = 44 }: { topic: string; size?: number }) {
  const t = TOPICS[topic] || FALLBACK;
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-[11px] border border-line/70"
      style={{ width: size, height: size, background: t.tint, color: t.ink }}
    >
      <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="none">
        {t.icon}
      </svg>
    </span>
  );
}
