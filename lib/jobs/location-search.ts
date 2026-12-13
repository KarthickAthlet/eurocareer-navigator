import { countries } from '../../app/countries/destinations.ts';

const indeed: Record<string, string> = { Germany: 'de.indeed.com', Netherlands: 'nl.indeed.com', Ireland: 'ie.indeed.com' };

export type LocationSearch = { label: string; href: string };

export function countryForLocation(location: string) {
  const name = location.trim().toLowerCase();
  return countries.find((country) => country.name.toLowerCase() === name ||
    country.cities.some((city) => city.name.toLowerCase() === name))?.name ?? null;
}

// Prefilled searches on public job boards, so a location filter is useful without signing in.
export function locationSearches(location: string): LocationSearch[] {
  const place = location.trim().slice(0, 80);
  if (!place) return [];
  const country = countryForLocation(place);
  const searches: LocationSearch[] = [];
  if (country === 'Germany') {
    searches.push({ label: `Federal Employment Agency jobs in ${place}`, href: `https://www.arbeitsagentur.de/jobsuche/suche?angebotsart=1&wo=${encodeURIComponent(place)}` });
  }
  if (country && indeed[country]) {
    searches.push({ label: `Indeed ${country} jobs in ${place}`, href: `https://${indeed[country]}/jobs?l=${encodeURIComponent(place)}` });
  }
  searches.push({ label: `LinkedIn jobs in ${place}`, href: `https://www.linkedin.com/jobs/search/?location=${encodeURIComponent(place)}` });
  return searches;
}
