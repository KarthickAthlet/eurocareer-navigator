import { approvedListingSource, approvedListingSources } from '../application-tracker/listing-draft';
import Link from 'next/link';
import { explainListingMatch } from '../../lib/jobs/listing-match';
import { readProfile } from '../profile/fields';
import Bookmark from './saved/bookmark';
import { serverAuth } from '../../lib/supabase/server';
import { formatDay } from '../../lib/dates/friendly';

const pageSize = 20;

type Filters = { title?: string | string[]; location?: string | string[]; page?: string | string[] };

function field(value: string | string[] | undefined) {
  return typeof value === 'string' ? value.trim().slice(0, 80) : '';
}

function pattern(value: string) {
  return `%${value.replace(/[\\%_]/g, '\\$&')}%`;
}

export default async function ApprovedListings({ filters }: { filters: Filters }) {
  const client = await serverAuth();
  if (!client) return null;
  const { data: { user } } = await client.auth.getUser();
  if (!user) return <p><Link href="/sign-in">Sign in</Link> to browse live listings as feeds become available.</p>;

  const title = field(filters.title);
  const location = field(filters.location);
  const requestedPage = typeof filters.page === 'string' && /^\d{1,4}$/.test(filters.page) ? Number(filters.page) : 1;
  const page = Math.max(1, requestedPage);
  const offset = (page - 1) * pageSize;

  let query = client.from('approved_job_listings')
    .select('board_token,source_id,title,employer,location,original_url,last_seen_at')
    .order('last_seen_at', { ascending: false }).order('board_token').order('source_id')
    .range(offset, offset + pageSize);
  if (title) query = query.ilike('title', pattern(title));
  if (location) query = query.ilike('location', pattern(location));
  const { data, error } = await query;
  const visible = data?.slice(0, pageSize) ?? [];
  const ids = visible.map(({ source_id }) => source_id);
  const [bookmarkResult, profileResult] = ids.length
    ? await Promise.all([
        client.from('saved_jobs').select('source_id').eq('user_id', user.id)
          .in('source', approvedListingSources).in('source_id', ids),
        client.from('candidate_profiles').select('details').eq('user_id', user.id).maybeSingle(),
      ])
    : [{ data: [], error: null }, { data: null, error: null }];
  const { data: bookmarks, error: bookmarkError } = bookmarkResult;
  const preferences = readProfile(profileResult.data?.details);
  const savedIds = new Set((bookmarks ?? []).map(({ source_id }) => source_id));

  function pageLink(target: number) {
    return { pathname: '/jobs', query: { ...(title && { title }), ...(location && { location }), page: target } };
  }

  return (
    <section aria-labelledby="approved-jobs">
      <h2 id="approved-jobs">Live Job Explorer</h2>
      <p><Link href="/jobs/saved">View saved jobs</Link></p>
      {bookmarkError && <p role="alert">Saved status could not be loaded for these results.</p>}
      {profileResult.error && <p role="alert">Match preferences could not be loaded.</p>}
      {visible.length > 0 && !profileResult.error && !preferences.cities && !preferences.countries && (
        <p><Link href="/profile">Add preferred cities or countries</Link> to compare listed locations.</p>
      )}
      <form action="/jobs">
        <p><label htmlFor="job-title-filter">Job title</label>{' '}
          <input id="job-title-filter" name="title" defaultValue={title} maxLength={80} /></p>
        <p><label htmlFor="job-location-filter">Location</label>{' '}
          <input id="job-location-filter" name="location" defaultValue={location} maxLength={80} /></p>
        <button type="submit">Search listings</button>{' '}
        {(title || location) && <Link href="/jobs">Clear filters</Link>}
      </form>
      {error ? <p role="alert">Live listings could not be loaded. Try again later.</p> :
        data.length === 0 ? <p>{title || location
          ? 'No available listings match these filters.'
          : 'No live listings are available on this page. You can still use the job board links below.'}</p> :
        <ul className="remote-results">
          {visible.map((job) => {
            const match = explainListingMatch(preferences, job);
            return (
            <li className="approved-result" key={`${job.board_token}:${job.source_id}`}>
              <h3>{job.title}</h3>
              <p>{job.employer} · {job.location ?? 'Location not listed'}</p>
              <p>Source: {{ greenhouse: 'Greenhouse', lever: 'Lever', ashby: 'Ashby', personio: 'Personio', workable: 'Workable' }[approvedListingSource(job.source_id)]} · Checked <time dateTime={job.last_seen_at}>{formatDay(job.last_seen_at)}</time> · Sponsorship unknown</p>
              {!profileResult.error && match.hasPreferences && (
                <details>
                  <summary>{match.location === 'match' ? 'Preferred location matched' :
                    match.location === 'no-exact-match' ? 'No exact location match' : 'Location match unknown'}</summary>
                  <p>Matching evidence coverage: {match.evidenceCoveragePercent}% of the fit criteria by weight.</p>
                  <p>Skills, seniority, language, salary, industry, and work eligibility need more evidence. An overall fit score is unavailable.</p>
                </details>
              )}
              <a href={job.original_url}>View original listing for {job.title}</a>
              <p><Link className="home-primary" href={`/application-tracker?listing=${encodeURIComponent(job.source_id)}#add-application`}>Track this job</Link></p>
              {!bookmarkError && <Bookmark sourceId={job.source_id} title={job.title} saved={savedIds.has(job.source_id)} />}
            </li>
            );
          })}
        </ul>}
      {!error && (page > 1 || data.length > pageSize) && (
        <nav aria-label="Job listing pages">
          {page > 1 && <Link href={pageLink(page - 1)}>Previous page</Link>}{' '}
          <span>Page {page}</span>{' '}
          {data.length > pageSize && page < 9999 && <Link href={pageLink(page + 1)}>Next page</Link>}
        </nav>
      )}
    </section>
  );
}
