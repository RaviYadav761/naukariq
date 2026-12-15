import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import LaunchIndex, { PAGE_COUNT, pageHref } from '@/components/LaunchIndex';
import { ORDER } from '@/lib/data';

export const dynamicParams = false;

export function generateStaticParams() {
  return Array.from({ length: Math.max(0, PAGE_COUNT - 1) }, (_, i) => ({ n: String(i + 2) }));
}

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }): Promise<Metadata> {
  const { n } = await params;
  const page = Number(n);
  if (!Number.isInteger(page) || page < 2 || page > PAGE_COUNT) return {};
  const start = (page - 1) * 100 + 1;
  const end = Math.min(page * 100, ORDER.length);
  return {
    title: `All launches, page ${page} of ${PAGE_COUNT} | NaukriQ`,
    description: `Launches ${start} to ${end} of ${ORDER.length} in launch-traction order.`,
    alternates: { canonical: pageHref(page) },
  };
}

export default async function SiteIndexPage({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const page = Number(n);
  if (!Number.isInteger(page) || page < 2 || page > PAGE_COUNT) notFound();
  return <LaunchIndex page={page} />;
}
