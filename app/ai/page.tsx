import Link from 'next/link';
import { AI_CHECKED, AI_TOOLS } from '@/lib/ai-tools';
import { ORDER, PRICING, ROWS, metricLabel, prettyDate, sourceLabel } from '@/lib/data';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle, WRAP } from '@/components/ui';
import { Mark40, Reveal } from '@/components/motion';
import AiTable, { type AiRow } from '@/components/AiTable';

export const metadata = {
  title: `AI tools: ${ORDER.filter((r) => r.category === 'ai').length} launches and ${AI_TOOLS.length} how-to guides | NaukriQ`,
  description:
    'Every AI tool in the NaukriQ directory in one place, grouped by what it does (chat, image, video, code, voice, writing), each with the line its own launch described it with, plus how-to guides checked against the vendor pages.',
  alternates: { canonical: '/ai/', types: { 'application/rss+xml': '/feed.xml' } },
};

// Grouping is editorial and mechanical: each launch lands in the first group whose
// words appear in its own name or description. One tool can fit two groups; the
// first match wins, and the rule is printed on the page so nobody has to guess.
const GROUPS: { id: string; name: string; note: string; test: RegExp }[] = [
  { id: 'video', name: 'Video', note: 'generation, editing, avatars, rendering', test: /\bvideo\b|film|movie|render|avatar|lip.?sync|reels/i },
  { id: 'image', name: 'Image and design', note: 'image models, photo tools, design', test: /image|photo|picture|design|diffus|paint|art|logo|ui |canvas|figma/i },
  { id: 'voice', name: 'Voice and audio', note: 'speech, music, transcription', test: /\bvoice\b|\baudio\b|speech|\btts\b|music|podcast|transcri|whisper|\bsing(ing|er)?\b/i },
  { id: 'code', name: 'Code and agents', note: 'coding agents, dev tools, sandboxes', test: /code|coding|developer|dev |agent|ide|git|api|debug|repo|sandbox|terminal|cli/i },
  { id: 'writing', name: 'Writing and search', note: 'writing, docs, search, research', test: /writ|copy|blog|seo|content|summar|translate|document|note|search|research|read/i },
  { id: 'chat', name: 'Chat and models', note: 'assistants and the models behind them', test: /chat|assistant|copilot|llm|model|prompt|qwen|claude|gpt|gemini|llama|mistral|reason/i },
];

const AI_ROWS = ORDER.filter((r) => r.category === 'ai');

// A few launches match a keyword by accident (a health gadget that mentions music, a
// writing tool that mentions voice notes). Those are placed by hand, and the override
// wins over the keyword rule below.
const GROUP_OVERRIDE: Record<string, string> = {
  renpho: 'other',
  'renpho-eye-massager': 'other',
};

const PLACED = AI_ROWS.map((r) => {
  const forced = GROUP_OVERRIDE[r.slug] || Object.entries(GROUP_OVERRIDE).find(([k]) => r.slug.startsWith(k))?.[1];
  if (forced) return { r, g: forced };
  const hay = `${r.name} ${r.desc || ''}`;
  const g = GROUPS.find((x) => x.test.test(hay));
  return { r, g: g ? g.id : 'other' };
});
const ALL_GROUPS = [...GROUPS.map((g) => ({ ...g, rows: PLACED.filter((p) => p.g === g.id).map((p) => p.r) })), {
  id: 'other',
  name: 'Everything else',
  note: 'AI launches that do not fit the six groups above',
  rows: PLACED.filter((p) => p.g === 'other').map((p) => p.r),
}].filter((g) => g.rows.length > 0);
// One row is in exactly one group, so this total always equals AI_ROWS.length.
const GROUPED_TOTAL = ALL_GROUPS.reduce((n, g) => n + g.rows.length, 0);

// One row per launch for the table below. The group counts come from these rows,
// so the pills can never disagree with the total.
const TABLE: AiRow[] = PLACED.map((p) => ({
  slug: p.r.slug,
  name: p.r.name,
  line: line(p.r),
  group: p.g,
  groupName: (ALL_GROUPS.find((g) => g.id === p.g) || { name: 'Everything else' }).name,
  trank: p.r.trank,
  date: prettyDate(p.r.date),
  iso: p.r.date,
  metric: metricLabel(p.r),
  source: sourceLabel(p.r.source),
  price: PRICING[p.r.pricing] || 'Not stated',
}));

function line(r: { desc: string; name: string }) {
  const d = (r.desc || '').trim().replace(/^(Show HN|Launch HN):\s*/, '');
  if (!d) return `No description given on the launch thread.`;
  return d.length > 128 ? `${d.slice(0, 128).split(' ').slice(0, -1).join(' ')}…` : d;
}

export default function AiHub() {
  return (
    <>
      <Nav active="/ai/" />
      <main className={`${WRAP} pb-24 pt-8 md:pb-16`}>
        <Crumbs items={[['/', 'NaukriQ'], ['', 'AI tools']]} />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-end">
          <div>
            <Eyebrow>{GROUPED_TOTAL} AI launches · {AI_TOOLS.length} guides</Eyebrow>
            <H1>Every AI tool here, and what it actually does.</H1>
            <Lede>
              {GROUPED_TOTAL} AI launches in the directory, each with the one line its own launch used to describe
              itself, grouped so you can jump to video, image, voice, code or writing. The {AI_TOOLS.length} guides
              below are the tools we checked against the vendor&apos;s own pages, with the date.
            </Lede>
          </div>
          <div className="border-t border-line pt-3">
            <p className="eyebrow">How this page is organised</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-mut">
              {GROUPED_TOTAL} launches, one row each, in one table you can filter by what the tool does and sort by rank,
              name or launch date. The group counts come from the rows, so they always add up to the total.
            </p>
            <a href="#ai-table" className="btn mt-3">
              Jump to the table
            </a>
          </div>
        </div>

        <SectionTitle note={`Short, checked guides. Each one says what the tool is, what the free tier gives you, and the date it was last read from the vendor's site (${AI_CHECKED}).`}>
          The {AI_TOOLS.length} tools we wrote guides for
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {AI_TOOLS.map((t, i) => (
            <Reveal key={t.slug} delay={i * 40}>
              <Link href={`/ai/${t.slug}/`} className="lift flex h-full flex-col rounded-[12px] border border-line bg-surf2 p-4">
                <span className="grid h-9 w-9 place-items-center rounded-[8px] bg-ink text-[14px] font-semibold text-onink">{t.name.charAt(0)}</span>
                <p className="mt-3 text-[13px] font-semibold text-txt">{t.name}</p>
                <p className="text-[10.5px] text-dim">{t.vendor}</p>
                <p className="mt-2 text-[11.5px] leading-relaxed text-mut">Free tier: {t.free}</p>
                <p className="mt-auto pt-3 text-[10px] text-dim">Checked {t.checked}</p>
              </Link>
            </Reveal>
          ))}
        </div>

        <SectionTitle note="One row per launch. A tool that does two things sits in one group, chosen by the words in its own name and description; nothing here is a rating.">
          All {GROUPED_TOTAL} AI launches in the directory
        </SectionTitle>

        <div id="ai-table" className="scroll-mt-24">
        <AiTable items={TABLE} groups={ALL_GROUPS.map((g) => ({ id: g.id, name: g.name, count: g.rows.length }))} />
        </div>

        <SectionTitle note="The same launches in other cuts: the full ranking, newest first, token prices and the API directory.">
          Other ways to read the same data
        </SectionTitle>
        <div className="flex flex-wrap gap-2">
          {[['/rankings/', 'The full ranking'], ['/latest/', 'Newest launches'], ['/ai-pricing/', 'Token prices'], ['/apis/', 'Free APIs']].map(([href, label]) => (
            <Link key={href} href={href} className="btn">
              {label}
            </Link>
          ))}
        </div>

        <Foot />
      </main>
      <BottomNav />
    </>
  );
}
