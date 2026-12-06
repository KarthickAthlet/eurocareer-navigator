import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import Link from 'next/link';
import { connection } from 'next/server';
import { parseJobicyFeed } from '../../../lib/jobs/jobicy';

export const metadata: Metadata = { title: 'Remote jobs in Europe | EuroCareer Navigator' };

const currentListings = unstable_cache(async () => {
  const response = await fetch('https://jobicy.com/api/jobs?count=50&geo=europe', {
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('Jobicy feed request failed');
  return { listings: parseJobicyFeed(await response.json()), checkedAt: new Date().toISOString() };
}, ['jobicy-europe-remote-v1'], { revalidate: 3600 });

export default async function RemoteJobs() {
  await connection();
  const result = await currentListings().catch(() => null);
  return (
    <main>
      <p><Link href="/jobs">Back to Find Jobs</Link></p>
      <h1>Remote jobs in Europe</h1>
      <p>Recent vacancies from <a href="https://jobicy.com/">Jobicy</a>. Open a listing there to see the employer’s requirements and application instructions.</p>
      {result === null ? <p role="alert">Jobicy listings are temporarily unavailable. Try again later.</p> : (
        <>
          <p>Feed last fetched <time dateTime={result.checkedAt}>{result.checkedAt.slice(0, 16).replace('T', ' ')} UTC</time>.</p>
          {result.listings.length === 0 ? <p>No recent vacancies were returned.</p> : (
            <ul>
              {result.listings.map((job) => (
                <li key={job.id}>
                  <h2>{job.title}</h2>
                  <p>{job.company} · {job.region}</p>
                  <a href={job.url} aria-label={`View ${job.title} at ${job.company} on Jobicy`}>View on Jobicy</a>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
