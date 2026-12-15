import Link from 'next/link';
import type { Metadata } from 'next';
import { TODAY, prettyDate } from '@/lib/data';
import { Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Privacy policy | NaukriQ',
  description: 'What naukriq.me and the NaukriQ Chrome extension collect, what they never read, which third parties are involved, and how to ask for deletion.',
  alternates: { canonical: '/privacy-policy/', types: { 'application/rss+xml': '/feed.xml' } },
};

const SITE: [string, string][] = [
  [
    'What this site collects',
    'naukriq.me is a static site with no accounts and no login. Three things are measured or kept, and nothing else.',
  ],
  [
    'Page views',
    "The site counts page views with the host's own analytics (Vercel Web Analytics): no cookies and no identifier stored on your device. What is recorded is the page address, the referring domain, the country and the browser type, in aggregate. It is not used to build a profile and it is not sold.",
  ],
  [
    'An anonymous visit counter',
    'One small request adds one to a single anonymous total for the whole site. It counts once per browser session, sends no identifier, and a blocked or offline request is simply not counted, so the total is approximate.',
  ],
  [
    'What is stored in your browser',
    "Two things, on your own device: your light or dark theme choice, and the launches you star. Both live in local storage, neither is sent anywhere, and clearing your browser storage removes them.",
  ],
  [
    'Advertising',
    'This site is supported by advertising served by Google. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this site and other sites. You can opt out of personalised advertising in Google\'s Ads Settings, and opt out of third-party vendors\' use of cookies at aboutads.info. Opting out does not remove ads; it makes them non-personalised.',
  ],
  [
    'Server logs',
    "Like any web host, Vercel records the requests needed to deliver a page: the address, the time and the browser's user agent. Those logs are not used to build profiles and are not sold.",
  ],
  [
    'If you submit a launch',
    'The form asks for a launch name, URL, one line about it, a category, an optional email and an optional launch link. It is used to review the submission and to reply to you if needed, and your email is never published. Submissions are not stored on this site: they are emailed to the site owner through Formsubmit, a form-to-email service, so Formsubmit processes the details on the way through.',
  ],
];

const EXTENSION: [string, string][] = [
  [
    'What the extension reads',
    'The NaukriQ Chrome extension reads one public file: the launch feed at https://naukriq.me/feed.xml, the same feed any reader or feed app can open. It uses it to show the newest launches in the extension.',
  ],
  [
    'What it never reads',
    'It does not read your browsing history, the pages you have open, the content of other websites, your bookmarks, your downloads, or anything you type into a form on any site. The only typing it sees is what you type into its own search box. It does not inject scripts into other sites and it does not change pages you visit.',
  ],
  [
    'What it stores',
    'It keeps the last successfully fetched launch entries in chrome.storage.local, so the popup opens with content even before the feed loads: the title, category, description and date of each launch, plus its same-site path on naukriq.me, and the timestamp of the last successful fetch. Each successful fetch replaces that copy. Removing the extension deletes it. There is no account and no identifier, and it keeps no history of what you clicked.',
  ],
  [
    'What you type in the popup',
    'The popup has its own search box. What you type there is used in memory to filter the list you are looking at; it is not saved and not sent anywhere. No other typing or keystroke is read, on any page.',
  ],
  [
    'When it fetches',
    'The popup makes a plain GET to https://naukriq.me/feed.xml and nothing else: no cookies, no credentials, no other address. It fetches on first open, when the cached copy is more than 5 minutes old, or when you press Refresh. Links you click in the popup go to naukriq.me with fixed campaign tags added; there is no query string or user id tied to you.',
  ],
  [
    'What it sends',
    'Requests for the public feed file, and nothing else. No analytics of its own, no advertising identifier, and nothing about your browsing.',
  ],
  [
    'Permissions',
    'The permissions shown when you install it are what it actually uses: access to the feed address. If a future version needs more, this page and the store listing will say so before it ships.',
  ],
];

const THIRD_PARTIES: [string, string, string][] = [
  ['Vercel', 'Hosting and page-view analytics', 'vercel.com/legal/privacy-policy'],
  ['Google AdSense', 'Advertising, including cookies for ad personalisation', 'policies.google.com/technologies/ads'],
  ['Formsubmit', 'Delivers launch submissions as email', 'formsubmit.co'],
  ['Abacus', 'The anonymous visit counter', 'abacus.jasoncameron.net'],
];

export default function PrivacyPolicy() {
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Privacy policy']]} />
      <Eyebrow>Privacy</Eyebrow>
      <H1>Privacy policy.</H1>
      <Lede>
        Short version: naukriq.me has no accounts. It counts page views without cookies, keeps two small preferences in
        your browser, and shows ads from Google. The Chrome extension reads only the public launch feed on naukriq.me and
        nothing about your browsing.
      </Lede>
      <p className="mt-3 text-[12px] text-dim">Last updated {prettyDate(TODAY)}.</p>

      <h2 className="mt-7 mb-2 text-[17px] font-semibold">The website</h2>
      {SITE.map(([h, p]) => (
        <div key={h}>
          <h3 className="mt-5 mb-1.5 text-[14px] font-semibold text-txt">{h}</h3>
          <p className="text-[13.5px] leading-relaxed text-mut">{p}</p>
        </div>
      ))}

      <h2 className="mt-8 mb-2 text-[17px] font-semibold">The Chrome extension</h2>
      <p className="text-[13.5px] leading-relaxed text-mut">
        The extension is a reader for the launch feed. This is exactly what it does and does not do.
      </p>
      {EXTENSION.map(([h, p]) => (
        <div key={h}>
          <h3 className="mt-5 mb-1.5 text-[14px] font-semibold text-txt">{h}</h3>
          <p className="text-[13.5px] leading-relaxed text-mut">{p}</p>
        </div>
      ))}

      <h2 className="mt-8 mb-2 text-[17px] font-semibold">Who else is involved</h2>
      <div className="overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-left text-[12.5px]">
          <thead className="bg-surf2 text-[10px] uppercase tracking-wide text-dim">
            <tr>
              <th className="px-3 py-2">Service</th>
              <th className="px-3 py-2">What it does here</th>
              <th className="px-3 py-2">Policy</th>
            </tr>
          </thead>
          <tbody>
            {THIRD_PARTIES.map(([name, role, policy]) => (
              <tr key={name} className="border-t border-line bg-surf">
                <td className="px-3 py-2 font-medium text-txt">{name}</td>
                <td className="px-3 py-2 text-mut">{role}</td>
                <td className="px-3 py-2">
                  <a href={`https://${policy}`} rel="nofollow noopener" target="_blank" className="text-mut underline decoration-line underline-offset-2 hover:text-txt">
                    {policy}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 mb-2 text-[17px] font-semibold">Contact, and asking for deletion</h2>
      <p className="text-[13.5px] leading-relaxed text-mut">
        There is no account to delete, so there is no profile held about you. If you sent a launch submission and want it
        removed, or you want a listing taken down, use the{' '}
        <Link href="/submit/" className="text-txt underline decoration-line underline-offset-2">submit form</Link> and say
        what should be removed, or write on the thread where the launch was announced. Requests are acted on, and the
        listing or the submission is deleted without argument.
      </p>
      <p className="mt-3 text-[13.5px] leading-relaxed text-mut">
        For anything else about data, the same route reaches the site owner:{' '}
        <Link href="/contact/" className="text-txt underline decoration-line underline-offset-2">the contact page</Link>.
      </p>

      <h2 className="mt-8 mb-2 text-[17px] font-semibold">Changes</h2>
      <p className="text-[13.5px] leading-relaxed text-mut">
        If this policy changes, the date at the top of this page changes with it. A change that widens what the extension
        reads or sends would be described here before the version shipping it.
      </p>
    </Shell>
  );
}
