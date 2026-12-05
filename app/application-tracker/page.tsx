import Link from 'next/link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { accountApplications } from './account-storage';
import { serverAuth } from '../../lib/supabase/server';
import { isGreenhouseListingId, listingDraft } from './listing-draft';
import ApplicationTracker from './tracker';

export const metadata: Metadata = {
  title: 'Application tracker | EuroCareer Navigator',
};

export const dynamic = 'force-dynamic';

export default async function ApplicationTrackerPage({ searchParams }: {
  searchParams: Promise<{ listing?: string | string[] }>;
}) {
  const source = await accountApplications();
  if (source.mode === 'signed-out') redirect('/sign-in');
  const listing = (await searchParams).listing;
  const client = source.mode === 'account' && isGreenhouseListingId(listing) ? await serverAuth() : null;
  const lookup = client ? await client.from('approved_job_listings')
    .select('source_id,title,employer,original_url').eq('source_id', listing).maybeSingle() : null;
  const draft = lookup?.data && !lookup.error ? listingDraft(lookup.data) : null;

  return (
    <main>
      <Link href="/">EuroCareer Navigator</Link>
      <h1>Application tracker</h1>
      <div id="add-application" tabIndex={-1}>
        {listing !== undefined && !draft && <p role="status">This listing could not be loaded. You can enter the application details manually.</p>}
        {source.mode === 'error'
          ? <p role="alert">Your account applications could not be loaded. Reload the page to try again.</p>
          : <ApplicationTracker
              key={draft?.sourceId ?? 'tracker'}
              listingDraft={draft}
              materialsAvailable={source.mode !== 'account' || source.materialsAvailable}
              interviewAvailable={source.mode !== 'account' || source.interviewAvailable}
              activityAvailable={source.mode !== 'account' || source.activityAvailable}
              locationAvailable={source.mode !== 'account' || source.locationAvailable}
              initialApplications={source.mode === 'account' ? source.applications : null}
            />}
      </div>
    </main>
  );
}
