import type { Metadata } from 'next';
import { Inter, Inter_Tight, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { SITE_CONFIG } from '@/lib/site-config';
import Script from 'next/script';
import { ADS, adsLoaded } from '@/lib/ads';
import VisitCounter from '@/components/VisitCounter';
import SlashFocus from '@/components/SlashFocus';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap', weight: ['400', '500', '600', '700', '800'] });
// Display: Inter Tight, so headlines are tight rather than merely big. Numbers get
// JetBrains Mono with tabular figures, which is the one place a mono face earns its keep.
const display = Inter_Tight({ subsets: ['latin'], variable: '--font-display', display: 'swap', weight: ['500', '600', '700'] });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap', weight: ['500'] });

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
  other: { 'theme-color': '#F4F2EC' },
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
    { media: '(prefers-color-scheme: light)', color: '#F4F2EC' },
    { media: '(prefers-color-scheme: dark)', color: '#0F0F0E' },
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
        {/* Vercel Web Analytics: cookieless page-view counts, served by the host
            itself once Web Analytics is switched on for the project. Free plan. */}
        <Script defer strategy="afterInteractive" src="/_vercel/insights/script.js" data-sdkn="naukriq-web-analytics" />
      </body>
    </html>
  );
}
