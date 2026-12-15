// AI news articles. One object per article; the page template in
// app/ai-news/[slug]/page.tsx renders all of them, so every article keeps the same
// shape: what shipped, what it does, how to use it with annotated screenshots,
// what it costs, and the sources with the date they were checked.
export type Step = { title: string; body: string; image?: { src: string; alt: string; caption: string } };

export type Article = {
  slug: string;
  title: string;
  dek: string;
  date: string;          // published
  checked: string;       // facts checked against the source
  tool: { name: string; url: string };
  intro: string[];
  what: string[];
  steps: Step[];
  cost: string;
  caveats: string[];
  sources: { label: string; url: string }[];
  related?: { label: string; href: string }[];
};

export const ARTICLES: Article[] = [
  {
    slug: 'ai-era-timeline',
    title: 'AI Era: a timeline of AI you can actually filter',
    dek: 'A site that tracks AI history from 1700 to today, with category filters, search, and a review step before anything is published.',
    date: '13 December 2026',
    checked: '13 December 2026',
    tool: { name: 'AI Era', url: 'https://eraofai.org' },
    intro: [
      'AI Era is a timeline of AI history that opened on 12 December 2026. It covers events from 1700 to today, and its own headline sets the frame: how machines learned to calculate, see, speak and act.',
      'It is not a news feed. It is a reference: 239 events at the time of writing, each placed on a year axis, grouped into ten categories, and searchable by word.',
    ],
    what: [
      'A single page with a year axis from 1700 to today. Each vertical tick is an event; the tall cluster after 2000 is where most of the history sits.',
      'Ten category chips with live counts: Foundations 47, Hardware 28, Learning 49, Language 39, Vision 22, Robotics 29, Science & medicine 22, Arts & media 41, Economy & work 34, Policy & safety 55. Clicking one redraws the timeline with only those events.',
      'A search box that takes a word or a year, and a dark mode toggle.',
      'The site says every event cites its sources, and that people and AI agents propose events while a person reviews each one before it is published. That is the site\'s own claim; it is the reason the entries are worth reading, and it is also the thing to check on an entry you plan to rely on.',
    ],
    steps: [
      {
        title: 'Open eraofai.org and read the axis first',
        body:
          'The page is one timeline: years along the bottom, one tick per event, and the list of events underneath starting at the earliest decade. Nothing is hidden behind a login or a paywall.',
        image: {
          src: '/articles/era/1.png',
          alt: 'AI Era home page with the headline, the year axis, the category chips and the search box marked',
          caption: 'Screenshot of eraofai.org, taken 13 December 2026. (1) headline, (2) the year axis, (3) category chips with counts, (4) the search box.',
        },
      },
      {
        title: 'Filter with a category chip',
        body:
          'Click a chip such as Vision and the timeline redraws with only those 22 events. The empty stretch from 1700 to 1950 is the useful part: it shows how late machine vision actually starts.',
        image: {
          src: '/articles/era/2.png',
          alt: 'AI Era with the Vision category selected, showing the timeline redrawn with only vision events',
          caption: 'The same page after selecting Vision (1): the timeline keeps only those events (2), and the dense cluster sits after 2000.',
        },
      },
      {
        title: 'Search for a name, a word or a year',
        body:
          'The search box takes anything: "Turing", "chess", "1956". It is the fastest way to check whether a specific moment is in the timeline at all.',
      },
      {
        title: 'Read an entry, then check its citation',
        body:
          'Each entry gives a year, a title and a short paragraph. If you are going to repeat a fact from it anywhere, open the sources the entry lists and read them yourself. A timeline is a starting point, not a citation.',
      },
      {
        title: 'Propose an event if something is missing',
        body:
          'The header has a Propose an event link. The site says a person reviews each proposal before it is published, so expect a delay rather than an instant edit.',
      },
    ],
    cost:
      'Free to read, no account needed. There is no paid tier on the site as of 13 December 2026.',
    caveats: [
      'The counts and the "last added" date move as events are added. The numbers here are from 13 December 2026.',
      'The claim that every event cites sources is the site\'s own. The entries checked for this article did show source material, but not every entry was opened.',
      'It is a history timeline, not a product directory: it will not tell you which model is cheapest or best today.',
    ],
    sources: [
      { label: 'eraofai.org (the site itself)', url: 'https://eraofai.org' },
      { label: 'NaukriQ listing for AI Era', url: '/site/ai-era-an-open-timeline-of-artificial-intelligence-since/' },
    ],
    related: [
      { label: 'All AI launches tracked', href: '/category/ai/' },
      { label: 'How to use Gemini', href: '/ai/gemini/' },
      { label: 'How to use Claude', href: '/ai/claude/' },
    ],
  },
];

export const articleBySlug = (slug: string) => ARTICLES.find((a) => a.slug === slug);
