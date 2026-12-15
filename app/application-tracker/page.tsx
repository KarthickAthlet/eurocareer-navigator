import Link from 'next/link';
import type { Metadata } from 'next';
import { accountApplications } from './account-storage';
import { serverAuth } from '../../lib/supabase/server';
import { isApprovedListingId, listingDraft } from './listing-draft';
import ApplicationTracker from './tracker';
import OfflineSetup from '../offline-setup';

export const metadata: Metadata = {
  title: 'Application tracker | EuroCareer Navigator',
};

export const dynamic = 'force-dynamic';

export default async function ApplicationTrackerPage({ searchParams }: {
  searchParams: Promise<{ listing?: string | string[]; calendar?: string; gmail?: string }>;
}) {
  const source = await accountApplications();
  const { listing, calendar, gmail } = await searchParams;
  const localCalendar = process.env.NODE_ENV === 'development' && Boolean(process.env.EUROCAREER_GOOGLE_CLIENT_ID && process.env.EUROCAREER_GOOGLE_CLIENT_SECRET);
  const client = source.mode === 'account' && isApprovedListingId(listing) ? await serverAuth() : null;
  const lookup = client ? await client.from('approved_job_listings')
    .select('source_id,title,employer,original_url').eq('source_id', listing).maybeSingle() : null;
  const draft = lookup?.data && !lookup.error ? listingDraft(lookup.data) : null;

  return (
    <main>
      <Link href="/">EuroCareer Navigator</Link>
      <h1>Application tracker</h1>
      {localCalendar && <p>
        <Link href="/api/local-calendar?connect=1" prefetch={false}>Connect Google Calendar for this local session</Link>
        {calendar === 'connected' && <span role="status"> · Calendar connected.</span>}
        {calendar === 'error' && <span role="alert"> · Calendar connection failed. Try again.</span>}
      </p>}
      {localCalendar && <p>
        <Link href="/api/local-gmail?connect=1" prefetch={false}>Connect Gmail metadata for this local session</Link>
        {gmail === 'connected' && <span role="status"> · Gmail connected.</span>}
        {gmail === 'error' && <span role="alert"> · Gmail connection failed. Try again.</span>}
      </p>}
      <div id="add-application" tabIndex={-1}>
        {listing !== undefined && !draft && <p role="status">This listing could not be loaded. You can enter the application details manually.</p>}
        {source.mode === 'error'
          ? <p role="alert">Your account applications could not be loaded. Reload the page to try again.</p>
          : <ApplicationTracker
              key={draft?.sourceId ?? 'tracker'}
              listingDraft={draft}
              localCalendar={localCalendar}
              materialsAvailable={source.mode !== 'account' || source.materialsAvailable}
              interviewAvailable={source.mode !== 'account' || source.interviewAvailable}
              activityAvailable={source.mode !== 'account' || source.activityAvailable}
              locationAvailable={source.mode !== 'account' || source.locationAvailable}
              initialApplications={source.mode === 'account' ? source.applications : null}
            />}
      </div>
      <details className="tracker-more">
        <summary>Backups, offline access and integrations</summary>
        <p><Link href="/browser-backup">Back up the whole browser workspace</Link></p>
        <OfflineSetup />
        {!localCalendar && <p>Google Calendar events and Gmail reply tracking are available when you run EuroCareer on your own computer.</p>}
      </details>
    </main>
  );
}
