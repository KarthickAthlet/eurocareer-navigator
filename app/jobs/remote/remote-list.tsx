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
      <div className="remote-filter"><label htmlFor="remote-job-filter">Filter by title, employer, or region</label>{' '}
        <input id="remote-job-filter" type="search" value={query} maxLength={120} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <p role="status">{matched.length} of {listings.length} vacancies shown</p>
      {matched.length ? (
        <ul className="remote-results">{matched.map((job) => {
          const draft = new URLSearchParams({ 'job-url': job.url, 'job-title': job.title, 'job-employer': job.company, 'job-location': job.region });
          return (
            <li className="remote-result" key={job.id}>
              <div>
              <h2>{job.title}</h2>
              <p>{job.company} · {job.region}</p>
              </div>
              <div className="remote-actions">
              <a href={job.url} aria-label={`View ${job.title} at ${job.company} on Jobicy`}>View on Jobicy</a>
              <Link href={`/application-tracker#${draft}`} aria-label={`Track ${job.title} at ${job.company}`} className="home-primary">Track this job</Link>
              </div>
            </li>
          );
        })}</ul>
      ) : <p>No open vacancies match these filters.</p>}
    </>
  );
}
