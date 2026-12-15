import fs from 'node:fs';
import path from 'node:path';

// Affiliate slots live in data/affiliate.json so a tracking link is a data
// change, never a page change. Rules the file follows:
// - only the three programs listed there are used;
// - a page gets a link only if that page is listed under `slots`;
// - an empty or non-http url renders nothing, so a slot can be mapped before
//   the link exists;
// - at most two links per page;
// - the href is the program's own tracking url, never a redirect of ours.

export type AffiliateProgram = { label: string; url: string; cta: string };
export type AffiliateLink = { key: string; label: string; url: string; cta: string };

type AffiliateFile = { programs?: Record<string, AffiliateProgram>; slots?: Record<string, string[]> };

function load(): AffiliateFile {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'affiliate.json'), 'utf8')) as AffiliateFile;
  } catch {
    return {};
  }
}

const FILE = load();
export const AFFILIATE_PROGRAMS: Record<string, AffiliateProgram> = FILE.programs || {};
export const AFFILIATE_SLOTS: Record<string, string[]> = FILE.slots || {};

export function affiliateLinks(pageKey: string): AffiliateLink[] {
  const out: AffiliateLink[] = [];
  for (const key of AFFILIATE_SLOTS[pageKey] || []) {
    const p = AFFILIATE_PROGRAMS[key];
    if (!p || !/^https?:\/\//i.test(p.url || '')) continue;
    if (out.some((x) => x.key === key)) continue;
    out.push({ key, label: p.label, url: p.url, cta: p.cta || p.label });
    if (out.length >= 2) break;
  }
  return out;
}

// Pages a slot is mapped on, whether or not the link is filled in yet. Reported
// after each deploy so the slot count is never a guess.
export const AFFILIATE_SLOT_PAGES: string[] = Object.keys(AFFILIATE_SLOTS).filter(
  (k) => (AFFILIATE_SLOTS[k] || []).length > 0,
);
