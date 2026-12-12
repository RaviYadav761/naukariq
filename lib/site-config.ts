import fs from 'node:fs';
import path from 'node:path';

export type SiteConfig = {
  title: string;
  tagline: string;
  meta_description: string;
  social: { x?: string; github?: string; linkedin?: string; producthunt?: string };
};

export const SITE_CONFIG_DEFAULTS: SiteConfig = {
  title: 'NaukriQ: new launches, ranked by launch traction',
  tagline: 'New launches, ranked by traction.',
  meta_description:
    'Newly launched websites and tools, ordered by the traction each one got at launch, plus a directory of APIs with a free tier.',
  social: {},
};

// site/config.json is committed from the admin dashboard. Missing keys fall back to the defaults above.
function load(): SiteConfig {
  for (const dir of ['site', 'data', '.']) {
    const file = path.join(process.cwd(), dir, 'config.json');
    if (!fs.existsSync(file)) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      return {
        title: raw.title || SITE_CONFIG_DEFAULTS.title,
        tagline: raw.tagline || SITE_CONFIG_DEFAULTS.tagline,
        meta_description: raw.meta_description || SITE_CONFIG_DEFAULTS.meta_description,
        social: raw.social && typeof raw.social === 'object' ? raw.social : {},
      };
    } catch {
      return SITE_CONFIG_DEFAULTS;
    }
  }
  return SITE_CONFIG_DEFAULTS;
}

export const SITE_CONFIG = load();
