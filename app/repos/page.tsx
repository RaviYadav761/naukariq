import type { Metadata } from 'next';
import Link from 'next/link';
import repoData from '@/data/repos.json';
import RepoList, { type Repo } from '@/components/RepoList';
import { Crumbs, Eyebrow, H1, Lede, Note, Shell, Tagline } from '@/components/ui';

const data = repoData as { source: string; fetched_at: string; repos: Repo[] };

export const metadata: Metadata = {
  title: 'All GitHub repositories by category: AI, video, dev tools | NaukriQ',
  description: `Search ${data.repos.length} real GitHub repositories by name, description and language, across AI, design, dev tools, video, productivity and security. Stars and language straight from GitHub.`,
  alternates: { canonical: '/repos/', types: { 'application/rss+xml': '/feed.xml' } },
};

export default function ReposPage() {
  return (
    <Shell active="/repos/">
      <Crumbs items={[['/', 'NaukriQ'], ['', 'GitHub repositories']]} />
      <Eyebrow>Repositories</Eyebrow>
      <H1>All GitHub repositories</H1>
      <Lede>
        Search runs on GitHub itself: type any phrase and the results are what github.com/search returns for it, strongest
        first, 30 at a time. With the box empty you get {data.repos.length} saved repositories to browse by category.
      </Lede>

      <div className="mt-4">
        <RepoList repos={data.repos} />
      </div>

      <Note>
        Live results come straight from GitHub&apos;s public search API, so stars, language and description are whatever
        GitHub reports at that moment. The saved list was read on {data.fetched_at} and is what you browse with an empty
        box. Nothing here is estimated, and every card opens the repository on github.com.
      </Note>

      <Tagline>
        <Link href="/apis/" className="hover:text-txt">Free APIs</Link>
        {' · '}
        <Link href="/tools/" className="hover:text-txt">Browser tools</Link>
        {' · '}
        <Link href="/latest/" className="hover:text-txt">Latest launches</Link>
      </Tagline>
    </Shell>
  );
}
