import type { Metadata } from 'next';
import { Crumbs, Eyebrow, H1, Lede, Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Contact NaukriQ',
  description: 'How to reach NaukriQ about a listing, a correction, a removal, or a launch we should be tracking.',
  alternates: { canonical: '/contact/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function Contact() {
  return (
    <Shell>
      <Crumbs items={[['/', 'NaukriQ'], ['', 'Contact']]} />
      <Eyebrow>Contact</Eyebrow>
      <H1>Get in touch.</H1>
      <Lede>This directory is assembled from public launch threads, so the fastest route is usually the original one.</Lede>
      {[
        ['Correct a listing', 'Every launch page links to the thread or page it was announced on. A reply there reaches the people who can fix it, and it keeps the correction next to the claim.'],
        ['Ask for a removal', "If you own a launch listed here and want it taken down, say so on the same thread, or use the contact address published with the directory's domain registration. Listings are removed on request, no questions asked."],
        ['Suggest a launch', 'Use the submit page and a person will read it. NaukriQ also picks launches up by itself from Show HN, Launch HN, Lobsters, toolhype.dev and GitHub, so posting there usually gets a launch listed without asking.'],
        ['Something is wrong with the numbers', 'If a rank, a date or a platform score looks wrong, the source link on the launch page shows exactly where the figure came from. A rank is a Tranco domain popularity rank, checked on the date printed beside it, and never a traffic number.'],
      ].map(([h, p]) => (
        <div key={h}>
          <h2 className="mt-7 mb-2 text-[17px] font-semibold">{h}</h2>
          <p className="text-[13.5px] leading-relaxed text-mut">{p}</p>
        </div>
      ))}
    </Shell>
  );
}
