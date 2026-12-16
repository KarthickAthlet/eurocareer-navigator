import Link from 'next/link';
import type { Metadata } from 'next';
import ApprovedListings from './approved-listings';
import SampleMatches from './sample-matches';
import { locationSearches } from '../../lib/jobs/location-search';
import './jobs-ui.css';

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
  searchParams: Promise<{ title?: string | string[]; location?: string | string[]; page?: string | string[]; tab?: string | string[] }>;
}) {
  const filters = await searchParams;
  const location = typeof filters.location === 'string' ? filters.location.trim().slice(0, 80) : '';
  const searches = locationSearches(location);
  const tab = filters.tab === 'match' ? 'match' : 'search';
  return (
    <main>
      <h1>Find jobs</h1>
      <p>Browse vacancies on public job boards, then save roles you want to follow up on.</p>
      <nav className="page-tabs" aria-label="Find jobs sections">
        <Link href="/jobs" aria-current={tab === 'search' ? 'page' : undefined}>Search jobs</Link>
        <Link href="/jobs?tab=match" aria-current={tab === 'match' ? 'page' : undefined}>Job match</Link>
        <Link href="/jobs/saved" prefetch={false}>Saved jobs</Link>
      </nav>

      {tab === 'match' ? <SampleMatches /> : <>
      <nav aria-label="Job search actions">
        <ul>
          <li><Link href="/application-tracker#add-application">Save a job from a link</Link></li>
          <li><Link href="/search-planning#search-shortcuts-heading">Open your external search shortcuts</Link></li>
        </ul>
      </nav>

      {searches.length > 0 && (
        <section aria-labelledby="location-searches">
          <h2 id="location-searches">Search jobs in {location}</h2>
          <p><span className="query-chip">{location}<Link href="/jobs" aria-label={`Clear the ${location} search`}>×</Link></span></p>
          <p>These open public job boards with {location} already filled in.</p>
          <ul>{searches.map(({ label, href }) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
        </section>
      )}
      <p><Link className="home-primary" href="/jobs/remote" prefetch={false}>Browse remote jobs in Europe</Link></p>
      <ApprovedListings filters={filters} />

      <section aria-labelledby="job-boards">
        <h2 id="job-boards">Job search by destination</h2>
        <ul className="board-cards">
          {jobBoards.map(({ location, name, href }) => (
            <li key={location}>
              <a href={href}>
                <strong>{location}</strong>
                <span>{name}</span>
                <small>{new URL(href).hostname.replace(/^www\./, '')}</small>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <p><Link href="/sponsorship-guide">Check a listing for sponsorship signals</Link> — signs that an employer may support a work permit.</p>
      <p><Link href="/jobs?tab=match">Try job matching with sample roles</Link></p>
      </>}
    </main>
  );
}
