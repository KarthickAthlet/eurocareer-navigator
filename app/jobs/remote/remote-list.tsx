'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { RemoteListing } from '../../../lib/jobs/jobicy';

export default function RemoteList({ listings }: { listings: RemoteListing[] }) {
  const [query, setQuery] = useState('');
  const search = query.trim().toLocaleLowerCase();
  const matched = listings.filter(({ title, company, region }) =>
    [title, company, region].some((field) => field.toLocaleLowerCase().includes(search)),
  );
  return (
    <>
      <p><label htmlFor="remote-job-filter">Filter by title, employer, or region</label>{' '}
        <input id="remote-job-filter" type="search" value={query} maxLength={120} onChange={(event) => setQuery(event.target.value)} /></p>
      <p role="status">{matched.length} of {listings.length} vacancies shown</p>
      {matched.length ? (
        <ul>{matched.map((job) => {
          const draft = new URLSearchParams({ 'job-url': job.url, 'job-title': job.title, 'job-employer': job.company, 'job-location': job.region });
          return (
            <li key={job.id}>
              <h2>{job.title}</h2>
              <p>{job.company} · {job.region}</p>
              <a href={job.url} aria-label={`View ${job.title} at ${job.company} on Jobicy`}>View on Jobicy</a>{' · '}
              <Link href={`/application-tracker#${draft}`} aria-label={`Track ${job.title} at ${job.company}`}>Track this job</Link>
            </li>
          );
        })}</ul>
      ) : <p>No open vacancies match these filters.</p>}
    </>
  );
}
