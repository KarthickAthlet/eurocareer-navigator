import Link from 'next/link';
import { redirect } from 'next/navigation';
import { accountApplications } from '../application-tracker/account-storage';
import FollowUpAgenda from './agenda';

export const dynamic = 'force-dynamic';

export default async function FollowUpsPage({ searchParams }: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const daily = (await searchParams).view === 'today';
  const source = await accountApplications();
  if (source.mode === 'signed-out') redirect('/sign-in');

  return (
    <main>
      <h1>{daily ? 'Daily job search review' : 'Application follow-ups'}</h1>
      <nav aria-label="Job search review">
        <ul>
          <li><Link href={daily ? '/follow-ups' : '/follow-ups?view=today'}>{daily ? 'See all follow-ups' : 'Open daily review'}</Link></li>
          {daily && <li><Link href="/search-planning#search-shortcuts-heading">Open saved search shortcuts</Link></li>}
        </ul>
      </nav>
      <p><Link href="/application-tracker">Manage dates in the application tracker</Link></p>
      {source.mode === 'error' ? <p role="alert">Follow-ups could not be loaded.</p> :
        <FollowUpAgenda key={daily ? 'daily' : 'all'} initiallyDueOnly={daily} initialApplications={source.mode === 'account' ? source.applications : null} />}
    </main>
  );
}
