import type { Metadata } from 'next';
import './globals.css';
import { SITE_CONFIG } from '@/lib/site-config';

export const metadata: Metadata = {
  metadataBase: new URL('https://naukriq.me'),
  title: { default: SITE_CONFIG.title, template: '%s' },
  description: SITE_CONFIG.meta_description,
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
