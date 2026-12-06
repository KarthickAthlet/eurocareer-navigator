import { approvedListingSources } from '../../application-tracker/listing-draft';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { serverAuth } from '../../../lib/supabase/server';
import Bookmark from './bookmark';

export const dynamic = 'force-dynamic';
const pageSize = 20;

export default async function SavedJobsPage({ searchParams }: {
  searchParams: Promise<{ page?: string }>;
}) {
  const client = await serverAuth();
  if (!client) redirect('/jobs');
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect('/sign-in');

  const requested = (await searchParams).page;
  const page = typeof requested === 'string' && /^\d{1,4}$/.test(requested) ? Math.max(1, Number(requested)) : 1;
  const offset = (page - 1) * pageSize;
  const { data: rows, error: bookmarksError } = await client.from('saved_jobs')
    .select('source_id').eq('user_id', user.id).in('source', approvedListingSources)
    .order('created_at', { ascending: false }).order('source_id')
    .range(offset, offset + pageSize);

  const savedIds = (rows ?? []).slice(0, pageSize).map(({ source_id }) => source_id as string);
  const { data: listings, error: listingsError } = savedIds.length
    ? await client.from('approved_job_listings')
        .select('source_id,title,employer,location,original_url').in('source_id', savedIds)
    : { data: [], error: null };
  const byId = new Map((listings ?? []).map((listing) => [listing.source_id, listing]));

  return (
    <main>
      <h1>Saved jobs</h1>
      <p><Link href="/jobs">Back to Job Explorer</Link></p>
      {bookmarksError || listingsError ? <p role="alert">Your saved jobs could not be loaded. Try again later.</p> :
        savedIds.length === 0 ? <p>No saved jobs on this page.</p> : (
          <ul>
            {savedIds.map((id) => {
              const listing = byId.get(id);
              return (
                <li key={id}>
                  <h2>{listing?.title ?? 'Listing no longer available'}</h2>
                  {listing && (
                    <>
                      <p>{listing.employer} · {listing.location ?? 'Location not listed'}</p>
                      <p><a href={listing.original_url}>View original listing for {listing.title}</a></p>
              <p><Link href={`/application-tracker?listing=${encodeURIComponent(id)}#add-application`}>Track this job</Link></p>
                    </>
                  )}
                  <Bookmark sourceId={id} title={listing?.title ?? id} saved />
                </li>
              );
            })}
          </ul>
        )}
      {(page > 1 || (rows?.length ?? 0) > pageSize) && (
        <nav aria-label="Saved job pages">
          {page > 1 && <Link href={`/jobs/saved?page=${page - 1}`}>Previous page</Link>}{' '}
          <span>Page {page}</span>{' '}
          {(rows?.length ?? 0) > pageSize && page < 9999 && <Link href={`/jobs/saved?page=${page + 1}`}>Next page</Link>}
        </nav>
      )}
    </main>
  );
}
