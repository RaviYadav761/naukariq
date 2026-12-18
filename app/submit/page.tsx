import Link from 'next/link';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav } from '@/components/ui';
import SubmitForm from '@/components/SubmitForm';

// Set this to the inbox approved for publishing on the launch submission page.
const submissionEmail: string = 'raviyadavxyz93@gmail.com';

export const metadata = {
  title: 'Submit your launch | NaukriQ',
  description: 'Send a newly launched website or tool to NaukriQ for review. Free, read by a person, and listed with the score its own platform reported.',
  alternates: { canonical: '/submit/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function Submit() {
  return (
    <>
      <Nav active="/submit" />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16">
        <Crumbs items={[['/', 'NaukriQ'], ['', 'Submit a launch']]} />
        <Eyebrow>Submit</Eyebrow>
        <H1>Put a launch on the list.</H1>
        <Lede>
          Send a website or tool you launched. A person reads every submission. If it fits, it gets listed with the score
          its own platform reported - we never estimate a number or invent one. Free, and no guarantee of inclusion.
        </Lede>

        <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
          <div>
            {submissionEmail ? (
              <>
                <SubmitForm recipient={submissionEmail} />
                <noscript>
                  <p className="mt-4 rounded-2xl border border-line bg-surf p-4 text-[13.5px] leading-relaxed text-mut">
                    JavaScript is off, so the form above cannot prepare an email. Write to{' '}
                    <a href={`mailto:${submissionEmail}?subject=NaukriQ%20launch%20submission`} className="underline decoration-line underline-offset-2">
                      {submissionEmail}
                    </a>{' '}
                    with the launch name, its URL, one line about it and its category.
                  </p>
                </noscript>
              </>
            ) : (
              <p className="rounded-2xl border border-line bg-surf p-4 text-[13.5px] leading-relaxed text-mut">
                Direct submissions are temporarily unavailable. In the meantime, see the launch sources under
                &quot;Faster route&quot; or on the <Link href="/about/" className="underline decoration-line underline-offset-2">about page</Link>.
              </p>
            )}
          </div>
          <aside className="space-y-3 text-[12.5px] leading-relaxed text-mut">
            <div className="rounded-2xl border border-line bg-surf p-4">
              <p className="mb-1 font-semibold text-txt">What gets listed</p>
              <p>
                Something that shipped in the last few months, that a stranger can open and use. The traction score comes
                from the platform it launched on: Hacker News points, GitHub stars, Lobsters or toolhype buzz.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surf p-4">
              <p className="mb-1 font-semibold text-txt">What does not</p>
              <p>
                Landing pages with nothing behind them, affiliate pages, anything that needs a sales call to see, and
                reposts of something that launched months ago. We also do not sell placement.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surf p-4">
              <p className="mb-1 font-semibold text-txt">Faster route</p>
              <p>
                Post it as Show HN, Launch HN or on Lobsters and the daily build usually picks it up by itself. Details on
                the <Link href="/about/" className="underline decoration-line underline-offset-2">about page</Link>.
              </p>
            </div>
          </aside>
        </div>

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
