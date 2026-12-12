import Link from 'next/link';
import { API_BY_CAT, API_CATS, API_NOSIGNUP, API_ROWS, API_SIGNUP, APIS, prettyDate } from '@/lib/data';
import { BottomNav, Foot, Nav, SectionTitle } from '@/components/ui';

export const metadata = {
  title: `Free APIs by category: ${API_ROWS.length} with a free tier | NaukriQ`,
  description: `${API_ROWS.length} real APIs with a free tier, grouped by what they do: video, voice, image, text, data, maps, dev tools, finance and news. Every docs link was checked on ${prettyDate(APIS.updated)}.`,
  alternates: { canonical: '/apis/' },
};

export default function ApisHub() {
  return (
    <div className="mx-auto max-w-[920px] px-5 pb-24 pt-5 sm:px-6 md:pb-16">
      <Nav active="/apis/" />
      <p className="mb-3.5 text-[11.5px] text-dim">
        <Link href="/" className="text-mut hover:text-txt">NaukriQ</Link> / Free APIs
      </p>
      <p className="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-accent">Free APIs</p>
      <h1 className="mb-2.5 text-[30px] font-bold leading-[1.12] tracking-[-0.02em] sm:text-[36px]">
        {API_ROWS.length} APIs with a free tier.
      </h1>
      <p className="max-w-[62ch] text-[14px] leading-relaxed text-mut">
        Every entry says what the API does, what its free tier is, whether you need to sign up, and where the docs are.
        Docs links were checked on {prettyDate(APIS.updated)}. Free tiers change, so the number on each card is the one
        the provider documents, not a promise.
      </p>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {API_CATS.filter(([c]) => API_BY_CAT[c]).map(([c, n]) => (
          <Link key={c} href={`/apis/${c}/`} className="flex items-baseline justify-between rounded-xl border border-line bg-surf px-4 py-3 transition-colors hover:border-[#CFC9BC] hover:bg-surf2">
            <b className="text-[13px] font-semibold">{n}</b>
            <span className="text-[11px] text-dim">{API_BY_CAT[c].length} APIs</span>
          </Link>
        ))}
      </div>

      <p className="mt-4 text-[11.5px] text-dim">
        {API_SIGNUP} of these need an account or an API key; {API_NOSIGNUP} work with no key at all.{' '}
        <Link href="/apis/free-no-signup/" className="text-mut underline decoration-line underline-offset-2 hover:text-txt">
          See the {API_NOSIGNUP} that need no signup
        </Link>.
      </p>

      {API_CATS.filter(([c]) => API_BY_CAT[c]).map(([c, n]) => (
        <section key={c}>
          <SectionTitle>{n}</SectionTitle>
          <div>
            {API_BY_CAT[c].map((a) => (
              <div key={a.slug} className="border-t border-line py-3.5">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <Link href={`/apis/${a.slug}/`} className="text-[14.5px] font-semibold text-txt hover:text-accent">{a.name}</Link>
                  <span className="ml-auto flex flex-wrap gap-1.5">
                    <span className="rounded-lg border border-line bg-surf2 px-2 py-0.5 text-[10.5px] text-mut">{n}</span>
                    <span className="rounded-lg border border-line bg-surf2 px-2 py-0.5 text-[10.5px] text-mut">
                      {a.signup ? 'Signup needed' : 'No signup'}
                    </span>
                  </span>
                </div>
                <p className="mt-1.5 text-[12.5px] text-mut">{a.what}</p>
                <p className="mt-1 text-[12px] text-dim"><b className="font-semibold text-mut">Free tier:</b> {a.free}</p>
                <p className="mt-1 text-[11.5px] text-dim">
                  <a href={a.docs} rel="nofollow noopener" target="_blank" className="text-mut hover:text-accent">API docs ↗</a>
                  {' · '}
                  <Link href={`/apis/${a.slug}/`} className="text-mut hover:text-accent">Details</Link>
                </p>
              </div>
            ))}
          </div>
        </section>
      ))}

      <Foot />
    </div>
  );
}
