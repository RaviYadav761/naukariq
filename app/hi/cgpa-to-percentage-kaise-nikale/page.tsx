import Link from 'next/link';
import type { Metadata } from 'next';
import CgpaHindiCalc from '@/components/CgpaHindiCalc';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle } from '@/components/ui';

export const metadata: Metadata = {
  title: 'CGPA to Percentage Kaise Nikale: Formula Aur Calculator | NaukriQ',
  description:
    'CGPA ko percentage me kaise badlein - CBSE ka 9.5 rule, CGPA x 10 aur (CGPA - 0.75) x 10, example ke saath. Free calculator, kuch upload nahi hota.',
  alternates: { canonical: '/hi/cgpa-to-percentage-kaise-nikale/', types: { 'application/rss+xml': '/feed.xml' } },
};

const FAQ: [string, string][] = [
  [
    'CGPA ko percentage me kaise badlein?',
    'Sabse aam tarika CBSE ka 9.5 rule hai: percentage = CGPA x 9.5. Jaise 8.4 CGPA ka matlab 8.4 x 9.5 = 79.8%. Kai colleges iske bajaye CGPA x 10 lagate hain, aur kuch (CGPA - 0.75) x 10. Apni university ka formula pehle confirm karein.',
  ],
  [
    '9.5 kahan se aaya?',
    'CBSE ke circular No. 24/2010 (28 May 2010) me likha hai: overall indicative percentage of marks = 9.5 x CGPA. Wo circular ise "indicative" kehta hai, yaani exact conversion nahi, andaza.',
  ],
  [
    'CGPA 8.4 ka percentage kitna hoga?',
    '9.5 rule se 79.8%, 10x se 84%, aur (8.4 - 0.75) x 10 se 76.5%. Kaunsa sahi hai ye aapki university ka rule batata hai.',
  ],
  [
    'Kya sab universities ek hi formula use karti hain?',
    'Nahi. Board aur university apna formula khud tay karte hain. Jo percentage aapke marksheet ya conversion certificate pe chhapti hai wahi final hai - ye page sirf hisaab dikhata hai.',
  ],
  [
    '4-point GPA ko is formula se badal sakte hain?',
    'Nahi. Ye formula 10-point CGPA ke liye hai. 4-point GPA ke liye apni university ka conversion table dekhein.',
  ],
  [
    'Ye calculator free hai aur data kahin jaata hai?',
    'Free hai, koi signup nahi. Hisaab aapke browser me hota hai, CGPA kahin upload nahi hota.',
  ],
];

export default function CgpaHindi() {
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'hi',
    mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Nav active="/hi" />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16" lang="hi">
        <Crumbs items={[['/', 'NaukriQ'], ['', 'CGPA to percentage kaise nikale']]} />
        <Eyebrow>Guide</Eyebrow>
        <H1>CGPA to percentage kaise nikale</H1>
        <Lede>
          CGPA ko percentage me badalne ke teen formula chalte hain. Neeche apna CGPA daaliye aur percentage dekh
          lijiye, ya formula example ke saath samajh lijiye. Har formula ka jawab alag aata hai, isliye apni
          university ka rule pehle check karein.
        </Lede>

        <SectionTitle>Calculator</SectionTitle>
        <CgpaHindiCalc />
        <p className="mt-2 text-[11.5px] text-dim">
          Calculator aapke browser me chalta hai, CGPA kahin upload nahi hota. Poora tool:{' '}
          <Link href="/tools/cgpa-to-percentage/" className="text-mut underline decoration-line underline-offset-2 hover:text-txt">
            CGPA to percentage converter
          </Link>
          .
        </p>

        <SectionTitle>CBSE ka 9.5 rule</SectionTitle>
        <p className="max-w-[70ch] text-[14px] leading-relaxed text-mut">
          CBSE ke circular No. 24/2010 (28 May 2010) me likha hai: overall indicative percentage of marks = 9.5 x CGPA.
          Source:{' '}
          <a
            href="https://www.cbse.gov.in/circulars/cir24-2010.pdf"
            rel="nofollow noopener"
            target="_blank"
            className="underline decoration-line underline-offset-2 hover:text-txt"
          >
            CBSE circular No. 24/2010
          </a>
          . Isi liye 8.4 CGPA ka matlab 8.4 x 9.5 = 79.8% hota hai.
        </p>

        <SectionTitle>Baaki do formula</SectionTitle>
        <p className="max-w-[70ch] text-[14px] leading-relaxed text-mut">
          Kai engineering colleges CGPA ko seedha 10 se multiply karte hain, to 8.4 ka 84% ban jaata hai. Kuch
          universities pehle 0.75 ghata kar phir 10 se multiply karti hain, jisse 8.4 ka 76.5% aata hai. Teen formula,
          teen jawab - aur teeno apni jagah sahi hain, bas jagah alag hai.
        </p>

        <SectionTitle>Ek hi CGPA, teen jawab</SectionTitle>
        <div className="mt-3 overflow-hidden rounded-[16px] border border-line bg-surf">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-dim">
                <th className="px-4 py-2.5 font-medium">CGPA 8.4 pe</th>
                <th className="px-4 py-2.5 text-right font-medium">Percentage</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[
                ['CBSE 9.5 rule', '79.8%'],
                ['CGPA x 10', '84%'],
                ['(CGPA - 0.75) x 10', '76.5%'],
              ].map(([f, v]) => (
                <tr key={f} className="border-b border-line last:border-b-0">
                  <td className="px-4 py-2.5 text-mut">{f}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-txt">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[12px] text-dim">
          Ek hi CGPA, teen alag percentage. Isliye apni university ka formula pehle confirm karein.
        </p>

        <SectionTitle>4-point GPA ho to?</SectionTitle>
        <p className="max-w-[70ch] text-[14px] leading-relaxed text-mut">
          Ye formula sirf 10-point CGPA ke liye hai. 4-point GPA ko isse na badlein - apni university ka conversion
          table hi use karein. Jo percentage marksheet ya conversion certificate pe likhi hoti hai wahi final hoti hai.
        </p>

        <SectionTitle>Sawaal-jawab</SectionTitle>
        <div className="space-y-2.5">
          {FAQ.map(([q, a]) => (
            <div key={q} className="rounded-2xl border border-line bg-surf p-4">
              <p className="text-[13.5px] font-semibold text-txt">{q}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-mut">{a}</p>
            </div>
          ))}
        </div>

        <SectionTitle>Aur padhein</SectionTitle>
        <div className="flex flex-wrap gap-1.5">
          {[
            ['/tools/cgpa-to-percentage/', 'CGPA to percentage converter'],
            ['/hi/percentage-kaise-nikale/', 'Percentage kaise nikale'],
            ['/tools/number-to-words/', 'Number to words in rupees'],
            ['/tools/percentage-change/', 'Percentage change'],
            ['/tools/', 'All tools'],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="rounded-full border border-line bg-surf px-3 py-1.5 text-[11.5px] text-mut hover:text-txt">
              {label}
            </Link>
          ))}
        </div>

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
