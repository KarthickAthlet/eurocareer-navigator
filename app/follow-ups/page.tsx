import Link from 'next/link';
import { redirect } from 'next/navigation';
import { accountApplications } from '../application-tracker/account-storage';
import FollowUpAgenda from './agenda';

export const dynamic = 'force-dynamic';

export default async function FollowUpsPage() {
  const source = await accountApplications();
  if (source.mode === 'signed-out') redirect('/sign-in');

  return (
    <main>
      <h1>Application follow-ups</h1>
      <p><Link href="/application-tracker">Manage dates in the application tracker</Link></p>
      {source.mode === 'error' ? <p role="alert">Follow-ups could not be loaded.</p> :
        <FollowUpAgenda initialApplications={source.mode === 'account' ? source.applications : null} />}
    </main>
  );
}
