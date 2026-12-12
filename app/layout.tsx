import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://naukriq.me'),
  title: { default: 'NaukriQ: new launches, ranked by launch traction', template: '%s' },
  description:
    'Newly launched websites and tools, ordered by the traction each one got at launch, plus a directory of APIs with a free tier.',
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'NaukriQ', url: '/' },
  twitter: { card: 'summary_large_image' },
  other: { 'theme-color': '#0A0C10' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-bg text-txt antialiased">
        {children}
      </body>
    </html>
  );
}
