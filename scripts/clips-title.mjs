// One place that turns a post's own text into a title fit for the clips page.
//
// Curated titles pass through unchanged; raw discovery text ("MR. SP - Tara Sutaria cooked Ananya
// Pandey, Jhanvi Kapoor an 🧡 #viral") gets the uploader prefix, handles, hashtags, emoji and links
// stripped, then a hard cap so a card never shows a wall of text.
const MAX_WORDS = 9;

// short words that legitimately end a Hinglish title - a trailing one of these is kept
const KEEP_TAIL = new Set([
  'ka', 'ki', 'ke', 'ko', 'se', 'me', 'mein', 'ne', 'par', 'aur', 'hai', 'ho', 'gaya', 'gayi',
  'kar', 'ban', 'the', 'of', 'in', 'on', 'to', 'at',
]);

export function cleanTitle(input) {
  let t = String(input || '');
  t = t.replace(/https?:\/\/\S+/g, ' ');
  t = t.replace(/[@#][\w.]+/g, ' ');
  t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, ' ');
  t = t.replace(/["“”«»]/g, ' ');
  t = t.replace(/\s+(?=['’])/g, '');
  t = t.replace(/\s*[|•·]+\s*/g, ' - ');
  t = t.replace(/\s+/g, ' ').trim();

  // "uploader - headline": a short name before the first dash is the account, not the story
  const m = t.match(/^(.{2,24}?)\s*[-–—:]\s+(.{10,})$/);
  if (m) t = m[2].trim();
  // a dangling preposition left behind by the uploader prefix reads wrong ("at Dakshineswar...")
  t = t.replace(/^(?:at|in|on|of|to|from|by|with|and)\s+/i, '');

  t = t.replace(/^[-–—:,\s]+/, '').replace(/[\s,;:\-–—]+$/, '');
  t = t.replace(/\s+/g, ' ').trim();

  let words = t.split(' ').filter(Boolean);
  if (words.length > MAX_WORDS) words = words.slice(0, MAX_WORDS);
  // a cut can leave a broken fragment ("... Kapoor an") - drop it unless it reads like a real word
  while (words.length > 3) {
    const last = words[words.length - 1].replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
    if (last.length <= 2 && !KEEP_TAIL.has(last)) words.pop();
    else break;
  }
  t = words.join(' ').replace(/[\s,;:\-–—]+$/, '');
  return t;
}
