import type { Metadata } from 'next';
import { TODAY, prettyDate } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Privacy policy | NaukriQ',
  description: 'How NaukriQ handles data: what it stores in your browser, what Google advertising cookies do, and how to opt out of personalised ads.',
  alternates: { canonical: '/privacy/' },
};

export default function Privacy() {
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Privacy']]} />
      <Eyebrow>Privacy</Eyebrow>
      <H1>Privacy policy.</H1>
      <Lede>
        Short version: the site has no accounts and runs no analytics of its own. It keeps two small things in your
        browser, and ads, where they are shown, come from Google and use cookies.
      </Lede>
      <h2 className="mt-7 mb-2 text-[17px] font-semibold">Advertising</h2>
      <p className="text-[13.5px] leading-relaxed text-mut">
        This site is supported by advertising served by Google. Third-party vendors, including Google, use cookies to serve
        ads based on your prior visits to this site and to other sites on the internet. Google&apos;s use of advertising
        cookies enables it and its partners to serve ads to you based on your visits to this site and other sites.
      </p>
      <p className="mt-3 text-[13.5px] leading-relaxed text-mut">
        You can opt out of personalised advertising in{' '}
        <a href="https://www.google.com/settings/ads" rel="nofollow noopener" target="_blank" className="text-txt underline decoration-line underline-offset-2">Google&apos;s Ads Settings</a>,
        and you can opt out of third-party vendors&apos; use of cookies for personalised advertising at{' '}
        <a href="https://www.aboutads.info/choices/" rel="nofollow noopener" target="_blank" className="text-txt underline decoration-line underline-offset-2">www.aboutads.info</a>.
        Opting out does not remove ads; it makes them non-personalised.
      </p>
      {[
        ['What this site stores in your browser', "The site itself sets no cookies. Two things are kept in your browser's local storage, on your own device: your light or dark theme choice, and the launches you star in the directory. Neither is sent to us. Clearing your browser storage removes both."],
        ['What the server sees', "The site is served as plain static files. Like any web server, the host records the requests needed to deliver a page, such as the page address, the time and the browser's user agent. Those logs are not used to build profiles and are not sold or shared."],
        ['Links to other sites', "Every launch links out to the launch's own website and to the thread it was announced on. Once you follow one of those links, that site's own privacy policy applies. Outbound links are marked so they pass no ranking signal."],
        ['Data about launches', 'Listings are built from public announcements and public platform scores. No personal data is collected about visitors, and none is needed to use the site.'],
        ['Changes', `If this policy changes, the date on this page changes with it. Last updated ${prettyDate(TODAY)}.`],
      ].map(([h, p]) => (
        <div key={h}>
          <h2 className="mt-7 mb-2 text-[17px] font-semibold">{h}</h2>
          <p className="text-[13.5px] leading-relaxed text-mut">{p}</p>
        </div>
      ))}
    </Shell>
  );
}
