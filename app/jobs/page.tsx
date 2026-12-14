import Link from 'next/link';
import type { Metadata } from 'next';
import ApprovedListings from './approved-listings';
import SampleMatches from './sample-matches';
import { locationSearches } from '../../lib/jobs/location-search';

export const metadata: Metadata = {
  title: 'Find jobs | EuroCareer Navigator',
  description: 'Find public job boards for Germany, the Netherlands, and Ireland.',
};

const jobBoards = [
  { location: 'Germany', name: 'Federal Employment Agency job search', href: 'https://www.arbeitsagentur.de/jobsuche/?suchbereich=jobs' },
  { location: 'Netherlands', name: 'EURES Netherlands jobseeker resources', href: 'https://eures-nederland.nl/en/' },
  { location: 'Ireland', name: 'JobsIreland vacancies', href: 'https://jobsireland.ie/search-jobs/' },
  { location: 'Across Europe', name: 'EURES job search', href: 'https://eures.europa.eu/index_en' },
];

export const dynamic = 'force-dynamic';

export default async function JobsPage({ searchParams }: {
  searchParams: Promise<{ title?: string | string[]; location?: string | string[]; page?: string | string[] }>;
}) {
  const filters = await searchParams;
  const location = typeof filters.location === 'string' ? filters.location.trim().slice(0, 80) : '';
  const searches = locationSearches(location);
  return (
    <main>
      <Link href="/">EuroCareer Navigator</Link>
      <h1>Find jobs</h1>
      <p>Browse vacancies on public job boards, then save roles you want to follow up on.</p>
      <nav aria-label="Job search actions">
        <ul>
          <li><Link href="/application-tracker#add-application">Save a job from a link</Link></li>
          <li><Link href="/search-planning#search-shortcuts-heading">Open your external search shortcuts</Link></li>
        </ul>
      </nav>

      {searches.length > 0 && (
        <section aria-labelledby="location-searches">
          <h2 id="location-searches">Search jobs in {location}</h2>
          <p>These open public job boards with {location} already filled in.</p>
          <ul>{searches.map(({ label, href }) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
        </section>
      )}
      <p><Link className="home-primary" href="/jobs/remote" prefetch={false}>Browse remote jobs in Europe</Link></p>
      <ApprovedListings filters={filters} />

      <section aria-labelledby="job-boards">
        <h2 id="job-boards">Job search by destination</h2>
        <ul>
          {jobBoards.map(({ location, name, href }) => (
            <li key={location}>
              <strong>{location}</strong>{' · '}
              <a href={href} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 32 }}>{name}</a>
            </li>
          ))}
        </ul>
      </section>

      <p><Link href="/sponsorship-guide">Check a listing for sponsorship signals</Link></p>
      <SampleMatches />
    </main>
  );
}
