import fs from 'node:fs';
import path from 'node:path';

export type PlayGame = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  build: string;
  entry: string;
  icon: string;
  screenshot: string;
  orientation: 'landscape' | 'portrait';
  installable: boolean;
  controls: string[];
  notes: string[];
};

// Games are static folders under public/play/<slug>/ and described here, so
// adding a game is one entry plus one folder, with no page to write.
const FILE = path.join(process.cwd(), 'data', 'play.json');

export function playGames(): PlayGame[] {
  try {
    const raw = JSON.parse(fs.readFileSync(FILE, 'utf8')) as { games?: PlayGame[] };
    return (raw.games || []).filter((g) => g && g.slug);
  } catch {
    return [];
  }
}

export function playGame(slug: string): PlayGame | undefined {
  return playGames().find((g) => g.slug === slug);
}
