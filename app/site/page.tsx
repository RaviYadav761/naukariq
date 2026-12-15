import type { Metadata } from 'next';
import LaunchIndex from '@/components/LaunchIndex';
import { ORDER } from '@/lib/data';

export const metadata: Metadata = {
  title: `All ${ORDER.length} launches, ranked by traction | NaukriQ`,
  description: `${ORDER.length} launches in one index, in launch-traction order: what each one does, when it launched and the score its own platform reported.`,
  alternates: { canonical: '/site/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function SiteIndexPageOne() {
  return <LaunchIndex page={1} />;
}
