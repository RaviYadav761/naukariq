import fs from 'node:fs';
import path from 'node:path';

export type Clip = {
  id: string;
  date: string;
  title: string;
  source: string;
  source_url: string;
  duration: number;
  thumb: string;
  added?: string;
  via?: string;
  /** older rows may still carry these from when the mp4 was hosted here */
  video?: string;
  size_mb?: number;
  asset_id?: number;
};

export type ClipsFile = { updated: string; items: Clip[] };

export function loadClips(): ClipsFile {
  const file = path.join(process.cwd(), 'data', 'clips.json');
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as ClipsFile;
    const items = Array.isArray(raw.items) ? raw.items.filter((c) => c && c.source_url) : [];
    return { updated: raw.updated || '', items };
  } catch {
    return { updated: '', items: [] };
  }
}

export function groupByDay(items: Clip[]): [string, Clip[]][] {
  const map = new Map<string, Clip[]>();
  for (const c of items) {
    const list = map.get(c.date) || [];
    list.push(c);
    map.set(c.date, list);
  }
  return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
}

export function dayLabel(date: string, today: string): string {
  if (date === today) return 'Aaj';
  const t = new Date(today + 'T00:00:00Z').getTime() - 86400000;
  const y = new Date(t).toISOString().slice(0, 10);
  if (date === y) return 'Kal';
  const d = new Date(date + 'T00:00:00Z');
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function prettyDate(date: string): string {
  if (!date) return '';
  const d = new Date(date + 'T00:00:00Z');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function mmss(sec: number): string {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function istToday(): string {
  return new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}
