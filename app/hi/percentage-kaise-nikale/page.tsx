import Link from 'next/link';
import type { Metadata } from 'next';
import { Percentage } from '@/components/Tools';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Percentage Kaise Nikale: Formula Aur Calculator | NaukriQ',
  description: 'Percentage kaise nikale - formula, example ke saath, aur free calculator. Marks ka percentage, kisi number ka percent, aur badhao-ghatao ka hisaab.',
  alternates: { canonical: '/hi/percentage-kaise-nikale/', types: { 'application/rss+xml': '/feed.xml' } },
};

const FAQ: [string, string][] = [
  ['Percentage nikalne ka formula kya hai?', 'Percentage = (hissa / poora) × 100. Matlab jo hissa chahiye, use poore se divide karke 100 se multiply kar do.'],
  ['Marks ka percentage kaise nikale?', 'Mile hue marks ko total marks se divide karke 100 se multiply karein. Jaise 500 me se 425 mile to (425 / 500) × 100 = 85%.'],
  ['Kisi number ka 15% kaise nikale?', '15% ka matlab 15/100. To 250 ka 15% = (15 / 100) × 250 = 37.5.'],
  ['Increase ya decrease ka percentage kaise nikale?', 'Farak nikaalein, phir usse purani value se divide karke 100 se multiply karein. 160 se 200 hua to farak 40, aur (40 / 160) × 100 = 25% badha.'],
  ['Kya percentage ka koi "official" formula hota hai?', 'Nahi. Percentage sirf 100 ka hisaab hai. School, college ya exam board apne rules bana sakte hain (jaise grace marks), par percentage ka ganit wahi rehta hai.'],
];

export default function PercentageHindi() {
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
        <Crumbs items={[['/', 'NaukriQ'], ['', 'Percentage kaise nikale']]} />
        <Eyebrow>Guide</Eyebrow>
        <H1>Percentage kaise nikale</H1>
        <Lede>
          Percentage ka matlab hai: har 100 me se kitna. Formula ek hi hai - (hissa / poora) × 100. Neeche calculator
          se seedha hisaab kar sakte hain, aur doosri taraf formula example ke saath samjhaya hai.
        </Lede>

        <SectionTitle>Calculator</SectionTitle>
        <Percentage />
        <p className="mt-2 text-[11.5px] text-dim">
          Calculator aapke browser me chalta hai, kuch bhi server pe nahi jaata. Poora tool:{' '}
          <Link href="/tools/percentage/" className="text-mut underline decoration-line underline-offset-2 hover:text-txt">percentage calculator</Link>.
        </p>

        <SectionTitle>Formula, teen tarah ke sawaal</SectionTitle>
        <div className="space-y-2.5">
          {[
            ['Kisi number ka kitna percent', '(percent / 100) × number. Jaise 250 ka 15% = (15 / 100) × 250 = 37.5.'],
            ['Ye number doosre ka kitna percent hai', '(chhota number / poora number) × 100. Jaise 40, 160 ka 25% hai.'],
            ['Kitne percent badha ya ghata', '((nayi value − purani value) / purani value) × 100. Jaise 160 se 200 hua to (40 / 160) × 100 = 25% badha.'],
          ].map(([h, p]) => (
            <div key={h} className="rounded-2xl border border-line bg-surf p-4">
              <p className="text-[13.5px] font-semibold text-txt">{h}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-mut">{p}</p>
            </div>
          ))}
        </div>

        <SectionTitle>Marks ka percentage</SectionTitle>
        <p className="text-[13.5px] leading-relaxed text-mut">
          Exam ke marks ka percentage nikalne ke liye mile hue marks ko total marks se divide karein aur 100 se multiply
          karein. Example: 500 me se 425 mile - (425 / 500) × 100 = <b>85%</b>. Agar practical aur theory ke marks alag
          hain to pehle dono ko jod lein, phir total se divide karein.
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
            ['/tools/percentage/', 'Percentage calculator'],
            ['/tools/cgpa-to-percentage/', 'CGPA to percentage'],
            ['/hi/cgpa-to-percentage-kaise-nikale/', 'CGPA to percentage kaise nikale'],
            ['/tools/number-to-words/', 'Number to words in rupees'],
            ['/tools/emi-calculator/', 'EMI calculator'],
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
