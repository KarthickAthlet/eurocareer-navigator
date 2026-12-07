import type { Metadata } from 'next';
import Link from 'next/link';
import { accountApplications } from '../application-tracker/account-storage';
import WeeklyReview from './weekly';
import FollowUpAgenda from './agenda';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Follow-ups | EuroCareer Navigator' };

export default async function FollowUpsPage({ searchParams }: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const { view } = await searchParams;
  const daily = view === 'today';
  const weekly = view === 'week';
  const source = await accountApplications();

  return (
    <main>
      <h1>{weekly ? 'Weekly job search review' : daily ? 'Daily job search review' : 'Application follow-ups'}</h1>
      <nav aria-label="Job search review">
        <ul>
          <li><Link href={daily ? '/follow-ups' : '/follow-ups?view=today'}>{daily ? 'See all follow-ups' : 'Open daily review'}</Link></li>
          {!weekly && <li><Link href="/follow-ups?view=week">Open weekly review</Link></li>}
          {weekly && <li><Link href="/follow-ups">See all follow-ups</Link></li>}
          {daily && <li><Link href="/search-planning#search-shortcuts-heading">Open saved search shortcuts</Link></li>}
        </ul>
      </nav>
      <p><Link href="/application-tracker">Manage dates in the application tracker</Link></p>
      {source.mode === 'error' ? <p role="alert">Follow-ups could not be loaded.</p> :
        weekly ? (
          <>
            <p>Counts use activity recorded in the tracker. Older applications may have no recorded history.</p>
            <WeeklyReview initialApplications={source.mode === 'account' ? source.applications : null} />
          </>
        ) : <FollowUpAgenda key={daily ? 'daily' : 'all'} initiallyDueOnly={daily} initialApplications={source.mode === 'account' ? source.applications : null} />}
    </main>
  );
}
