import { matchVacancy } from './matching.ts';

function locations(value: string) {
  return value.split(/[,;\n]/).map((part) => part.trim().normalize('NFC')).filter(Boolean);
}

export function explainListingMatch(
  preferences: { cities?: string; countries?: string },
  listing: { location: string | null },
) {
  const preferred = [...locations(preferences.cities ?? ''), ...locations(preferences.countries ?? '')];
  const listed = locations(listing.location ?? '');
  const match = matchVacancy({ skills: [], locations: preferred }, { locations: listed });
  const location = match.breakdown.find(({ criterion }) => criterion === 'location');

  return {
    hasPreferences: preferred.length > 0,
    location: location?.fraction === 1 ? 'match' : location?.fraction === 0 ? 'no-exact-match' : 'unknown',
    evidenceCoveragePercent: match.evidenceCoveragePercent,
    eligibility: match.eligibility.status,
  };
}
