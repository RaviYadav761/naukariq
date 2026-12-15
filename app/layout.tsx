import type { Metadata } from 'next';
import { Inter, Instrument_Serif, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { SITE_CONFIG } from '@/lib/site-config';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { ADS, adsLoaded } from '@/lib/ads';
import VisitCounter from '@/components/VisitCounter';
import SlashFocus from '@/components/SlashFocus';

// Three faces, three jobs, and no overlap between them:
//   Instrument Serif  display only (h1, h2, the wordmark)
//   Inter             everything that is read
//   IBM Plex Mono     numbers, ranks, dates and data columns, nothing else
const inter = Inter({ subsets: ['latin'], variable: '--ff-inter', display: 'swap', weight: ['400', '500', '600', '700'] });
const display = Instrument_Serif({ subsets: ['latin'], variable: '--ff-display', display: 'swap', weight: ['400'], style: ['normal', 'italic'] });
const mono = IBM_Plex_Mono({ subsets: ['latin'], variable: '--ff-mono', display: 'swap', weight: ['400', '500'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://naukriq.me'),
  title: { default: SITE_CONFIG.title, template: '%s' },
  description: SITE_CONFIG.meta_description,
  alternates: { canonical: '/', types: { 'application/rss+xml': '/feed.xml' } },
  openGraph: {
    type: 'website',
    siteName: 'NaukriQ',
    url: '/',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'NaukriQ: new launches, ranked by traction' }],
  },
  twitter: { card: 'summary_large_image', images: ['/og-image.png'] },
  other: { 'theme-color': '#F7F6F0' },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/brand/naukriq-mark-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
    shortcut: ['/favicon.ico'],
  },
};

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F7F6F0' },
    { media: '(prefers-color-scheme: dark)', color: '#121210' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script
          // Applies the saved theme before the first paint so there is no light flash.
          dangerouslySetInnerHTML={{
            __html: "try{if(localStorage.getItem('nq_theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}",
          }}
        />
        {/* Scroll-reveal hides elements until JS adds .is-in. Without JS they stay visible. */}
        <noscript>
          <style>{'.reveal{opacity:1!important;transform:none!important}'}</style>
        </noscript>
        {/* AdSense loader. A plain <script> rather than next/script: next/script tags the tag it
            injects with data-nscript, and AdSense rejects that attribute. This way the loader is
            in the static HTML exactly as AdSense documents it. */}
        {adsLoaded ? (
          <script
            async
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS.client}`}
          />
        ) : null}
      </head>
      <body className="bg-bg text-txt antialiased">
        {children}
        <VisitCounter />
        <SlashFocus />
        {/* Vercel Web Analytics and Speed Insights: cookieless page views and
            real-user Core Web Vitals, served by the host itself. Both are on the
            free tier; nothing here calls a paid product. */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
