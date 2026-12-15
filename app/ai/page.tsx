import Link from 'next/link';
import { AI_CHECKED, AI_TOOLS } from '@/lib/ai-tools';
import { ORDER, ROWS, metricLabel, prettyDate, sourceLabel } from '@/lib/data';
import { BottomNav, Crumbs, Eyebrow, Foot, H1, Lede, Nav, SectionTitle, WRAP } from '@/components/ui';
import { Mark40, Reveal } from '@/components/motion';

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
          <div className="rounded-[20px] border border-line bg-surf p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-dim">Jump to a group</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {ALL_GROUPS.map((g) => (
                <a
                  key={g.id}
                  href={`#${g.id}`}
                  className="rounded-full border border-line bg-surf2 px-3 py-1.5 text-[11.5px] text-mut hover:border-line2 hover:text-txt"
                >
                  {g.name} <span className="text-dim">{g.rows.length}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <SectionTitle note={`Short, checked guides. Each one says what the tool is, what the free tier gives you, and the date it was last read from the vendor's site (${AI_CHECKED}).`}>
          The {AI_TOOLS.length} tools we wrote guides for
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {AI_TOOLS.map((t, i) => (
            <Reveal key={t.slug} delay={i * 40}>
              <Link href={`/ai/${t.slug}/`} className="lift flex h-full flex-col rounded-[18px] border border-line bg-surf p-4">
                <span className="disp grid h-9 w-9 place-items-center rounded-[10px] bg-ink text-[14px] text-onink">{t.name.charAt(0)}</span>
                <p className="mt-3 text-[13px] font-semibold text-txt">{t.name}</p>
                <p className="text-[10.5px] text-dim">{t.vendor}</p>
                <p className="mt-2 text-[11.5px] leading-relaxed text-mut">Free tier: {t.free}</p>
                <p className="mt-auto pt-3 text-[10px] text-dim">Checked {t.checked}</p>
              </Link>
            </Reveal>
          ))}
        </div>

        <SectionTitle note="Grouped by the words in each launch's own name and description: first match wins, so a tool that does two things sits in one group. Nothing here is a rating.">
          All {GROUPED_TOTAL} AI launches in the directory
        </SectionTitle>

        <div className="space-y-10">
          {ALL_GROUPS.map((g) => (
            <section key={g.id} id={g.id} className="scroll-mt-24">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
                <h3 className="disp text-[20px] tracking-[-0.03em]">
                  {g.name} <span className="text-[13px] font-medium text-dim">{g.rows.length}</span>
                </h3>
                <p className="text-[11px] text-dim">{g.note}</p>
              </div>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                {g.rows.map((r) => (
                  <li key={r.slug} className="border-b border-line/70 py-2.5">
                    <div className="flex items-baseline gap-2">
                      <Link href={`/site/${r.slug}/`} className="truncate text-[13px] font-semibold text-txt hover:text-accent">
                        {r.name}
                      </Link>
                      <span className="ml-auto shrink-0 text-[10px] tabular-nums text-dim">#{r.trank}</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-mut">{line(r)}</p>
                    <p className="mt-0.5 text-[10px] text-dim">
                      {prettyDate(r.date)} · {metricLabel(r)} · {sourceLabel(r.source)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <SectionTitle note="The same numbers, one row per launch, with the Tranco domain rank where the launch owns its domain.">
          Or read it as a table
        </SectionTitle>
        <div className="flex flex-wrap gap-2">
          {[['/rankings/', 'The full ranking'], ['/latest/', 'Newest launches'], ['/ai-pricing/', 'Token prices'], ['/apis/', 'Free APIs']].map(([href, label]) => (
            <Link key={href} href={href} className="lift rounded-full border border-line bg-surf px-4 py-2 text-[12.5px] text-mut hover:text-txt">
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
