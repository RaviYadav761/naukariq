import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TOOLS, TOOL_BY_SLUG, hasToolArt } from '@/lib/tools';
import { AgeCalculator, Calculator, ImageToPdf, PasswordGenerator, Percentage, QrCode, TextCase, UnitConverter, WordCounter } from '@/components/Tools';
import {
  Base64Tool, CharacterCounter, ColorPicker, CsvToJson, DateDifference, EmiCalculator, GstCalculator, HashGenerator,
  ImageCompressor, ImageConvert, ImageResizer, JsonFormatter, LoremIpsum, PasswordStrength, PercentageChange, RandomNumber,
  SlugGenerator, TimezoneConverter, TimestampConverter, UrlEncode, YouTubeThumbnail, YouTubeTimestamp, TranscriptCleaner,
} from '@/components/Tools2';
import { PdfMerge, PdfSplit, PdfToText, WordToPdf } from '@/components/Tools3';
import { CgpaPercentage, NumberToWords } from '@/components/Tools4';
import Notes from '@/components/Notes';
import ScreenRecorder from '@/components/ScreenRecorder';
import PdfCompress from '@/components/PdfCompress';
import TextToSpeech from '@/components/TextToSpeech';
import VideoMaker from '@/components/VideoMaker';
import AiImage from '@/components/AiImage';
import BooksList, { type Book } from '@/components/BooksList';
import bookData from '@/data/books.json';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell, Tagline } from '@/components/ui';
import AdSlot from '@/components/AdSlot';

export const dynamicParams = false;

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const t = TOOL_BY_SLUG.get(slug);
  if (!t) return {};
  return {
    title: t.title || `${t.name} - free online tool, no signup | NaukriQ`,
    description: `${t.short}. ${t.desc} Free, no signup, nothing uploaded.`.slice(0, 158),
    alternates: { canonical: `/tools/${t.slug}/` },
  };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = TOOL_BY_SLUG.get(slug);
  if (!t) notFound();
  const faq: [string, string][] = t.faq || [
    [`Is ${t.name} free?`, 'Yes. It is free to use, with no signup, no limit and no watermark.'],
    ['Does it upload my file or text?', 'No. The work happens inside your browser tab, so nothing is sent to a NaukriQ server.'],
    ['Does it work on a phone?', 'Yes. Every tool here is a normal web page, so it works on a phone, a tablet and a desktop browser.'],
  ];
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: t.name,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any browser',
      url: `https://naukriq.me/tools/${t.slug}/`,
      description: t.desc,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      isAccessibleForFree: true,
    },
  ];
  const related = TOOLS.filter((o) => o.slug !== t.slug && o.tag === t.tag).slice(0, 4);
  const fallbackRelated = TOOLS.filter((o) => o.slug !== t.slug).slice(0, 4);
  const moreTools = related.length ? related : fallbackRelated;
  return (
    <Shell active="/tools/">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Crumbs items={[['/', 'NaukriQ'], ['/tools/', 'Tools'], ['', t.name]]} />
      <Eyebrow>{t.tag}</Eyebrow>
      <div className="mt-1 flex items-center gap-3">
        <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-chip">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {hasToolArt(t.slug) ? (
            <img src={`/tools/${t.slug}.webp`} alt="" width={64} height={64} className="h-full w-full object-cover" />
          ) : (
            <span aria-hidden className="grid h-full w-full place-items-center text-[18px] font-semibold text-mut">{t.name.slice(0, 1)}</span>
          )}
        </span>
        <H1>{t.name}</H1>
      </div>
      <Lede>{t.desc}</Lede>

      <div className="mt-4">
        {slug === 'calculator' ? <Calculator /> : null}
        {slug === 'image-to-pdf' ? <ImageToPdf /> : null}
        {slug === 'percentage' ? <Percentage /> : null}
        {slug === 'age-calculator' ? <AgeCalculator /> : null}
        {slug === 'unit-converter' ? <UnitConverter /> : null}
        {slug === 'qr-code' ? <QrCode /> : null}
        {slug === 'word-counter' ? <WordCounter /> : null}
        {slug === 'password-generator' ? <PasswordGenerator /> : null}
        {slug === 'text-case' ? <TextCase /> : null}
        {slug === 'books' ? <BooksList books={(bookData as { books: Book[] }).books} /> : null}
        {slug === 'json-formatter' ? <JsonFormatter /> : null}
        {slug === 'base64' ? <Base64Tool /> : null}
        {slug === 'url-encode' ? <UrlEncode /> : null}
        {slug === 'timestamp-converter' ? <TimestampConverter /> : null}
        {slug === 'color-picker' ? <ColorPicker /> : null}
        {slug === 'hash-generator' ? <HashGenerator /> : null}
        {slug === 'lorem-ipsum' ? <LoremIpsum /> : null}
        {slug === 'random-number' ? <RandomNumber /> : null}
        {slug === 'emi-calculator' ? <EmiCalculator /> : null}
        {slug === 'gst-calculator' ? <GstCalculator /> : null}
        {slug === 'percentage-change' ? <PercentageChange /> : null}
        {slug === 'date-difference' ? <DateDifference /> : null}
        {slug === 'timezone-converter' ? <TimezoneConverter /> : null}
        {slug === 'slug-generator' ? <SlugGenerator /> : null}
        {slug === 'character-counter' ? <CharacterCounter /> : null}
        {slug === 'csv-to-json' ? <CsvToJson /> : null}
        {slug === 'password-strength' ? <PasswordStrength /> : null}
        {slug === 'image-compress' ? <ImageCompressor /> : null}
        {slug === 'image-resize' ? <ImageResizer /> : null}
        {slug === 'jpg-to-png' ? <ImageConvert to="png" /> : null}
        {slug === 'png-to-jpg' ? <ImageConvert to="jpeg" /> : null}
        {slug === 'youtube-thumbnail' ? <YouTubeThumbnail /> : null}
        {slug === 'youtube-timestamp' ? <YouTubeTimestamp /> : null}
        {slug === 'youtube-transcript' ? <TranscriptCleaner /> : null}
        {slug === 'notes' ? <Notes /> : null}
        {slug === 'screen-recorder' ? <ScreenRecorder /> : null}
        {slug === 'pdf-compress' ? <PdfCompress /> : null}
        {slug === 'text-to-speech' ? <TextToSpeech /> : null}
        {slug === 'video-maker' ? <VideoMaker /> : null}
        {slug === 'image-generator' ? <AiImage /> : null}
        {slug === 'cgpa-to-percentage' ? (
          <>
            <CgpaPercentage />
            <p className="mt-3 text-[12.5px] text-mut">
              Hinglish me formula aur examples ke saath:{' '}
              <Link href="/hi/cgpa-to-percentage-kaise-nikale/" className="font-semibold text-txt underline decoration-line2 underline-offset-2 hover:text-accent">
                CGPA to percentage kaise nikale
              </Link>
            </p>
          </>
        ) : null}
        {slug === 'number-to-words' ? <NumberToWords /> : null}
        {slug === 'pdf-merge' ? <PdfMerge /> : null}
        {slug === 'pdf-split' ? <PdfSplit /> : null}
        {slug === 'pdf-to-text' ? <PdfToText /> : null}
        {slug === 'word-to-pdf' ? <WordToPdf /> : null}
      </div>

      <div className="mt-4 rounded-xl border border-line bg-surf p-4 shadow-[0_1px_2px_rgba(20,20,20,0.04)]">
        <AdSlot slot="detailMid" minHeight={250} />
        <h2 className="text-[13px] font-semibold text-txt">How to use it</h2>
        <ol className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-mut">
          {t.how.map((step, i) => (
            <li key={step} className="flex gap-2">
              <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-chip text-[10px] font-semibold text-ink">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-4 rounded-xl border border-line bg-surf p-4">
        <h2 className="text-[13px] font-semibold text-txt">Questions</h2>
        <div className="mt-2 space-y-2.5">
          {faq.map(([q, a]) => (
            <div key={q}>
              <h3 className="text-[12.5px] font-semibold text-txt">{q}</h3>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-mut">{a}</p>
            </div>
          ))}
        </div>
      </div>

      {moreTools.length ? (
        <div className="mt-4 rounded-xl border border-line bg-surf p-4">
          <h2 className="text-[13px] font-semibold text-txt">More {t.tag.toLowerCase()} tools</h2>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {moreTools.map((o) => (
              <Link key={o.slug} href={`/tools/${o.slug}/`} className="group flex flex-col items-center gap-1.5 rounded-lg p-1 hover:bg-surf2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {hasToolArt(o.slug) ? (
                  <img src={`/tools/${o.slug}.webp`} alt="" width={96} height={96} loading="lazy" className="aspect-square w-full rounded-lg border border-line object-cover" />
                ) : (
                  <span aria-hidden className="grid aspect-square w-full place-items-center rounded-lg border border-line bg-surf2 text-[18px] font-semibold text-mut">{o.name.slice(0, 1)}</span>
                )}
                <span className="text-center text-[11.5px] font-medium text-txt group-hover:text-accent">{o.name}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <Note>
        {t.slug === 'books'
          ? 'Book search aur filters aapke browser me chalte hain; Read, Plain text aur PDF link Project Gutenberg kholte hain, jahan kitaab padhi jaati hai.'
          : t.slug === 'youtube-thumbnail'
            ? 'Thumbnails YouTube ke image servers se seedha load hote hain. Koi file upload nahi hoti aur koi account nahi chahiye.'
            : 'Ye tool aapke browser me hi chalta hai. Kuch upload nahi hota, koi account nahi chahiye.'}
      </Note>
      <Tagline>
        <Link href="/tools/" className="hover:text-txt">All tools</Link>
        {' · '}
        <Link href="/latest/?range=week" className="hover:text-txt">New launches this week</Link>
      </Tagline>
    </Shell>
  );
}
