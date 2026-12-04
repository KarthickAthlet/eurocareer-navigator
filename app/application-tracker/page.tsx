import Link from 'next/link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { accountApplications } from './account-storage';
import ApplicationTracker from './tracker';

export const metadata: Metadata = {
  title: 'Application tracker | EuroCareer Navigator',
};

export const dynamic = 'force-dynamic';

export default async function ApplicationTrackerPage() {
  const source = await accountApplications();
  if (source.mode === 'signed-out') redirect('/sign-in');

  return (
    <main>
      <Link href="/">EuroCareer Navigator</Link>
      <h1>Application tracker</h1>
      <div id="add-application" tabIndex={-1}>
         {source.mode === 'error'
          ? <p role="alert">Your account applications could not be loaded. Reload the page to try again.</p>
          : <ApplicationTracker
              initialApplications={source.mode === 'account' ? source.applications : null}
            />}
      </div>
    </main>
  );
}
