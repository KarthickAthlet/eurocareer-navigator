import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import Link from 'next/link';
import RemoteList from './remote-list';
import { connection } from 'next/server';
import { cacheJobicyFeed, JobicyFetchError } from '../../../lib/jobs/jobicy-cache';
import { filterActiveListings, parseJobicyFeed } from '../../../lib/jobs/jobicy';
import { formatDay } from '../../../lib/dates/friendly';

export const metadata: Metadata = { title: 'Remote jobs in Europe | EuroCareer Navigator' };

const loadListings = unstable_cache(async () => {
  const response = await fetch('https://jobicy.com/api/jobs?count=50&geo=europe', {
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new JobicyFetchError(response);
  const listings = parseJobicyFeed(await response.json());
  if (!listings.length) return { listings, checkedAt: new Date().toISOString() };

  // The public API's fair-use limit is one request per second per IP.
  await new Promise((resolve) => setTimeout(resolve, 1100));
  const statusUrl = new URL('https://jobicy.com/api/jobs/status');
  statusUrl.searchParams.set('ids', listings.map(({ id }) => id).join(','));
  const statuses = await fetch(statusUrl, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (!statuses.ok) throw new JobicyFetchError(statuses);
  const payload: unknown = await statuses.json();
  return { listings: filterActiveListings(listings, payload), checkedAt: new Date().toISOString() };
}, ['jobicy-europe-remote-v2'], { revalidate: 3600 });

const currentListings = cacheJobicyFeed(loadListings);

export default async function RemoteJobs() {
  await connection();
  const { result, stale } = await currentListings();
  return (
    <main>
      <p><Link href="/jobs">Back to Find Jobs</Link></p>
      <h1>Remote jobs in Europe</h1>
      <p>Recent vacancies from <a href="https://jobicy.com/">Jobicy</a>. Open a listing there to see the employer’s requirements and application instructions.</p>
      {result === null ? (
        <section className="state-panel" role="alert" aria-labelledby="remote-unavailable">
          <h2 id="remote-unavailable">Remote listings could not be loaded</h2>
          <p>Jobicy did not respond just now. This usually clears within a few minutes.</p>
          <div className="state-actions">
            <a className="home-primary" href="/jobs/remote">Try again</a>
            <Link href="/jobs">Search job boards instead</Link>
            <Link href="/search-planning#search-shortcuts-heading">Open your search shortcuts</Link>
          </div>
        </section>
      ) : (
        <>
          {stale && <p role="status">Showing the last successful refresh. Availability may have changed.</p>}
          <p>Feed last fetched <time dateTime={result.checkedAt}>{formatDay(result.checkedAt)}, {result.checkedAt.slice(11, 16)} UTC</time>.</p>
          {result.listings.length === 0 ? <p>No recent vacancies were returned.</p> : <RemoteList listings={result.listings} />}
        </>
      )}
    </main>
  );
}
