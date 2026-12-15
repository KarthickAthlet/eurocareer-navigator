import type { Metadata } from 'next';
import Link from 'next/link';
import { accountApplications } from '../application-tracker/account-storage';
import WeeklyReview from './weekly';
import FollowUpAgenda from './agenda';
import './follow-ups-ui.css';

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
      <nav className="view-switch" aria-label="Follow-up views">
        <Link href="/follow-ups" aria-current={!daily && !weekly ? 'page' : undefined}>All follow-ups</Link>
        <Link href="/follow-ups?view=today" aria-current={daily ? 'page' : undefined}>Due today</Link>
        <Link href="/follow-ups?view=week" aria-current={weekly ? 'page' : undefined}>Weekly review</Link>
      </nav>
      <p className="follow-up-links">
        <Link href="/application-tracker">Manage dates in the application tracker</Link>
        {daily && <Link href="/search-planning#search-shortcuts-heading">Open saved search shortcuts</Link>}
      </p>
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
