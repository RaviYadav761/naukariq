// One line-icon per tool, same 24-unit grid, 1.6 stroke, so the grid reads as a set.
const PATHS: Record<string, React.ReactNode> = {
  calculator: (<><rect x="4" y="3" width="16" height="18" rx="2.5" /><path d="M8 7h8" /><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h.01M12 18.5h.01M16 18.5h.01" /></>),
  'image-to-pdf': (<><rect x="3" y="4" width="11" height="9" rx="1.6" /><path d="m3 11 3-3 3 3 2-2 3 3" /><circle cx="10" cy="7" r="1" /><path d="M17 8h4v12H9v-3" /><path d="M11 14h4M11 17h3" /></>),
  books: (<><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z" /><path d="M4 18.5V5.5" /><path d="M8 7.5h7M8 11h5" /></>),
  percentage: (<><circle cx="7.5" cy="7.5" r="2.5" /><circle cx="16.5" cy="16.5" r="2.5" /><path d="M19 5 5 19" /></>),
  'age-calculator': (<><rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M3 9.5h18M8 3v3M16 3v3" /><path d="M12 13v2.5l1.8 1.2" /></>),
  'unit-converter': (<><path d="M4 8h13l-3-3M20 16H7l3 3" /><path d="M4 12h16" /></>),
  'qr-code': (<><rect x="3.5" y="3.5" width="6" height="6" rx="1" /><rect x="14.5" y="3.5" width="6" height="6" rx="1" /><rect x="3.5" y="14.5" width="6" height="6" rx="1" /><path d="M14.5 14.5h2.5v2.5h-2.5zM20.5 20.5h-1M20.5 14.5v1M14.5 20.5h1" /></>),
  'word-counter': (<><path d="M4 6h16M4 11h16M4 16h9" /><path d="M17 19.5 20.5 15" /></>),
  'password-generator': (<><circle cx="8" cy="12" r="4" /><path d="M12 12h9M18 12v3M15.5 12v2.5" /></>),
  'text-case': (<><path d="M3 18 7 6l4 12M4.6 14h4.8" /><path d="M21 18v-5.5a2.5 2.5 0 0 0-5 0M21 15h-3.2a1.6 1.6 0 0 0 0 3.2H21" /></>),
  'json-formatter': (<><path d="M8 3.5C5.5 3.5 5 5 5 7v2.5c0 1.5-.8 2.5-2 2.5 1.2 0 2 1 2 2.5V17c0 2 .5 3.5 3 3.5" /><path d="M16 3.5c2.5 0 3 1.5 3 3.5v2.5c0 1.5.8 2.5 2 2.5-1.2 0-2 1-2 2.5V17c0 2-.5 3.5-3 3.5" /></>),
  'base64': (<><circle cx="7" cy="12" r="2.2" /><circle cx="17" cy="8" r="2.2" /><circle cx="17" cy="16" r="2.2" /><path d="M9 11 15 8.8M9 13l6 2.2" /></>),
  'url-encode': (<><path d="M10 13.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5L11 7.5" /><path d="M14 10.5a3.5 3.5 0 0 0-5 0L6.5 13a3.5 3.5 0 0 0 5 5L13 16.5" /></>),
  'timestamp-converter': (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  'color-picker': (<><path d="M12 3.5s6 6.2 6 10a6 6 0 0 1-12 0c0-3.8 6-10 6-10Z" /><path d="M9 14a3 3 0 0 0 3 3" /></>),
  'hash-generator': (<><path d="M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h15M3.5 15h15" /></>),
  'lorem-ipsum': (<><path d="M4 6h16M4 10.5h16M4 15h16M4 19.5h9" /></>),
  'random-number': (<><rect x="3.5" y="3.5" width="17" height="17" rx="3.5" /><circle cx="8.5" cy="8.5" r="1.3" /><circle cx="15.5" cy="15.5" r="1.3" /><circle cx="12" cy="12" r="1.3" /></>),
  'emi-calculator': (<><path d="M3 9.5 12 4l9 5.5" /><path d="M5.5 11v7M10 11v7M14 11v7M18.5 11v7" /><path d="M3.5 20.5h17" /></>),
  'gst-calculator': (<><path d="M6 18 18 6" /><circle cx="7.5" cy="7.5" r="2.3" /><circle cx="16.5" cy="16.5" r="2.3" /><path d="M4 20.5h16" /></>),
  'percentage-change': (<><path d="M4 16.5 9 11l3.5 3.5L20 7" /><path d="M15 7h5v5" /></>),
  'date-difference': (<><rect x="3" y="5" width="8.5" height="8.5" rx="2" /><rect x="12.5" y="10.5" width="8.5" height="8.5" rx="2" /><path d="M5.5 3v2M8.5 3v2M15 8.5v-2M18 8.5v-2" /></>),
  'timezone-converter': (<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17" /><path d="M12 3.5c2.5 2.4 3.8 5.4 3.8 8.5S14.5 18.1 12 20.5c-2.5-2.4-3.8-5.4-3.8-8.5S9.5 5.9 12 3.5Z" /></>),
  'slug-generator': (<><path d="M4 12h6M14 12h6" /><path d="M9 8.5h2.5a3.5 3.5 0 0 1 0 7H9" /><path d="M15 8.5h-2.5" /><path d="M6 16.5 9 20" /></>),
  'character-counter': (<><path d="M4 18V8h3.5a2.5 2.5 0 0 1 0 5H4" /><path d="M12 18v-5.5a2.5 2.5 0 0 1 5 0V18M12 15h5" /><path d="M19 18h1.5" /></>),
  'csv-to-json': (<><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M3 9.5h18M9 9.5V20M15 9.5V20" /><path d="M3 15h18" /></>),
  'markdown-preview': (<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M6.5 15V9l2.5 3 2.5-3v6" /><path d="M16 9v6M14 13l2 2 2-2" /></>),
  'password-strength': (<><path d="M12 3.5 19 6v5.5c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6z" /><path d="m9 12 2.2 2.2L15.5 10" /></>),
  'image-compress': (<><rect x="3" y="4.5" width="18" height="15" rx="2.5" /><path d="m3 15 4-4 3.5 3.5L14 11l4 4" /><path d="M9.5 12.5 7 10M14.5 12.5 17 10" /></>),
  'image-resize': (<><rect x="3" y="3" width="12" height="12" rx="2" /><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M15 15h6M18 12v6" /></>),
  'jpg-to-png': (<><rect x="3" y="5" width="8" height="8" rx="1.6" /><rect x="13" y="11" width="8" height="8" rx="1.6" /><path d="M12 9.5 13 12M12 9.5 11 12" /></>),
  'png-to-jpg': (<><rect x="3" y="11" width="8" height="8" rx="1.6" /><rect x="13" y="5" width="8" height="8" rx="1.6" /><path d="M11 12.5 12 11M11 12.5 13 12" /></>),
  'youtube-thumbnail': (<><rect x="2.5" y="5.5" width="19" height="13" rx="3.5" /><path d="m10.5 9.5 4.5 2.5-4.5 2.5z" /></>),
  'youtube-timestamp': (<><rect x="2.5" y="4" width="15" height="11" rx="3" /><path d="m8 7.5 3.5 2-3.5 2z" /><circle cx="18" cy="17.5" r="3.5" /><path d="M18 16v1.6l1.2.8" /></>),
  'youtube-transcript': (<><rect x="2.5" y="4" width="19" height="13" rx="3" /><path d="m10 8 4 2.5-4 2.5z" /><path d="M6 20h12" /></>),
  'youtube-downloader': (<><rect x="2.5" y="4" width="19" height="13" rx="3" /><path d="M12 7.5v6M9.5 11 12 13.5 14.5 11" /></>),
  'youtube-tags': (<><path d="M3.5 12.5V5.5a2 2 0 0 1 2-2h7l8 8a2 2 0 0 1 0 2.8l-5.7 5.7a2 2 0 0 1-2.8 0z" /><circle cx="8.5" cy="8.5" r="1.4" /></>),
  'pdf-merge': (<><path d="M6 3.5h7l4 4V13" /><path d="M13 3.5V8h4" /><path d="M6 3.5A1.5 1.5 0 0 0 4.5 5v14A1.5 1.5 0 0 0 6 20.5h5" /><path d="M15 16h6M18 13l3 3-3 3" /></>),
  'pdf-split': (<><path d="M6 3.5h7l4 4V12" /><path d="M13 3.5V8h4" /><path d="M6 3.5A1.5 1.5 0 0 0 4.5 5v14A1.5 1.5 0 0 0 6 20.5h5" /><path d="M21 16h-6M18 13l-3 3 3 3" /></>),
  'pdf-to-text': (<><path d="M6 3.5h7l4 4V14" /><path d="M13 3.5V8h4" /><path d="M6 3.5A1.5 1.5 0 0 0 4.5 5v14A1.5 1.5 0 0 0 6 20.5h5" /><path d="M14 17h7M14 20h5" /></>),
  'word-to-pdf': (<><path d="M6 3.5h7l4 4v6" /><path d="M13 3.5V8h4" /><path d="M6 3.5A1.5 1.5 0 0 0 4.5 5v14A1.5 1.5 0 0 0 6 20.5h4" /><path d="m13 14 1.5 5 2-3.5 2 3.5 1.5-5" /></>),
  'qr-scanner': (<><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" /><path d="M4 12h16" /></>),
};

export default function ToolIcon({ slug, className = 'h-6 w-6' }: { slug: string; className?: string }) {
  const d = PATHS[slug];
  if (!d) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
        <path d="M9 15 12 9l3 6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {d}
    </svg>
  );
}
