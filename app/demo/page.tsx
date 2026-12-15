import type { Metadata } from 'next';
import Link from 'next/link';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle } from '@/components/ui';
import { ROWS } from '@/lib/data';

export const metadata: Metadata = {
  title: 'Demo: har feature, screenshot ke saath',
  description:
    'NaukriQ ke har feature ka demo: kya dikhta hai, click karne pe kya hota hai, aur kahan se kholna hai. Screenshots asli site ke hain.',
  alternates: { canonical: '/demo/', types: { 'application/rss+xml': '/feed.xml' } },
};

type Item = {
  title: string;
  href: string;
  img: string;
  what: string;
  click: string[];
};

const GROUPS: { heading: string; items: Item[] }[] = [
  {
    heading: 'Launches and rankings',
    items: [
      {
        title: 'Home: the traction board',
        href: '/',
        img: '/demo/home2.webp',
        what: 'Ek sentence me site ka matlab, ranking ka tarika, aur top 7 launches ka board jisme har score ke saath platform ka naam hai.',
        click: [
          'Board ki kisi row par click: us launch ka apna page khulta hai.',
          `"View all ${ROWS.length}" par click: poori list newest-first khulti hai.`,
          'Search box me naam likhkar Enter: search page.',
        ],
      },
      {
        title: 'Filters: price, category, platform',
        href: '/latest/?price=free&cat=dev',
        img: '/demo/filters.webp',
        what: 'Ek hi list, teen filters. Har choice URL me jaati hai, isliye link bhejne par wahi view khulta hai.',
        click: [
          'Pricing dropdown: free, paid, freemium ya not stated.',
          'Category aur platform dropdown: list turant chhoti ho jaati hai.',
          `Counter "7 of ${ROWS.length} launches" batata hai kitne bache; "Clear filters" sab reset karta hai.`,
        ],
      },
      {
        title: 'Launch page',
        href: '/site/nori-robotics-yc-s26/',
        img: '/demo/site.webp',
        what: 'Ek launch ka poora hisaab: rank, platform score, source, date, Tranco rank, aur haath se likha body text.',
        click: [
          '"Visit site" naye tab me launch ki site kholta hai (nofollow).',
          '"Save" is launch ko browser me bookmark karta hai.',
          '"Share" / "Copy link" page ka link share ya copy karta hai.',
        ],
      },
    ],
  },
  {
    heading: 'Aaj Kya Hua (news)',
    items: [
      {
        title: 'News digest',
        href: '/news/',
        img: '/demo/news.webp',
        what: 'NDTV, BBC Hindi, The Hindu aur Indian Express ki headlines, topic ke hisaab se. Har item par source aur time.',
        click: [
          'Kisi headline par click: publisher ki site naye tab me khulti hai.',
          'Topic chip par click: usi topic tak scroll ho jaata hai.',
          '"Show the other N headlines": bade topic ki baaki headlines khulti hain.',
        ],
      },
    ],
  },
  {
    heading: 'Cricket',
    items: [
      {
        title: 'Cricket aaj',
        href: '/cricket/',
        img: '/demo/cricket.webp',
        what: 'Aaj ke fixtures, venue aur IST time, saath me live scorecard ke seedhe link aur cricket headlines.',
        click: [
          'Har card: league, teams, venue aur start time.',
          '"Live score" links: ESPNcricinfo, Cricbuzz, BCCI naye tab me.',
          'Cricket headlines news feeds se, source ke naam ke saath.',
        ],
      },
    ],
  },
  {
    heading: 'Games',
    items: [
      {
        title: 'Games hub',
        href: '/games/',
        img: '/demo/games.webp',
        what: '12 browser games, search aur category filter ke saath. Sab kuch browser me chalta hai, koi login nahi.',
        click: [
          '"Play" ya game card: game usi tab me khulta hai.',
          'Search box: game ka naam likhkar filter.',
          'Category chip: sirf us category ke games.',
        ],
      },
    ],
  },
  {
    heading: 'Tools',
    items: [
      {
        title: 'Notes maker',
        href: '/tools/notes/',
        img: '/demo/notes.webp',
        what: 'Notes likhiye, browser me save hote hain, aur .txt ya .md me download ho jaate hain.',
        click: [
          '"New note": naya note, left list me add ho jaata hai.',
          'Type karte hi save hota hai - koi save button nahi.',
          '"Download .txt/.md": file aapke device par.',
        ],
      },
      {
        title: 'AI image generator',
        href: '/tools/image-generator/',
        img: '/demo/imagegen.webp',
        what: 'Prompt se 512x512 image, phir 1:1 / 16:9 / 9:16 / 4:5 me crop karke download. Free, keyless.',
        click: [
          'Prompt likhkar "Generate image": 5-15 second me image aati hai.',
          'Shape button: download ka crop shape chunta hai.',
          '"Download": centre se crop ki hui JPEG file.',
        ],
      },
      {
        title: 'Video maker',
        href: '/tools/video-maker/',
        img: '/demo/video.webp',
        what: 'Images + caption se short webm video: slow zoom, size aur duration aapke control me.',
        click: [
          'Images chuniye (1-6), caption aur size set kijiye.',
          '"Make video": browser me render hota hai, phir download.',
          'Preview canvas aur final video dono page pe dikhte hain.',
        ],
      },
      {
        title: 'Text to speech',
        href: '/tools/text-to-speech/',
        img: '/demo/tts.webp',
        what: 'Likha hua text browser ki apni awaaz me suniye - Hindi voice bhi, speed aur pitch control ke saath.',
        click: [
          'Text likhein, voice chunein (device ki installed voices).',
          '"Sunao": browser padh kar sunata hai, Stop se rukta hai.',
          'Audio download nahi hota - browser speech file nahi deta, page pe likha hai.',
        ],
      },
      {
        title: 'PDF compress',
        href: '/tools/pdf-compress/',
        img: '/demo/pdf.webp',
        what: 'PDF chuniye, resolution aur quality set kijiye, chhoti PDF download kijiye. Sab browser me.',
        click: [
          'File chunte hi compression shuru ho jaata hai.',
          'Slider ghumane par size aur sharpness ka trade badalta hai.',
          '"Download PDF" naya file deta hai - text image ban jaata hai.',
        ],
      },
      {
        title: 'Screen recorder',
        href: '/tools/screen-recorder/',
        img: '/demo/recorder.webp',
        what: 'Screen (aur chahain to mic) record karein, webm file download karein. Kuch upload nahi hota.',
        click: [
          '"Start recording": browser window/tab chunne ko kehta hai.',
          'Stop: recording ruk kar preview dikhta hai.',
          '"Download": webm file save.',
        ],
      },
    ],
  },
  {
    heading: 'Hinglish guides',
    items: [
      {
        title: 'CGPA to percentage',
        href: '/hi/cgpa-to-percentage-kaise-nikale/',
        img: '/demo/cgpa.webp',
        what: 'CGPA daaliye, teen formula se percentage dekhiye, CBSE circular ka source aur 6 FAQs.',
        click: [
          'CGPA badalne par percentage turant badalta hai.',
          'Formula dropdown: CBSE 9.5, x10, (x-0.75)x10 ya apna multiplier.',
          'Marks aur total daalne par marks ka percentage.',
        ],
      },
    ],
  },
];

export default function DemoPage() {
  return (
    <>
      <Nav active="/demo/" />
      <div className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 sm:px-7 md:pb-16">
        <Crumbs items={[['/', 'NaukriQ'], ['', 'Demo']]} />
        <Eyebrow>Demo</Eyebrow>
        <H1>Har feature, screenshot ke saath</H1>
        <Lede>
          Neeche har section ka asli screenshot hai, aur uske saath likha hai ki click karne pe kya hota hai. Screenshots
          isi site ke build se liye gaye hain, koi mockup nahi.
        </Lede>

        {GROUPS.map((g) => (
          <section key={g.heading}>
            <SectionTitle>{g.heading}</SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              {g.items.map((i) => (
                <article key={i.href} className="overflow-hidden rounded-[18px] border border-line bg-surf">
                  <Link href={i.href} className="block">
                    <img src={i.img} alt={`${i.title} screenshot`} width={900} height={560} loading="lazy" className="w-full border-b border-line object-cover" />
                  </Link>
                  <div className="p-4">
                    <p className="text-[14px] font-semibold text-txt">{i.title}</p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-mut">{i.what}</p>
                    <ul className="mt-3 space-y-1.5">
                      {i.click.map((c) => (
                        <li key={c} className="flex gap-2 text-[12px] leading-relaxed text-dim">
                          <span aria-hidden className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-line2" />
                          <span>{c}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href={i.href} className="mt-3 inline-flex min-h-[40px] items-center rounded-full border border-line px-3.5 text-[12px] text-mut hover:border-line2 hover:text-txt">
                      Isko kholiye →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}

        <Foot />
      </div>
      <BottomNav />
    </>
  );
}
