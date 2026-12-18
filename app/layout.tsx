import type { Metadata } from 'next';
import { IBM_Plex_Mono, Instrument_Serif, Inter } from 'next/font/google';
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

// Fonts are downloaded at build time and served from this domain, so the first paint
// never waits on a cross-origin stylesheet from fonts.googleapis.com.
const inter = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700'], display: 'swap', variable: '--font-inter' });
const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], display: 'swap', variable: '--font-instrument' });
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--font-plex-mono' });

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
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${instrumentSerif.variable} ${plexMono.variable}`}>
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
        {/* AdSense loader, injected after the page has loaded. The tag itself stays a plain
            script (no data-nscript, which AdSense rejects); it just arrives once the page is
            interactive instead of competing with the first paint. Auto ads still fill on the
            same visit, a couple of seconds later. */}
        {adsLoaded ? (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){var done=false;function go(){if(done)return;done=true;var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS.client}';document.head.appendChild(s);}['scroll','pointerdown','keydown','touchstart'].forEach(function(e){window.addEventListener(e,go,{once:true,passive:true});});function arm(){setTimeout(go,8000);}if(document.readyState==='complete'){arm();}else{window.addEventListener('load',arm,{once:true});}})();`,
            }}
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
