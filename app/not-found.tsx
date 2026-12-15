import Link from 'next/link';
import { CatNav, Eyebrow, H1, Lede, Shell } from '@/components/ui';

export default function NotFound() {
  return (
    <Shell>
      <Eyebrow>404</Eyebrow>
      <H1>That page is not here.</H1>
      <Lede>
        The launch may have been renamed or removed. Try the directory, the latest launches, or a category.
      </Lede>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/" className="rounded-xl bg-ink px-4 py-2 text-[12px] font-semibold text-onink hover:opacity-90">Open the directory</Link>
        <Link href="/latest/" className="rounded-xl border border-line bg-surf px-4 py-2 text-[12px] text-mut hover:text-txt">Latest launches</Link>
        <Link href="/top/" className="rounded-xl border border-line bg-surf px-4 py-2 text-[12px] text-mut hover:text-txt">Top by traction</Link>
      </div>
      <CatNav />
    </Shell>
  );
}
