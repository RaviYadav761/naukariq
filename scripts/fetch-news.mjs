// Pulls headlines from a fixed set of public RSS feeds and writes data/news.json.
// Only the headline, the link, the source and the time are stored: no article
// text is copied, and every item links to the publisher.
import fs from 'node:fs';
import path from 'node:path';

const FEEDS = [
  { id: 'ndtv', name: 'NDTV', url: 'https://feeds.feedburner.com/ndtvnews-top-stories' },
  { id: 'bbchindi', name: 'BBC Hindi', url: 'https://feeds.bbci.co.uk/hindi/rss.xml' },
  { id: 'thehindu', name: 'The Hindu', url: 'https://www.thehindu.com/news/national/feeder/default.rss' },
  { id: 'indianexpress', name: 'Indian Express', url: 'https://indianexpress.com/section/india/feed/' },
];

const UA = 'NaukriQ/1.0 (+https://naukriq.me/about/)';

function decode(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function items(xml) {
  const blocks = [...xml.matchAll(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/g)].map((m) => m[0]);
  return blocks.map((b) => {
    const title = decode((b.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1] || '');
    const link =
      decode((b.match(/<link[^>]*href="([^"]+)"/) || [])[1] || '') ||
      decode((b.match(/<link[^>]*>([\s\S]*?)<\/link>/) || [])[1] || '');
    const date = decode(
      (b.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/) || [])[1] ||
        (b.match(/<updated[^>]*>([\s\S]*?)<\/updated>/) || [])[1] ||
        (b.match(/<dc:date[^>]*>([\s\S]*?)<\/dc:date>/) || [])[1] ||
        '',
    );
    return { title, link, date };
  });
}

const TOPICS = [
  ['cricket', /\b(cricket|test match|odi|t20|ipl|bcci|wicket|virat|rohit|shubman|team india|ranji)\b/i],
  ['business', /\b(market|sensex|nifty|rupee|rbi|gst|ipo|economy|inflation|bank|stock|shares|profit|revenue|crore investment|export|import|tariff)\b/i],
  ['tech', /\b(ai|artificial intelligence|google|openai|meta|apple|microsoft|smartphone|app |software|cyber|data breach|semiconductor|chip|telecom|5g|startup)\b/i],
  ['world', /\b(us |u\.s\.|america|china|pakistan|russia|ukraine|israel|gaza|trump|united nations|europe|bangladesh|nepal|sri lanka|afghanistan|iran|britain|uk )\b/i],
  ['politics', /\b(parliament|election|bjp|congress|aap |dmk|supreme court|high court|government|minister|chief minister|\bcm\b|mla|\bmp\b|governor|cabinet|bill passed)\b/i],
  ['sports', /\b(olympic|football|hockey|badminton|tennis|kabaddi|asian games|world cup|athletics|chess)\b/i],
  ['entertainment', /\b(film|movie|bollywood|actor|actress|box office|ott|series|music|song|trailer)\b/i],
];

function topicOf(title) {
  for (const [id, re] of TOPICS) if (re.test(title)) return id;
  return 'india';
}

const out = { updated: new Date().toISOString(), feeds: [], items: [] };
const errors = [];

for (const f of FEEDS) {
  try {
    const res = await fetch(f.url, { headers: { 'user-agent': UA, accept: 'application/rss+xml, application/xml, text/xml' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    const list = items(xml)
      .filter((i) => i.title && i.link)
      .slice(0, 25)
      .map((i) => ({
        title: i.title,
        link: i.link,
        source: f.name,
        sourceId: f.id,
        published: i.date ? new Date(i.date).toISOString() : null,
        topic: topicOf(i.title),
      }));
    out.feeds.push({ id: f.id, name: f.name, url: f.url, count: list.length });
    out.items.push(...list);
  } catch (e) {
    errors.push({ feed: f.name, error: String(e).slice(0, 120) });
    out.feeds.push({ id: f.id, name: f.name, url: f.url, count: 0, error: true });
  }
}

// de-duplicate by headline, keep the newest copy
const seen = new Set();
out.items = out.items
  .filter((i) => {
    const k = i.title.toLowerCase().replace(/\W+/g, ' ').trim().slice(0, 90);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  })
  .sort((a, b) => String(b.published || '').localeCompare(String(a.published || '')));

out.errors = errors;
const dest = path.join(process.cwd(), 'data', 'news.json');
if (out.items.length) {
  fs.writeFileSync(dest, JSON.stringify(out, null, 1));
  console.log(`news: ${out.items.length} headlines from ${out.feeds.filter((f) => f.count).length} feeds`);
} else {
  console.log('news: no items fetched, keeping the previous data/news.json');
}
if (errors.length) console.log('news errors:', JSON.stringify(errors));
